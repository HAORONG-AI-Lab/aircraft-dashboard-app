import { A429Frame, Arinc429Word } from '../schemas';

export type A429ScenarioId =
  | 'live'
  | 'normal_cruise'
  | 'steep_turn'
  | 'rapid_descent'
  | 'go_around'
  | 'turbulence'
  | 'overspeed'
  | 'stall'
  | 'parity_fault';

export interface A429ScenarioPreset {
  id: A429ScenarioId;
  label: string;
  hint: string;
  tone: 'neutral' | 'primary' | 'warning' | 'error';
}

export const A429_SCENARIOS: A429ScenarioPreset[] = [
  { id: 'live', label: 'Live Stream', hint: 'Real telemetry / backend phase', tone: 'primary' },
  { id: 'normal_cruise', label: 'Normal Cruise', hint: 'FL350 · 250 kt · M0.78', tone: 'neutral' },
  { id: 'steep_turn', label: 'Steep Turn', hint: '32° bank · +180 fpm', tone: 'warning' },
  { id: 'rapid_descent', label: 'Rapid Descent', hint: '-3200 fpm · -8.5° pitch', tone: 'warning' },
  { id: 'go_around', label: 'Go-Around', hint: 'TOGA · +13.5° · +2600 fpm', tone: 'primary' },
  { id: 'turbulence', label: 'Turbulence', hint: 'Pitch/roll/VS jitter', tone: 'warning' },
  { id: 'overspeed', label: 'Overspeed', hint: '338 kt · VMO red band', tone: 'error' },
  { id: 'stall', label: 'Stall Warn', hint: '96 kt · low-speed band', tone: 'error' },
  { id: 'parity_fault', label: 'Bus Fault', hint: 'Parity ERR & SSM fault', tone: 'error' },
];

function oddParityWord(word29: number): number {
  let x = word29 >>> 0;
  let ones = 0;
  while (x !== 0) {
    ones += x & 1;
    x >>>= 1;
  }
  const parityBit = ones % 2 === 0 ? 1 : 0;
  return ((word29 >>> 0) | (parityBit << 31)) >>> 0;
}

function encodeWord(
  word: Arinc429Word,
  value: number,
  scale: number,
  opts?: { fault?: boolean },
): Arinc429Word {
  const scaled = Math.max(-262143, Math.min(262143, Math.round(value / scale)));
  const bnr = (scaled & 0x7ffff) >>> 0;
  const ssm = opts?.fault ? 0b00 : word.ssm; // 00 = Failure Warning
  const body = (word.label & 0xff) | (bnr << 10) | (ssm << 29);
  const validRaw = oddParityWord(body);
  // Flip MSB parity bit on fault to simulate an odd-parity transmission error
  const raw = opts?.fault ? ((validRaw ^ 0x80000000) >>> 0) : validRaw;
  const hex = `0x${raw.toString(16).toUpperCase().padStart(8, '0')}`;
  const binary = raw
    .toString(2)
    .padStart(32, '0')
    .replace(/(.{4})/g, '$1 ')
    .trim();
  return {
    ...word,
    ssm,
    parity_ok: !opts?.fault,
    raw_word: raw,
    hex,
    binary,
    value,
  };
}

const SCALE_BY_OCTAL: Record<string, number> = {
  '204': 1,
  '206': 0.125,
  '212': 1,
  '314': 0.1,
  '324': 0.05,
  '325': 0.05,
};

/**
 * Applies a local UI simulation scenario on top of the latest ARINC 429 frame.
 * Does not mutate backend state — lets engineers verify PFD & bus error handling safely.
 */
export function applyA429Scenario(
  base: A429Frame,
  scenario: A429ScenarioId,
  tickSec: number,
): A429Frame {
  if (scenario === 'live') return base;

  const f = { ...base.flight };
  const s1 = Math.sin(tickSec * 1.1);
  const s2 = Math.cos(tickSec * 0.85);
  let injectFault = false;

  switch (scenario) {
    case 'normal_cruise':
      f.phase = 'cruise';
      f.altitude = 35000 + s1 * 18;
      f.airspeed = 250 + s2 * 1.4;
      f.ground_speed = f.airspeed + 28;
      f.vertical_speed = s1 * 25;
      f.pitch_angle = 1.8 + s1 * 0.25;
      f.roll_angle = s2 * 0.6;
      f.true_heading = (274 + s1 * 0.5 + 360) % 360;
      f.mach = 0.78;
      break;

    case 'steep_turn':
      f.phase = 'turn';
      f.altitude = 18000 + s1 * 45;
      f.airspeed = 235 + s2 * 3;
      f.ground_speed = f.airspeed + 16;
      f.vertical_speed = 180 + s1 * 90;
      f.pitch_angle = 3.2 + s1 * 0.6;
      f.roll_angle = 32 + s2 * 2.2;
      f.true_heading = (base.flight.true_heading + tickSec * 9) % 360;
      f.mach = 0.64;
      break;

    case 'rapid_descent':
      f.phase = 'descent';
      f.altitude = Math.max(2000, 14500 - ((tickSec * 55) % 8500));
      f.airspeed = 295 + s2 * 4;
      f.ground_speed = f.airspeed + 22;
      f.vertical_speed = -3200 + s1 * 140;
      f.pitch_angle = -8.5 + s1 * 0.6;
      f.roll_angle = -3.0 + s2 * 1.8;
      f.mach = 0.72;
      break;

    case 'go_around':
      f.phase = 'takeoff';
      f.altitude = 1200 + ((tickSec * 45) % 6000);
      f.airspeed = 165 + s2 * 3.5;
      f.ground_speed = f.airspeed + 10;
      f.vertical_speed = 2600 + s1 * 120;
      f.pitch_angle = 13.5 + s1 * 0.5;
      f.roll_angle = s2 * 1.5;
      f.mach = 0.29;
      break;

    case 'turbulence':
      f.altitude += Math.sin(tickSec * 4.3) * 180 + Math.cos(tickSec * 7.1) * 75;
      f.airspeed = Math.max(110, f.airspeed + Math.sin(tickSec * 5.2) * 14);
      f.vertical_speed += Math.sin(tickSec * 4.8) * 1150;
      f.pitch_angle += Math.sin(tickSec * 5.6) * 5.8;
      f.roll_angle += Math.cos(tickSec * 4.4) * 16.5;
      break;

    case 'overspeed':
      f.phase = 'descent';
      f.airspeed = 338 + Math.sin(tickSec * 2.2) * 4;
      f.ground_speed = f.airspeed + 32;
      f.vertical_speed = -1800 + s1 * 90;
      f.pitch_angle = -4.8 + s1 * 0.4;
      f.roll_angle = s2 * 2.0;
      f.mach = 0.87;
      break;

    case 'stall':
      f.phase = 'approach';
      f.altitude = Math.max(800, 3200 + s1 * 120);
      f.airspeed = 96 + Math.sin(tickSec * 2.8) * 3.5;
      f.ground_speed = f.airspeed - 6;
      f.vertical_speed = -1450 + Math.sin(tickSec * 3.1) * 280;
      f.pitch_angle = 12.2 + Math.sin(tickSec * 3.4) * 2.2;
      f.roll_angle = Math.cos(tickSec * 4.1) * 9.5;
      f.mach = 0.16;
      break;

    case 'parity_fault':
      injectFault = true;
      break;
  }

  f.timestamp_ms = Date.now();

  const valueByOctal: Record<string, number> = {
    '204': f.altitude,
    '206': f.airspeed,
    '212': f.vertical_speed,
    '314': f.true_heading,
    '324': f.pitch_angle,
    '325': f.roll_angle,
  };

  const words = base.words.map((w) => {
    const val = valueByOctal[w.label_octal] ?? w.value;
    const scale = SCALE_BY_OCTAL[w.label_octal] ?? 1;
    const faultThisWord = injectFault && (w.label_octal === '204' || w.label_octal === '206' || w.label_octal === '324');
    return encodeWord(w, val, scale, { fault: faultThisWord });
  });

  return { flight: f, words };
}
