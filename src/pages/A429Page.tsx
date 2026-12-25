import { useState } from 'react';
import { Lock, Pause, Play, RotateCcw } from 'lucide-react';
import { CanvasPFD } from '../components/CanvasPFD';
import { PackagePFD } from '../components/PackagePFD';
import {
  Button,
  Card,
  DataTable,
  DataTableColumn,
  SectionHeader,
  SegmentedControl,
  StatTile,
  StatusPill,
} from '../components/ui';
import { useShallow } from 'zustand/react/shallow';
import { Arinc429Word, FlightPhase } from '../schemas';
import { useDashboardStore } from '../store/useDashboardStore';
import { useTelemetryStore } from '../store/useTelemetryStore';

const PHASE_OPTIONS: { value: FlightPhase; label: string }[] = [
  { value: 'takeoff', label: 'Takeoff' },
  { value: 'climb', label: 'Climb' },
  { value: 'cruise', label: 'Cruise' },
  { value: 'turn', label: 'Turn' },
  { value: 'descent', label: 'Descent' },
  { value: 'approach', label: 'Approach' },
];

/** Color-coded ARINC 429 32-bit word layout: [P:1][SSM:2][Data:19][SDI:2][Label:8] */
function ArincBitfield({ word }: { word: Arinc429Word }) {
  const bits = (word.raw_word >>> 0).toString(2).padStart(32, '0');
  const parityBit = bits.slice(0, 1);
  const ssmBits = bits.slice(1, 3);
  const dataBits = bits.slice(3, 22);
  const sdiBits = bits.slice(22, 24);
  const labelBits = bits.slice(24, 32);

  const dataGrouped = `${dataBits.slice(0, 3)} ${dataBits.slice(3, 7)} ${dataBits.slice(7, 11)} ${dataBits.slice(11, 15)} ${dataBits.slice(15, 19)}`;

  return (
    <div className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
      <span
        title="Bit 32: Odd Parity"
        className={`rounded px-1 py-0.5 font-semibold ${
          word.parity_ok ? 'bg-success-bg text-on-success-bg' : 'bg-error-bg text-on-error-bg'
        }`}
      >
        {parityBit}
      </span>
      <span
        title="Bits 31–30: SSM (Sign/Status Matrix)"
        className="rounded bg-warning-bg px-1 py-0.5 font-semibold text-on-warning-bg"
      >
        {ssmBits}
      </span>
      <span
        title="Bits 29–11: BNR Data (19 bits)"
        className="rounded bg-surface-subtle px-1.5 py-0.5 tracking-tight text-on-surface"
      >
        {dataGrouped}
      </span>
      <span
        title="Bits 10–9: SDI (Source/Destination ID)"
        className="rounded bg-surface-subtle px-1 py-0.5 text-muted"
      >
        {sdiBits}
      </span>
      <span
        title="Bits 8–1: Octal Label"
        className="rounded bg-primary-tint px-1.5 py-0.5 font-semibold text-on-primary-tint"
      >
        {labelBits}
      </span>
    </div>
  );
}

const A429_COLUMNS: DataTableColumn<Arinc429Word>[] = [
  {
    key: 'label_octal',
    header: 'Label Oct',
    mono: true,
    render: (w) => <span className="font-semibold text-primary">{w.label_octal}</span>,
  },
  {
    key: 'name',
    header: 'Parameter',
    render: (w) => <span className="text-[13px] font-medium text-on-surface">{w.name}</span>,
  },
  {
    key: 'value',
    header: 'Decoded Value',
    mono: true,
    render: (w) => (
      <span className="text-on-surface">
        {w.value.toFixed(1)} {w.unit}
      </span>
    ),
  },
  {
    key: 'hex',
    header: 'Hex',
    mono: true,
    render: (w) => <span className="text-muted">{w.hex}</span>,
  },
  {
    key: 'binary',
    header: '32-bit Word (P · SSM · Data · SDI · Label)',
    mono: true,
    className: 'whitespace-nowrap',
    render: (w) => <ArincBitfield word={w} />,
  },
  {
    key: 'parity',
    header: 'Parity',
    render: (w) => (
      <StatusPill tone={w.parity_ok ? 'success' : 'error'} dot={false}>
        {w.parity_ok ? 'ODD OK' : 'ERR'}
      </StatusPill>
    ),
  },
];

export function A429Page({
  readOnly = false,
  onRequireLogin,
}: {
  readOnly?: boolean;
  onRequireLogin?: () => void;
} = {}) {
  const [renderer, setRenderer] = useState<'package' | 'canvas'>('package');
  const { a429, track } = useTelemetryStore(
    useShallow((s) => ({ a429: s.a429, track: s.track })),
  );
  const sendA429Command = useDashboardStore((s) => s.sendA429Command);

  if (!a429) {
    return (
      <Card className="p-10 text-center text-sm text-muted">
        Waiting for ARINC 429 telemetry stream...
      </Card>
    );
  }

  const { flight, words } = a429;

  const runCmd = (
    cmd: { action: 'pause' | 'resume' | 'reset' } | { action: 'set_phase'; phase: FlightPhase },
  ) => {
    if (readOnly) {
      onRequireLogin?.();
      return;
    }
    sendA429Command(cmd);
  };

  return (
    <div className="space-y-5">
      {/* Phase Control Bar */}
      <Card padding="sm" delayIndex={0} className="flex flex-wrap items-center justify-between gap-3">
        <div className="overflow-x-auto">
          <SegmentedControl
            options={PHASE_OPTIONS}
            value={flight.phase}
            onChange={(phase) => runCmd({ action: 'set_phase', phase })}
          />
        </div>
        <div className="flex items-center gap-2">
          {readOnly && (
            <StatusPill tone="neutral" dot={false}>
              <Lock className="h-3 w-3" /> Read-only
            </StatusPill>
          )}
          <Button
            variant="subtle"
            size="sm"
            onClick={() => runCmd({ action: flight.paused ? 'resume' : 'pause' })}
          >
            {flight.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {flight.paused ? 'Resume' : 'Pause'}
          </Button>
          <Button variant="subtle" size="sm" onClick={() => runCmd({ action: 'reset' })}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </Card>

      {/* PFD + Attitude & GPS Track */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card delayIndex={1} className="xl:col-span-2 flex flex-col gap-3">
          <SectionHeader
            size="sm"
            title="Primary Flight Display (ARINC 429)"
            trailing={
              <SegmentedControl
                value={renderer}
                onChange={setRenderer}
                options={[
                  { value: 'package', label: 'a429-flight-display' },
                  { value: 'canvas', label: 'Canvas 60fps' },
                ]}
              />
            }
          />
          {renderer === 'package' ? (
            <PackagePFD flight={flight} />
          ) : (
            <CanvasPFD flight={flight} />
          )}
        </Card>

        <Card delayIndex={2} className="flex flex-col justify-between gap-4">
          <SectionHeader
            size="sm"
            title="Attitude & GPS Track"
            trailing={
              <StatusPill tone="primary" dot={false}>
                GPS 3D
              </StatusPill>
            }
          />

          <div className="grid grid-cols-2 gap-2.5">
            <StatTile
              size="compact"
              label="Pitch"
              value={`${flight.pitch_angle >= 0 ? '+' : ''}${flight.pitch_angle.toFixed(1)}°`}
            />
            <StatTile
              size="compact"
              label="Roll"
              value={`${flight.roll_angle >= 0 ? '+' : ''}${flight.roll_angle.toFixed(1)}°`}
            />
            <StatTile size="compact" label="Mach" value={flight.mach.toFixed(2)} />
            <StatTile
              size="compact"
              label="V/S"
              value={`${flight.vertical_speed >= 0 ? '+' : ''}${Math.round(flight.vertical_speed)} fpm`}
            />
          </div>

          <div className="rounded-[16px] bg-surface-subtle p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-muted">Live GPS Track</span>
              <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                HDG {Math.round(flight.true_heading)}° · {track.length} pts
              </span>
            </div>
            <RouteTrackSvg
              track={track}
              lat={flight.latitude}
              lon={flight.longitude}
              heading={flight.true_heading}
            />
            <div className="flex items-center justify-between border-t border-border pt-2 font-mono text-[11px] tabular-nums text-muted">
              <span>LAT {flight.latitude.toFixed(3)}°</span>
              <span>LON {flight.longitude.toFixed(3)}°</span>
              <span className="font-semibold text-on-surface">
                GS {Math.round(flight.ground_speed)} kt
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* ARINC 429 32-bit Word Table */}
      <Card padding="none" delayIndex={3} className="overflow-hidden">
        <SectionHeader
          size="sm"
          title="ARINC 429 Data Bus (32-bit BNR Words)"
          className="border-b border-border px-5 py-3.5"
          trailing={
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <span className="rounded bg-success-bg px-1.5 py-0.5 font-semibold text-on-success-bg">P</span>
              <span className="rounded bg-warning-bg px-1.5 py-0.5 font-semibold text-on-warning-bg">SSM</span>
              <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-on-surface">Data (19b)</span>
              <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-muted">SDI</span>
              <span className="rounded bg-primary-tint px-1.5 py-0.5 font-semibold text-on-primary-tint">Label</span>
            </div>
          }
        />
        <DataTable
          columns={A429_COLUMNS}
          rows={words}
          rowKey={(w) => w.label}
          emptyText="No ARINC 429 words decoded yet."
        />
      </Card>
    </div>
  );
}

function RouteTrackSvg({
  track,
  lat,
  lon,
  heading,
}: {
  track: { lat: number; lon: number }[];
  lat: number;
  lon: number;
  heading: number;
}) {
  const W = 280;
  const H = 112;
  const padX = 24;
  const padY = 18;

  const pts = track.length > 0 ? track : [{ lat, lon }];
  const lats = pts.map((p) => p.lat);
  const lons = pts.map((p) => p.lon);
  const minLatRaw = Math.min(...lats);
  const maxLatRaw = Math.max(...lats);
  const minLonRaw = Math.min(...lons);
  const maxLonRaw = Math.max(...lons);

  const midLat = (minLatRaw + maxLatRaw) / 2;
  const midLon = (minLonRaw + maxLonRaw) / 2;
  const latSpan = Math.max(0.002, (maxLatRaw - minLatRaw) * 1.25);
  const lonSpan = Math.max(0.002, (maxLonRaw - minLonRaw) * 1.25);

  const toX = (lng: number) => padX + ((lng - (midLon - lonSpan / 2)) / lonSpan) * (W - padX * 2);
  const toY = (lt: number) => H - padY - ((lt - (midLat - latSpan / 2)) / latSpan) * (H - padY * 2);

  const polyPoints = pts.map((p) => `${toX(p.lon).toFixed(1)},${toY(p.lat).toFixed(1)}`).join(' ');
  const first = pts[0];
  const last = pts[pts.length - 1];
  const fx = toX(first.lon);
  const fy = toY(first.lat);
  const ax = toX(last.lon);
  const ay = toY(last.lat);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-28 w-full" role="img" aria-label="Live GPS flight track">
      {/* Subtle Lat/Lon Grid */}
      {[24, 56, 88].map((y) => (
        <line key={y} x1="0" y1={y} x2={W} y2={y} stroke="var(--ds-border)" strokeWidth="1" />
      ))}
      {[70, 140, 210].map((x) => (
        <line
          key={x}
          x1={x}
          y1="8"
          x2={x}
          y2={H - 8}
          stroke="var(--ds-border)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
      ))}

      {/* Cardinal N label */}
      <text x={W - 14} y="16" fill="var(--ds-muted)" fontSize="9" fontFamily="monospace">
        N
      </text>

      {/* Bound labels */}
      <text x="6" y="16" fill="var(--ds-muted)" fontSize="8.5" fontFamily="monospace">
        {(midLat + latSpan / 2).toFixed(3)}°
      </text>
      <text x="6" y={H - 6} fill="var(--ds-muted)" fontSize="8.5" fontFamily="monospace">
        {(midLat - latSpan / 2).toFixed(3)}°
      </text>

      {/* Real polyline trail */}
      {pts.length >= 2 && (
        <polyline
          points={polyPoints}
          fill="none"
          stroke="var(--ds-blue)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Origin dot */}
      {pts.length >= 2 && (
        <circle cx={fx} cy={fy} r="3.2" fill="var(--ds-green)" stroke="var(--ds-surface)" strokeWidth="1.4" />
      )}

      {/* Current aircraft position + heading arrow */}
      <g transform={`translate(${ax.toFixed(1)}, ${ay.toFixed(1)})`}>
        <circle r="9" fill="var(--ds-blue)" opacity="0.2" className="animate-pulse-dot" />
        <g transform={`rotate(${heading.toFixed(1)})`}>
          <polygon
            points="0,-7 4.5,5 0,2.5 -4.5,5"
            fill="var(--ds-blue)"
            stroke="var(--ds-surface)"
            strokeWidth="1.2"
          />
        </g>
      </g>
    </svg>
  );
}
