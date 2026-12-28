import React from 'react';
import { A429Frame, FlightPhase, MqttLogEntry, SystemStats, UciPackage } from '../schemas';

const PHASE_TARGETS: Record<
  FlightPhase,
  { alt: number; spd: number; vs: number; pitch: number; roll: number; hdg: number; mach: number }
> = {
  takeoff: { alt: 1200, spd: 158, vs: 1800, pitch: 11.5, roll: 0.8, hdg: 270, mach: 0.25 },
  climb: { alt: 12400, spd: 232, vs: 1450, pitch: 7.4, roll: 2.2, hdg: 272, mach: 0.48 },
  cruise: { alt: 18400, spd: 248, vs: 120, pitch: 2.4, roll: -1.5, hdg: 274, mach: 0.68 },
  turn: { alt: 18400, spd: 240, vs: 0, pitch: 2.1, roll: 18.5, hdg: 295, mach: 0.66 },
  descent: { alt: 9200, spd: 262, vs: -1350, pitch: -4.2, roll: -2.0, hdg: 276, mach: 0.56 },
  approach: { alt: 1850, spd: 142, vs: -720, pitch: -2.6, roll: 0.4, hdg: 274, mach: 0.22 },
};

function oddParity(word29: number): number {
  let x = word29 >>> 0;
  let ones = 0;
  while (x !== 0) {
    ones += x & 1;
    x >>>= 1;
  }
  const parityBit = ones % 2 === 0 ? 1 : 0;
  return ((word29 >>> 0) | (parityBit << 31)) >>> 0;
}

function makeWord(
  name: string,
  labelOctal: string,
  label: number,
  value: number,
  scale: number,
  unit: string,
) {
  const scaled = Math.max(-262143, Math.min(262143, Math.round(value / scale)));
  const bnr = (scaled & 0x7ffff) >>> 0;
  const ssm = 0b11;
  const body = (label & 0xff) | (bnr << 10) | (ssm << 29);
  const raw = oddParity(body);
  const hex = `0x${raw.toString(16).toUpperCase().padStart(8, '0')}`;
  const binRaw = raw.toString(2).padStart(32, '0');
  const binary = binRaw.replace(/(.{4})/g, '$1 ').trim();
  return {
    name,
    label_octal: labelOctal,
    label,
    sdi: 0,
    ssm,
    parity_ok: true,
    raw_word: raw,
    hex,
    binary,
    value,
    unit,
  };
}

export function buildDemoA429Frame(phase: FlightPhase, t: number, paused: boolean): A429Frame {
  const p = PHASE_TARGETS[phase];
  const wave = Math.sin(t * 0.7);
  const wave2 = Math.cos(t * 0.45);
  const altitude = p.alt + wave * (phase === 'cruise' ? 40 : 120);
  const airspeed = p.spd + wave2 * 3.2;
  const vertical_speed = p.vs + wave * 65;
  const pitch_angle = p.pitch + wave * 0.65;
  const roll_angle = p.roll + Math.sin(t * 0.55) * (phase === 'turn' ? 2.5 : 1.4);
  const true_heading = (p.hdg + Math.sin(t * 0.25) * (phase === 'turn' ? 14 : 2) + 360) % 360;
  const ground_speed = airspeed + 14;
  const mach = Math.max(0.18, p.mach + wave2 * 0.01);
  const progress = (t * 0.004) % 1;
  const latitude = 37.6213 - progress * 3.68;
  const longitude = -122.379 + progress * 3.97;

  return {
    flight: {
      altitude,
      airspeed,
      ground_speed,
      vertical_speed,
      true_heading,
      pitch_angle,
      roll_angle,
      latitude,
      longitude,
      mach,
      phase,
      paused,
      timestamp_ms: Date.now(),
    },
    words: [
      makeWord('Baro Corrected Altitude', '204', 0o204, altitude, 1, 'ft'),
      makeWord('Computed Airspeed', '206', 0o206, airspeed, 0.125, 'kt'),
      makeWord('Vertical Speed', '212', 0o212, vertical_speed, 1, 'fpm'),
      makeWord('True Heading', '314', 0o314, true_heading, 0.1, 'deg'),
      makeWord('Pitch Angle', '324', 0o324, pitch_angle, 0.05, 'deg'),
      makeWord('Roll Angle', '325', 0o325, roll_angle, 0.05, 'deg'),
    ],
  };
}

export const DEMO_SYSTEM_STATS: SystemStats = {
  hostname: 'rpi4-avionics',
  platform: 'aarch64 · 25.12.7',
  openwrt_mode: true,
  cpu_temp_c: 46.2,
  load_1m: 0.34,
  mem_total_mb: 3890,
  mem_used_mb: 612,
  uptime_secs: 48210,
  mqtt_connected: true,
  services: {
    'dashboard-server': 'online',
    'a429-sim (10Hz)': 'online',
    'mqtt-uci-server': 'online',
    'ubus telemetry': 'online',
  },
};

export const DEMO_UCI: Record<string, UciPackage> = {
  system: {
    name: 'system',
    version: 1,
    sections: [
      {
        section_type: 'system',
        name: 'main',
        uuid: 'sys-0001-openwrt',
        options: {
          hostname: 'rpi4-avionics',
          timezone: 'UTC',
          log_size: '128 KB',
          sample_rate_hz: '10',
        },
        lists: {},
      },
      {
        section_type: 'mqtt',
        name: 'broker',
        uuid: 'sys-0002-mqtt',
        options: {
          host: '192.168.1.1',
          port: '1883',
          ws_port: '9001',
          prefix: 'aircraft/',
        },
        lists: {},
      },
    ],
  },
  lights: {
    name: 'lights',
    version: 1,
    sections: [
      {
        section_type: 'zone',
        name: 'Cockpit Dome',
        uuid: 'lgt-dome-01',
        options: { enabled: '1', brightness: '78', desc: '2700K Warm Flood' },
        lists: {},
      },
      {
        section_type: 'zone',
        name: 'Main Cabin',
        uuid: 'lgt-cabin-02',
        options: { enabled: '1', brightness: '65', desc: 'Overhead Wash' },
        lists: {},
      },
      {
        section_type: 'zone',
        name: 'Reading Lamps',
        uuid: 'lgt-read-03',
        options: { enabled: '1', brightness: '42', desc: 'Seats 1A–4D' },
        lists: {},
      },
      {
        section_type: 'zone',
        name: 'Wing & Strobe',
        uuid: 'lgt-wing-04',
        options: { enabled: '0', brightness: '0', desc: 'Exterior Inspection' },
        lists: {},
      },
    ],
  },
  ac: {
    name: 'ac',
    version: 1,
    sections: [
      {
        section_type: 'zone',
        name: 'Flight Deck',
        uuid: 'ac-deck-01',
        options: { enabled: '1', target_temp: '20', fan_speed: '4', mode: 'cool' },
        lists: {},
      },
      {
        section_type: 'zone',
        name: 'Forward Cabin',
        uuid: 'ac-fwd-02',
        options: { enabled: '1', target_temp: '21', fan_speed: '3', mode: 'auto' },
        lists: {},
      },
      {
        section_type: 'zone',
        name: 'Aft Cabin',
        uuid: 'ac-aft-03',
        options: { enabled: '0', target_temp: '22', fan_speed: '1', mode: 'auto' },
        lists: {},
      },
    ],
  },
  music: {
    name: 'music',
    version: 1,
    sections: [
      {
        section_type: 'track',
        name: 'track-1',
        uuid: 'mus-01',
        options: { title: 'Stratosphere Ambient', artist: 'Cabin Audio', album: 'Cruise Set', duration: '248', cover: '🎧' },
        lists: {},
      },
      {
        section_type: 'track',
        name: 'track-2',
        uuid: 'mus-02',
        options: { title: 'Cloudline Horizon', artist: 'Aero Ensemble', album: 'FL180 Sessions', duration: '312', cover: '☁️' },
        lists: {},
      },
      {
        section_type: 'track',
        name: 'track-3',
        uuid: 'mus-03',
        options: { title: 'Night Approach Lo-Fi', artist: 'Runway 28R', album: 'Descent', duration: '195', cover: '🌙' },
        lists: {},
      },
    ],
  },
  network: {
    name: 'network',
    version: 1,
    sections: [
      {
        section_type: 'interface',
        name: 'loopback',
        uuid: 'net-lo-01',
        options: { device: 'lo', proto: 'static' },
        lists: {},
      },
      {
        section_type: 'interface',
        name: 'lan',
        uuid: 'net-lan-02',
        options: { device: 'br-lan', proto: 'static', ipaddr: '192.168.1.1', netmask: '255.255.255.0', ip6assign: '60' },
        lists: {},
      },
    ],
  },
  wireless: {
    name: 'wireless',
    version: 1,
    sections: [
      {
        section_type: 'wifi-device',
        name: 'radio0',
        uuid: 'wifi-radio-01',
        options: { type: 'mac80211', band: '5g', channel: '36', htmode: 'NOHT' },
        lists: {},
      },
      {
        section_type: 'wifi-iface',
        name: 'default_radio0',
        uuid: 'wifi-iface-01',
        options: { device: 'radio0', network: 'lan', mode: 'ap', ssid: 'OpenWrt', encryption: 'none', disabled: '1' },
        lists: {},
      },
    ],
  },
  dhcp: {
    name: 'dhcp',
    version: 1,
    sections: [
      {
        section_type: 'dhcp',
        name: 'lan',
        uuid: 'dhcp-lan-01',
        options: { interface: 'lan', start: '100', limit: '150', leasetime: '12h' },
        lists: {},
      },
    ],
  },
  firewall: {
    name: 'firewall',
    version: 1,
    sections: [
      {
        section_type: 'zone',
        name: null,
        uuid: 'fw-zone-lan',
        options: { name: 'lan', input: 'ACCEPT', output: 'ACCEPT', forward: 'ACCEPT' },
        lists: {},
      },
      {
        section_type: 'zone',
        name: null,
        uuid: 'fw-zone-wan',
        options: { name: 'wan', input: 'REJECT', output: 'ACCEPT', forward: 'DROP', masq: '1' },
        lists: {},
      },
    ],
  },
};

export const DEMO_MQTT_LOGS: MqttLogEntry[] = [
  { topic: 'aircraft/a429/204', payload: '{"alt_ft":18400,"ssm":"NO"}', timestamp_ms: Date.now() - 300 },
  { topic: 'aircraft/cabin/ac/forward', payload: '{"temp_c":21,"mode":"auto","fan":3}', timestamp_ms: Date.now() - 1200 },
  { topic: 'aircraft/host/thermal', payload: '{"soc_c":46.2,"ram_used_mb":612}', timestamp_ms: Date.now() - 2800 },
];

export type QuickIconKey = 'dome' | 'cabin' | 'ac' | 'music';
export const EMPTY_STYLE: React.CSSProperties = {};
