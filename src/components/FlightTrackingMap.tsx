import { useMemo, useState } from 'react';
import { Compass, RotateCcw } from 'lucide-react';
import { FlightParameters } from '../schemas';
import { TrackPoint } from '../store/useTelemetryStore';
import { Button, Card, SectionHeader, SegmentedControl, StatusPill } from './ui';

interface Waypoint {
  code: string;
  label: string;
  lat: number;
  lon: number;
  kind: 'major' | 'regional';
}

const REFERENCE_WAYPOINTS: Waypoint[] = [
  { code: 'KSFO', label: 'San Francisco', lat: 37.6213, lon: -122.379, kind: 'major' },
  { code: 'KOAK', label: 'Oakland', lat: 37.7213, lon: -122.2208, kind: 'regional' },
  { code: 'KSJC', label: 'San Jose', lat: 37.3639, lon: -121.9289, kind: 'regional' },
  { code: 'KMRY', label: 'Monterey', lat: 36.587, lon: -121.843, kind: 'regional' },
  { code: 'KSMF', label: 'Sacramento', lat: 38.6954, lon: -121.5908, kind: 'regional' },
  { code: 'KFAT', label: 'Fresno', lat: 36.7762, lon: -119.7181, kind: 'regional' },
  { code: 'KRNO', label: 'Reno', lat: 39.4991, lon: -119.7681, kind: 'regional' },
  { code: 'KSBA', label: 'Santa Barbara', lat: 34.4262, lon: -119.8404, kind: 'regional' },
  { code: 'KLAX', label: 'Los Angeles', lat: 33.9416, lon: -118.4085, kind: 'major' },
  { code: 'KSAN', label: 'San Diego', lat: 32.7336, lon: -117.1897, kind: 'major' },
  { code: 'KLAS', label: 'Las Vegas', lat: 36.084, lon: -115.1537, kind: 'major' },
  { code: 'KPHX', label: 'Phoenix', lat: 33.4373, lon: -112.0078, kind: 'major' },
  { code: 'KPDX', label: 'Portland', lat: 45.5898, lon: -122.5951, kind: 'major' },
  { code: 'KSEA', label: 'Seattle', lat: 47.4502, lon: -122.3088, kind: 'major' },
];

type RangeNm = 20 | 50 | 150 | 400;
type MapOrientation = 'north-up' | 'track-up';

const RANGE_OPTIONS: { value: string; label: string }[] = [
  { value: '20', label: '20 NM' },
  { value: '50', label: '50 NM' },
  { value: '150', label: '150 NM' },
  { value: '400', label: '400 NM' },
];

const ORIENTATION_OPTIONS: { value: MapOrientation; label: string }[] = [
  { value: 'north-up', label: 'North-Up' },
  { value: 'track-up', label: 'Track-Up' },
];

/** Haversine distance in nautical miles. */
function distanceNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * 3440.065 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatCoord(value: number, pos: string, neg: string): string {
  const dir = value >= 0 ? pos : neg;
  return `${Math.abs(value).toFixed(3)}° ${dir}`;
}

export function FlightTrackingMap({
  flight,
  track,
  onClearTrack,
}: {
  flight: FlightParameters;
  track: TrackPoint[];
  onClearTrack?: () => void;
}) {
  const [rangeNm, setRangeNm] = useState<RangeNm>(50);
  const [orientation, setOrientation] = useState<MapOrientation>('north-up');

  const W = 760;
  const H = 340;
  const cx = W / 2;
  const cy = H / 2;
  const mapRadius = Math.min(W, H) / 2 - 28; // pixels for rangeNm
  const pxPerNm = mapRadius / rangeNm;
  const cosLat = Math.max(0.15, Math.cos((flight.latitude * Math.PI) / 180));

  const project = useMemo(() => {
    const rotRad = orientation === 'track-up' ? (-flight.true_heading * Math.PI) / 180 : 0;
    const cosR = Math.cos(rotRad);
    const sinR = Math.sin(rotRad);
    return (lat: number, lon: number) => {
      // North is -Y, East is +X before rotation
      const eastNm = (lon - flight.longitude) * 60 * cosLat;
      const northNm = (lat - flight.latitude) * 60;
      const rx = eastNm * cosR - (-northNm) * sinR;
      const ry = eastNm * sinR + (-northNm) * cosR;
      return {
        x: cx + rx * pxPerNm,
        y: cy + ry * pxPerNm,
        eastNm,
        northNm,
      };
    };
  }, [orientation, flight.true_heading, flight.latitude, flight.longitude, cosLat, cx, cy, pxPerNm]);

  const trailPoints = useMemo(() => {
    const pts = track.length > 0 ? track : [{ lat: flight.latitude, lon: flight.longitude }];
    return pts.map((p) => project(p.lat, p.lon));
  }, [track, flight.latitude, flight.longitude, project]);

  const polylineStr = trailPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const originPt = trailPoints[0];

  const flownNm = useMemo(() => {
    if (track.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < track.length; i += 1) {
      total += distanceNm(track[i - 1].lat, track[i - 1].lon, track[i].lat, track[i].lon);
    }
    return total;
  }, [track]);

  // 10-minute projected flight vector
  const tenMinNm = (Math.max(0, flight.ground_speed) / 60) * 10;
  const vectorAngleDeg = orientation === 'track-up' ? 0 : flight.true_heading;
  const vectorRad = ((vectorAngleDeg - 90) * Math.PI) / 180;
  const vectorLenPx = Math.min(mapRadius * 1.15, tenMinNm * pxPerNm);
  const vx = cx + Math.cos(vectorRad) * vectorLenPx;
  const vy = cy + Math.sin(vectorRad) * vectorLenPx;

  const visibleWaypoints = useMemo(() => {
    return REFERENCE_WAYPOINTS.map((wp) => {
      const p = project(wp.lat, wp.lon);
      const d = distanceNm(flight.latitude, flight.longitude, wp.lat, wp.lon);
      return { ...wp, x: p.x, y: p.y, dist: d };
    }).filter((wp) => wp.x >= 20 && wp.x <= W - 20 && wp.y >= 20 && wp.y <= H - 20);
  }, [project, flight.latitude, flight.longitude]);

  // Graticule grid spacing adapts to range
  const gridStepDeg = rangeNm <= 25 ? 0.25 : rangeNm <= 80 ? 0.5 : rangeNm <= 200 ? 1 : 2;
  const latLines = useMemo(() => {
    const spanDeg = (rangeNm * 1.6) / 60;
    const start = Math.floor((flight.latitude - spanDeg) / gridStepDeg) * gridStepDeg;
    const end = Math.ceil((flight.latitude + spanDeg) / gridStepDeg) * gridStepDeg;
    const res: number[] = [];
    for (let v = start; v <= end + 1e-6; v += gridStepDeg) res.push(Number(v.toFixed(4)));
    return res;
  }, [flight.latitude, rangeNm, gridStepDeg]);

  const lonLines = useMemo(() => {
    const spanDeg = (rangeNm * 2.2) / (60 * cosLat);
    const start = Math.floor((flight.longitude - spanDeg) / gridStepDeg) * gridStepDeg;
    const end = Math.ceil((flight.longitude + spanDeg) / gridStepDeg) * gridStepDeg;
    const res: number[] = [];
    for (let v = start; v <= end + 1e-6; v += gridStepDeg) res.push(Number(v.toFixed(4)));
    return res;
  }, [flight.longitude, rangeNm, gridStepDeg, cosLat]);

  const compassTicks = Array.from({ length: 12 }, (_, i) => i * 30);
  const aircraftRot = orientation === 'track-up' ? 0 : flight.true_heading;

  return (
    <Card delayIndex={2} className="space-y-3">
      <SectionHeader
        size="sm"
        title="Flight Tracking Map (ND Moving Map)"
        trailing={
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="primary" dot={false}>
              <Compass className="h-3 w-3" />
              {orientation === 'track-up' ? 'TRK-UP' : 'N-UP'} · {rangeNm} NM
            </StatusPill>
            <SegmentedControl
              options={ORIENTATION_OPTIONS}
              value={orientation}
              onChange={setOrientation}
            />
            <SegmentedControl
              options={RANGE_OPTIONS}
              value={String(rangeNm)}
              onChange={(val) => setRangeNm(Number(val) as RangeNm)}
            />
            {onClearTrack && (
              <Button variant="subtle" size="sm" onClick={onClearTrack} title="Clear recorded trail">
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>
        }
      />

      <div className="relative overflow-hidden rounded-[16px] border border-border bg-surface-subtle">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-[300px] w-full sm:h-[340px]"
          role="img"
          aria-label="Flight Tracking Map showing live aircraft position, track history, and nearby airports"
        >
          <defs>
            <radialGradient id="nd-glow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="var(--ds-blue)" stopOpacity="0.08" />
              <stop offset="100%" stopColor="var(--ds-blue)" stopOpacity="0" />
            </radialGradient>
            <clipPath id="nd-clip">
              <rect x="0" y="0" width={W} height={H} rx="14" />
            </clipPath>
          </defs>

          <g clipPath="url(#nd-clip)">
            {/* Ambient ND background glow */}
            <rect x="0" y="0" width={W} height={H} fill="url(#nd-glow)" />

            {/* Lat / Lon Graticule */}
            {orientation === 'north-up' && (
              <g opacity="0.55">
                {latLines.map((lat) => {
                  const p = project(lat, flight.longitude);
                  if (p.y < 14 || p.y > H - 14) return null;
                  return (
                    <g key={`lat-${lat}`}>
                      <line
                        x1={0}
                        y1={p.y}
                        x2={W}
                        y2={p.y}
                        stroke="var(--ds-border)"
                        strokeWidth="1"
                        strokeDasharray="3 5"
                      />
                      <text
                        x={10}
                        y={p.y - 4}
                        fill="var(--ds-muted)"
                        fontSize="9.5"
                        fontFamily="ui-monospace, SFMono-Regular, monospace"
                      >
                        {lat.toFixed(gridStepDeg < 1 ? 2 : 0)}°N
                      </text>
                    </g>
                  );
                })}
                {lonLines.map((lon) => {
                  const p = project(flight.latitude, lon);
                  if (p.x < 36 || p.x > W - 20) return null;
                  return (
                    <g key={`lon-${lon}`}>
                      <line
                        x1={p.x}
                        y1={0}
                        x2={p.x}
                        y2={H}
                        stroke="var(--ds-border)"
                        strokeWidth="1"
                        strokeDasharray="3 5"
                      />
                      <text
                        x={p.x + 4}
                        y={H - 8}
                        fill="var(--ds-muted)"
                        fontSize="9.5"
                        fontFamily="ui-monospace, SFMono-Regular, monospace"
                      >
                        {Math.abs(lon).toFixed(gridStepDeg < 1 ? 2 : 0)}°W
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* Concentric Range Rings */}
            {[0.5, 1].map((frac) => {
              const r = mapRadius * frac;
              const nmLabel = Math.round(rangeNm * frac);
              return (
                <g key={frac}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="none"
                    stroke="var(--ds-border)"
                    strokeWidth={frac === 1 ? '1.4' : '1'}
                    strokeDasharray={frac === 1 ? undefined : '4 4'}
                  />
                  <text
                    x={cx + r * 0.707 + 4}
                    y={cy - r * 0.707 + 4}
                    fill="var(--ds-muted)"
                    fontSize="9.5"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                    fontWeight="600"
                  >
                    {nmLabel}nm
                  </text>
                </g>
              );
            })}

            {/* Compass Rose Ticks & Cardinal Labels */}
            {compassTicks.map((deg) => {
              const displayDeg = orientation === 'track-up' ? deg - flight.true_heading : deg;
              const rad = ((displayDeg - 90) * Math.PI) / 180;
              const x1 = cx + Math.cos(rad) * (mapRadius - 5);
              const y1 = cy + Math.sin(rad) * (mapRadius - 5);
              const x2 = cx + Math.cos(rad) * (mapRadius + 2);
              const y2 = cy + Math.sin(rad) * (mapRadius + 2);
              const lx = cx + Math.cos(rad) * (mapRadius + 14);
              const ly = cy + Math.sin(rad) * (mapRadius + 14) + 3.5;
              const label =
                deg === 0
                  ? 'N'
                  : deg === 90
                    ? 'E'
                    : deg === 180
                      ? 'S'
                      : deg === 270
                        ? 'W'
                        : `${String(deg / 10).padStart(2, '0')}`;
              const isCardinal = deg % 90 === 0;
              return (
                <g key={deg}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isCardinal ? 'var(--ds-on-surface)' : 'var(--ds-muted)'}
                    strokeWidth={isCardinal ? '1.6' : '1'}
                    opacity={isCardinal ? 0.75 : 0.45}
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    fill={deg === 0 ? 'var(--ds-blue)' : 'var(--ds-muted)'}
                    fontSize={isCardinal ? '10.5' : '8.5'}
                    fontWeight={isCardinal ? '700' : '500'}
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            {/* Nearby Airports / Waypoints */}
            {visibleWaypoints.map((wp) => (
              <g key={wp.code} transform={`translate(${wp.x.toFixed(1)}, ${wp.y.toFixed(1)})`}>
                <circle
                  r={wp.kind === 'major' ? 4 : 2.8}
                  fill="none"
                  stroke={wp.kind === 'major' ? 'var(--ds-blue)' : 'var(--ds-muted)'}
                  strokeWidth={wp.kind === 'major' ? '1.8' : '1.3'}
                />
                <circle
                  r="1.2"
                  fill={wp.kind === 'major' ? 'var(--ds-blue)' : 'var(--ds-muted)'}
                />
                <text
                  x="7"
                  y="3"
                  fill="var(--ds-on-surface)"
                  fontSize="10"
                  fontWeight={wp.kind === 'major' ? '700' : '500'}
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                  opacity={wp.kind === 'major' ? 0.9 : 0.72}
                >
                  {wp.code}
                </text>
              </g>
            ))}

            {/* 10-minute projected track vector */}
            <line
              x1={cx}
              y1={cy}
              x2={vx}
              y2={vy}
              stroke="var(--ds-green)"
              strokeWidth="1.8"
              strokeDasharray="6 5"
              opacity="0.85"
            />
            <circle cx={vx} cy={vy} r="2.5" fill="var(--ds-green)" opacity="0.85" />

            {/* Flown Track History Polyline */}
            {trailPoints.length >= 2 && (
              <polyline
                points={polylineStr}
                fill="none"
                stroke="var(--ds-blue)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Origin Marker */}
            {trailPoints.length >= 2 && (
              <g transform={`translate(${originPt.x.toFixed(1)}, ${originPt.y.toFixed(1)})`}>
                <circle
                  r="4"
                  fill="var(--ds-green)"
                  stroke="var(--ds-surface)"
                  strokeWidth="1.5"
                />
              </g>
            )}

            {/* Current Aircraft Position Symbol */}
            <g transform={`translate(${cx}, ${cy})`}>
              <circle r="15" fill="var(--ds-blue)" opacity="0.14" className="animate-pulse-dot" />
              <g transform={`rotate(${aircraftRot.toFixed(1)})`}>
                <path
                  d="M0,-12 L2.2,-4 L11,2 L11,4.5 L2.2,2.2 L2,8 L5,10 L5,11.6 L0,10.2 L-5,11.6 L-5,10 L-2,8 L-2.2,2.2 L-11,4.5 L-11,2 L-2.2,-4 Z"
                  fill="var(--ds-blue)"
                  stroke="var(--ds-surface)"
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>

          {/* Top-left floating Legend */}
          <g transform="translate(14, 16)">
            <rect
              x="0"
              y="0"
              width="148"
              height="40"
              rx="10"
              fill="var(--ds-surface)"
              opacity="0.88"
              stroke="var(--ds-border)"
            />
            <line x1="10" y1="14" x2="26" y2="14" stroke="var(--ds-blue)" strokeWidth="2.4" />
            <text x="32" y="17" fill="var(--ds-muted)" fontSize="9.5" fontFamily="ui-sans-serif, system-ui">
              Flown Track
            </text>
            <line
              x1="10"
              y1="28"
              x2="26"
              y2="28"
              stroke="var(--ds-green)"
              strokeWidth="1.8"
              strokeDasharray="4 3"
            />
            <text x="32" y="31" fill="var(--ds-muted)" fontSize="9.5" fontFamily="ui-sans-serif, system-ui">
              10-min Vector ({Math.round(tenMinNm)} nm)
            </text>
          </g>
        </svg>
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-[12px] bg-surface-subtle px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">Latitude</div>
          <div className="font-mono text-xs font-semibold tabular-nums text-on-surface">
            {formatCoord(flight.latitude, 'N', 'S')}
          </div>
        </div>
        <div className="rounded-[12px] bg-surface-subtle px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">Longitude</div>
          <div className="font-mono text-xs font-semibold tabular-nums text-on-surface">
            {formatCoord(flight.longitude, 'E', 'W')}
          </div>
        </div>
        <div className="rounded-[12px] bg-surface-subtle px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">Heading</div>
          <div className="font-mono text-xs font-semibold tabular-nums text-primary">
            {Math.round(flight.true_heading).toString().padStart(3, '0')}° T
          </div>
        </div>
        <div className="rounded-[12px] bg-surface-subtle px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">Ground Spd</div>
          <div className="font-mono text-xs font-semibold tabular-nums text-on-surface">
            {Math.round(flight.ground_speed)} kt
          </div>
        </div>
        <div className="rounded-[12px] bg-surface-subtle px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">Flown Dist</div>
          <div className="font-mono text-xs font-semibold tabular-nums text-on-surface">
            {flownNm.toFixed(1)} nm
          </div>
        </div>
        <div className="rounded-[12px] bg-surface-subtle px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">Track Pts</div>
          <div className="font-mono text-xs font-semibold tabular-nums text-on-surface">
            {track.length}
          </div>
        </div>
      </div>
    </Card>
  );
}
