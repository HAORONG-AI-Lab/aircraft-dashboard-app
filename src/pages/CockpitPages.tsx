import { useState } from 'react';
import {
  Bluetooth,
  Cpu,
  Flame,
  Headphones,
  Lightbulb,
  Lock,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  Radar,
  Server,
  SkipBack,
  SkipForward,
  Snowflake,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  Button,
  Card,
  ListGroup,
  ListRow,
  SectionHeader,
  SegmentedControl,
  Slider,
  StatTile,
  StatusPill,
  ToggleSwitch,
} from '../components/ui';
import { useShallow } from 'zustand/react/shallow';
import { useDashboardStore } from '../store/useDashboardStore';
import { useTelemetryStore } from '../store/useTelemetryStore';

function FlightSummaryTile() {
  const a429 = useTelemetryStore((s) => s.a429);
  return (
    <StatTile
      delayIndex={2}
      label="Altitude & Speed"
      value={a429 ? `${Math.round(a429.flight.altitude).toLocaleString()} ft` : '--'}
      subtext={
        a429
          ? `${Math.round(a429.flight.airspeed)} kt · HDG ${String(Math.round(a429.flight.true_heading) % 360).padStart(3, '0')}°`
          : 'Waiting A429'
      }
      badge={
        <StatusPill tone="primary" dot={false}>
          {(a429?.flight.phase ?? 'cruise').toUpperCase()}
        </StatusPill>
      }
    />
  );
}

/* =====================================================================
 * Overview Dashboard (Google Home style)
 * ===================================================================== */
export function LandingPage({
  readOnly = false,
  onRequireLogin,
}: {
  readOnly?: boolean;
  onRequireLogin?: () => void;
} = {}) {
  const { stats, uci, setActiveTab, updateUciOption } = useDashboardStore(
    useShallow((s) => ({
      stats: s.stats,
      uci: s.uci,
      setActiveTab: s.setActiveTab,
      updateUciOption: s.updateUciOption,
    })),
  );
  const lights = uci.lights?.sections ?? [];
  const activeLights = lights.filter((s) => s.options.enabled === '1').length;
  const acZones = uci.ac?.sections ?? [];
  const activeAc = acZones.filter((z) => z.options.enabled === '1').length;

  const firstLight = lights[0];
  const secondLight = lights[1];
  const firstAc = acZones[1] ?? acZones[0];

  const serviceList = Object.entries(stats?.services ?? {});

  return (
    <div className="space-y-5">
      {/* Top 4 StatTiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          delayIndex={0}
          label="OpenWrt Host"
          value={stats?.hostname ?? 'rpi4-avionics'}
          subtext={stats?.platform ?? 'aarch64 · 25.12.7'}
          badge={<StatusPill tone="success" dot={false}>Online</StatusPill>}
        />
        <StatTile
          delayIndex={1}
          label="SoC Temperature"
          value={stats?.cpu_temp_c != null ? `${stats.cpu_temp_c.toFixed(1)} °C` : `Load ${stats?.load_1m ?? 0}`}
          subtext={`RAM ${stats?.mem_used_mb ?? 612}/${stats?.mem_total_mb ?? 3890} MB`}
          icon={<Cpu className="h-4 w-4 text-system-green" />}
        />
        <FlightSummaryTile />
        <StatTile
          delayIndex={3}
          label="Cabin Systems"
          value={`${activeLights}/${lights.length || 4} Lights`}
          subtext={`${activeAc}/${acZones.length || 3} AC Zones Active`}
          icon={<Sun className="h-4 w-4 text-system-amber" />}
        />
      </div>

      {/* Bottom 2-Column Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Service Mesh Health */}
        <Card delayIndex={4} className="flex flex-col gap-4">
          <SectionHeader
            title="Service Mesh Health"
            subtitle="OpenWrt procd daemons & avionics bus services"
            trailing={
              <span className="font-mono text-xs tabular-nums text-muted">
                {serviceList.length || 4} / {serviceList.length || 4} healthy
              </span>
            }
          />
          <ListGroup>
            {serviceList.map(([name, st], idx) => (
              <ListRow
                key={name}
                leading={
                  idx % 2 === 0 ? (
                    <Server className="h-4 w-4 text-primary" />
                  ) : (
                    <Radar className="h-4 w-4 text-primary" />
                  )
                }
                title={<span className="font-mono text-[13px]">{name}</span>}
                subtitle={
                  name.includes('dashboard')
                    ? 'HTTP / WebSocket API · Port 3000'
                    : name.includes('a429')
                      ? 'ARINC 429 BNR Word Generator'
                      : name.includes('mqtt')
                        ? 'Mosquitto Broker · Port 1883'
                        : 'rpcd System & Thermal Poller'
                }
                trailing={
                  <StatusPill tone={st === 'online' ? 'success' : 'warning'} dot={false}>
                    {st === 'online' ? 'Online' : st}
                  </StatusPill>
                }
              />
            ))}
          </ListGroup>
        </Card>

        {/* Quick Cabin Controls (Google Home interactive color tiles!) */}
        <Card delayIndex={5} className="flex flex-col gap-4">
          <SectionHeader
            title="Cabin Status"
            subtitle={
              readOnly
                ? 'Read-only preview · Sign in to toggle cabin zones'
                : 'Tap a tile to toggle active cabin zones'
            }
            trailing={
              readOnly ? (
                <Button variant="tonal" size="sm" onClick={onRequireLogin}>
                  <Lock className="h-3.5 w-3.5" />
                  Sign In to Control
                </Button>
              ) : (
                <Button variant="tonal" size="sm" onClick={() => setActiveTab('cabin')}>
                  All Zones
                </Button>
              )
            }
          />

          <div className="grid flex-1 grid-cols-2 gap-3">
            {[firstLight, secondLight].filter(Boolean).map((l) => {
              const on = l.options.enabled === '1';
              const br = Number(l.options.brightness ?? 70);
              return (
                <button
                  key={l.uuid}
                  type="button"
                  onClick={() => {
                    if (readOnly) onRequireLogin?.();
                    else updateUciOption('lights', l.uuid, { enabled: on ? '0' : '1' });
                  }}
                  className={`flex flex-col justify-between gap-5 rounded-[18px] p-4 text-left transition-all duration-200 active:scale-[0.97] cursor-pointer ${
                    on ? 'bg-warning-bg text-on-warning-bg' : 'bg-surface-subtle text-muted'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-system-amber shadow-xs">
                      <Lightbulb className={`h-5 w-5 ${on ? '' : 'text-muted'}`} />
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-on-surface">
                      {on ? `${br}%` : 'Off'}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-on-surface capitalize">
                      {l.name ?? 'Light'}
                    </div>
                    <div className="text-xs">{on ? 'On · Warm White' : 'Off · Standby'}</div>
                  </div>
                </button>
              );
            })}

            {firstAc && (() => {
              const on = firstAc.options.enabled === '1';
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (readOnly) onRequireLogin?.();
                    else updateUciOption('ac', firstAc.uuid, { enabled: on ? '0' : '1' });
                  }}
                  className={`flex flex-col justify-between gap-5 rounded-[18px] p-4 text-left transition-all duration-200 active:scale-[0.97] cursor-pointer ${
                    on ? 'bg-primary-tint text-on-primary-tint' : 'bg-surface-subtle text-muted'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-primary shadow-xs">
                      <Snowflake className={`h-5 w-5 ${on ? '' : 'text-muted'}`} />
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      {firstAc.options.target_temp ?? 21}°C
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-semibold capitalize">
                      {firstAc.name ?? 'Forward Cabin'}
                    </div>
                    <div className="text-xs">
                      {on
                        ? `${firstAc.options.mode ?? 'Auto'} · Fan ${firstAc.options.fan_speed ?? 3}`
                        : 'Off · Standby'}
                    </div>
                  </div>
                </button>
              );
            })()}

            <button
              type="button"
              onClick={() => {
                if (readOnly) onRequireLogin?.();
                else setActiveTab('music');
              }}
              className="flex flex-col justify-between gap-5 rounded-[18px] bg-success-bg p-4 text-left text-on-success-bg transition-all duration-200 active:scale-[0.97] cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-system-green shadow-xs">
                  <Music className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums">Ch 2</span>
              </div>
              <div>
                <div className="text-sm font-semibold text-on-surface">Cabin Audio</div>
                <div className="text-xs">Playing · Ambient</div>
              </div>
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* =====================================================================
 * Unified Cabin Page (Lights + Climate with All / Lights / Climate filter)
 * ===================================================================== */
export function CabinPage() {
  const { lightsPkg, acPkg, updateUciOption } = useDashboardStore(
    useShallow((s) => ({
      lightsPkg: s.uci.lights,
      acPkg: s.uci.ac,
      updateUciOption: s.updateUciOption,
    })),
  );
  const [filter, setFilter] = useState<'all' | 'lights' | 'climate'>('all');
  const [activeScene, setActiveScene] = useState<'boarding' | 'cruise' | 'night' | 'off' | null>(null);

  const applyScene = (scene: 'boarding' | 'cruise' | 'night' | 'off') => {
    setActiveScene(scene);
    const lights = lightsPkg?.sections ?? [];
    const ac = acPkg?.sections ?? [];

    lights.forEach((sec, idx) => {
      if (scene === 'boarding') {
        updateUciOption('lights', sec.uuid, { enabled: '1', brightness: '90' });
      } else if (scene === 'cruise') {
        const levels = [78, 65, 42, 0];
        const b = levels[idx] ?? 50;
        updateUciOption('lights', sec.uuid, { enabled: b > 0 ? '1' : '0', brightness: String(b) });
      } else if (scene === 'night') {
        const levels = [25, 15, 30, 0];
        const b = levels[idx] ?? 15;
        updateUciOption('lights', sec.uuid, { enabled: b > 0 ? '1' : '0', brightness: String(b) });
      } else {
        updateUciOption('lights', sec.uuid, { enabled: '0', brightness: '0' });
      }
    });

    ac.forEach((sec, idx) => {
      if (scene === 'boarding') {
        updateUciOption('ac', sec.uuid, { enabled: '1', target_temp: '21', mode: 'auto', fan_speed: '3' });
      } else if (scene === 'cruise') {
        if (idx === 0) {
          updateUciOption('ac', sec.uuid, { enabled: '1', target_temp: '20', mode: 'cool', fan_speed: '4' });
        } else if (idx === 1) {
          updateUciOption('ac', sec.uuid, { enabled: '1', target_temp: '21', mode: 'auto', fan_speed: '3' });
        } else {
          updateUciOption('ac', sec.uuid, { enabled: '0', target_temp: '22', mode: 'auto', fan_speed: '1' });
        }
      } else if (scene === 'night') {
        updateUciOption('ac', sec.uuid, { enabled: '1', target_temp: '22', mode: 'auto', fan_speed: '1' });
      } else {
        updateUciOption('ac', sec.uuid, { enabled: '0' });
      }
    });
  };

  return (
    <div className="space-y-6">
      <Card delayIndex={0} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted">
            Scenes
          </span>
          {(
            [
              { id: 'boarding', label: 'Boarding' },
              { id: 'cruise', label: 'Cruise' },
              { id: 'night', label: 'Night' },
              { id: 'off', label: 'All Off' },
            ] as const
          ).map((s) => (
            <Button
              key={s.id}
              variant={activeScene === s.id ? 'tonal' : 'subtle'}
              size="sm"
              onClick={() => applyScene(s.id)}
            >
              {s.label}
            </Button>
          ))}
        </div>

        <SegmentedControl
          value={filter}
          onChange={setFilter}
          bg="subtle"
          options={[
            { value: 'all', label: 'All Zones' },
            { value: 'lights', label: <><Lightbulb className="h-3.5 w-3.5" /> Lights</> },
            { value: 'climate', label: <><Snowflake className="h-3.5 w-3.5" /> Climate</> },
          ]}
        />
      </Card>

      {(filter === 'all' || filter === 'lights') && <LightsPage />}
      {(filter === 'all' || filter === 'climate') && <AcPage />}
    </div>
  );
}

/* =====================================================================
 * Cabin Lights Page (Google Home Dimmer Tiles)
 * ===================================================================== */
export function LightsPage() {
  const { lightsPkg, updateUciOption } = useDashboardStore(
    useShallow((s) => ({ lightsPkg: s.uci.lights, updateUciOption: s.updateUciOption })),
  );
  const sections = lightsPkg?.sections ?? [];
  const activeCount = sections.filter((s) => s.options.enabled === '1').length;

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Lighting Zones"
        subtitle="Synchronized bidirectionally with OpenWrt uci/lights"
        trailing={
          <span className="font-mono text-xs tabular-nums text-muted">
            {activeCount} / {sections.length} Active
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {sections.map((sec, i) => {
          const enabled = sec.options.enabled === '1';
          const brightness = Number(sec.options.brightness ?? 50);
          return (
            <Card
              key={sec.uuid}
              delayIndex={i}
              className={`relative overflow-hidden flex flex-col gap-5 transition-all duration-200 ${
                enabled ? 'ring-1 ring-system-amber/25' : ''
              }`}
            >
              {/* Soft tonal brightness wash behind the card when ON */}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 bg-warning-bg/75 transition-all duration-200"
                style={{ width: enabled ? `${brightness}%` : '0%' }}
              />

              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-200 ${
                      enabled ? 'bg-surface text-system-amber shadow-xs' : 'bg-surface-subtle text-muted'
                    }`}
                  >
                    <Lightbulb className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold capitalize text-on-surface">
                      {sec.name ?? sec.section_type}
                    </h3>
                    <p className="text-xs text-muted">
                      {sec.options.desc ?? sec.uuid.slice(0, 8)}
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={enabled}
                  tone="amber"
                  label={`Toggle ${sec.name ?? 'Light'}`}
                  onChange={(next) =>
                    updateUciOption('lights', sec.uuid, {
                      enabled: next ? '1' : '0',
                      ...(next && brightness === 0 ? { brightness: '65' } : {}),
                    })
                  }
                />
              </div>

              <div className="relative">
                <Slider
                  label="Brightness"
                  valueText={enabled ? `${brightness}%` : 'Off'}
                  min={0}
                  max={100}
                  value={enabled ? brightness : 0}
                  accent="amber"
                  onChange={(val) =>
                    updateUciOption('lights', sec.uuid, {
                      brightness: String(val),
                      enabled: val > 0 ? '1' : '0',
                    })
                  }
                />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* =====================================================================
 * Cabin Climate Page (Google Home Color-Coded HVAC)
 * ===================================================================== */
export function AcPage() {
  const { acPkg, updateUciOption } = useDashboardStore(
    useShallow((s) => ({ acPkg: s.uci.ac, updateUciOption: s.updateUciOption })),
  );
  const sections = acPkg?.sections ?? [];
  const activeCount = sections.filter((s) => s.options.enabled === '1').length;

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Climate Zones"
        subtitle="Multi-zone temperature, airflow & HVAC modes (uci/ac)"
        trailing={
          <span className="font-mono text-xs tabular-nums text-muted">
            {activeCount} / {sections.length} Active
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {sections.map((sec, i) => {
          const enabled = sec.options.enabled === '1';
          const temp = Number(sec.options.target_temp ?? 21);
          const fan = Number(sec.options.fan_speed ?? 2);
          const mode = (sec.options.mode ?? 'auto') as 'cool' | 'auto' | 'heat';

          const toneClass = !enabled
            ? 'bg-surface'
            : mode === 'cool'
              ? 'bg-primary-tint/55'
              : mode === 'heat'
                ? 'bg-warning-bg/75'
                : 'bg-success-bg/65';

          return (
            <Card
              key={sec.uuid}
              delayIndex={i}
              className={`flex flex-col gap-5 transition-colors duration-300 ${toneClass}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold capitalize text-on-surface">
                    {sec.name ?? sec.section_type}
                  </h3>
                  <p className="text-xs text-muted capitalize">
                    {enabled ? `${mode} · Fan Level ${fan}` : 'Standby'}
                  </p>
                </div>
                <ToggleSwitch
                  checked={enabled}
                  tone="green"
                  label={`Toggle ${sec.name ?? 'AC'}`}
                  onChange={(next) =>
                    updateUciOption('ac', sec.uuid, { enabled: next ? '1' : '0' })
                  }
                />
              </div>

              <div className="flex items-center justify-center gap-5 py-1">
                <button
                  type="button"
                  aria-label="Decrease temperature"
                  onClick={() =>
                    updateUciOption('ac', sec.uuid, { target_temp: String(Math.max(16, temp - 1)) })
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-on-surface shadow-xs transition hover:bg-primary-tint active:scale-90 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <div key={temp} className="animate-num-pop min-w-[72px] text-center">
                  <div className="font-mono text-3xl font-semibold tabular-nums text-on-surface">
                    {temp}°C
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Increase temperature"
                  onClick={() =>
                    updateUciOption('ac', sec.uuid, { target_temp: String(Math.min(28, temp + 1)) })
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-on-surface shadow-xs transition hover:bg-primary-tint active:scale-90 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <SegmentedControl
                fullWidth
                bg="surface"
                value={mode}
                onChange={(m) => updateUciOption('ac', sec.uuid, { mode: m, enabled: '1' })}
                options={[
                  { value: 'cool', label: <><Snowflake className="h-3 w-3" /> Cool</> },
                  { value: 'auto', label: <><Sparkles className="h-3 w-3" /> Auto</> },
                  { value: 'heat', label: <><Flame className="h-3 w-3" /> Heat</> },
                ]}
              />

              <Slider
                label="Fan Speed"
                valueText={`Level ${fan} / 5`}
                min={1}
                max={5}
                value={fan}
                onChange={(val) => updateUciOption('ac', sec.uuid, { fan_speed: String(val) })}
              />
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* =====================================================================
 * Cabin Music Page
 * ===================================================================== */
export function MusicPage() {
  const musicPkg = useDashboardStore((s) => s.uci.music);
  const songs = musicPkg?.sections ?? [];
  const [currentIdx, setCurrentIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const current = songs[currentIdx];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <Card delayIndex={0} className="flex flex-col items-center justify-center gap-5 text-center">
        <div
          className={`flex h-28 w-28 items-center justify-center rounded-[28px] bg-primary-tint text-5xl transition-transform duration-300 ${
            playing ? 'scale-100' : 'scale-95 opacity-80'
          }`}
        >
          {current?.options.cover ?? <Music className="h-10 w-10 text-primary" />}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-on-surface">
            {current?.options.title ?? 'No Track Loaded'}
          </h3>
          <p className="text-xs text-muted mt-0.5">
            {current?.options.artist ?? 'Cabin Audio'} · {current?.options.album ?? 'Playlist'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="subtle"
            size="sm"
            onClick={() =>
              setCurrentIdx((i) => (i - 1 + songs.length) % Math.max(1, songs.length))
            }
          >
            <SkipBack className="h-4 w-4" />
          </Button>
          <Button variant="primary" onClick={() => setPlaying((p) => !p)} className="px-6 py-3">
            {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </Button>
          <Button
            variant="subtle"
            size="sm"
            onClick={() => setCurrentIdx((i) => (i + 1) % Math.max(1, songs.length))}
          >
            <SkipForward className="h-4 w-4" />
          </Button>
        </div>
      </Card>

      <Card delayIndex={1} className="lg:col-span-2 flex flex-col gap-4">
        <SectionHeader
          title="Cabin Playlist"
          subtitle="Demo playlist UI · Local state only"
          trailing={<StatusPill tone="warning" dot={false}>UI Preview · Local State</StatusPill>}
        />
        <ListGroup>
          {songs.map((s, idx) => (
            <button
              key={s.uuid}
              type="button"
              onClick={() => {
                setCurrentIdx(idx);
                setPlaying(true);
              }}
              className={`flex w-full items-center justify-between px-4 py-3 text-left transition-colors cursor-pointer ${
                idx === currentIdx ? 'bg-primary-tint/70 text-on-primary-tint' : 'hover:bg-surface/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{s.options.cover ?? '🎵'}</span>
                <div>
                  <div className="text-sm font-medium text-on-surface">{s.options.title}</div>
                  <div className="text-xs text-muted">{s.options.artist}</div>
                </div>
              </div>
              <span className="font-mono text-xs tabular-nums text-muted">
                {Math.floor(Number(s.options.duration ?? 0) / 60)}:
                {String(Number(s.options.duration ?? 0) % 60).padStart(2, '0')}
              </span>
            </button>
          ))}
        </ListGroup>
      </Card>
    </div>
  );
}

/* =====================================================================
 * Bluetooth Page
 * ===================================================================== */
export function BluetoothPage() {
  const [enabled, setEnabled] = useState(true);
  const [devices, setDevices] = useState([
    { id: 'bt-1', name: 'Pilot Headset A20', addr: 'AA:BB:CC:11:22:33', connected: true },
    { id: 'bt-2', name: 'Cabin iPad Pro', addr: 'AA:BB:CC:44:55:66', connected: false },
    { id: 'bt-3', name: 'Co-Pilot Audio Hub', addr: 'AA:BB:CC:77:88:99', connected: false },
  ]);

  return (
    <div className="space-y-4">
      <Card delayIndex={0} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-tint text-on-primary-tint">
            <Bluetooth className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-on-surface">Bluetooth Audio &amp; Devices</h2>
            <p className="text-xs text-muted">Raspberry Pi 4B integrated Bluetooth controller</p>
          </div>
        </div>
        <ToggleSwitch
          checked={enabled}
          tone="primary"
          label="Toggle Bluetooth"
          onChange={setEnabled}
        />
      </Card>

      <Card delayIndex={1} className="flex flex-col gap-3">
        <SectionHeader
          title="Paired Devices"
          subtitle="Bluetooth pairing UI · Local state only"
          trailing={<StatusPill tone="warning" dot={false}>UI Preview · Local State</StatusPill>}
        />
        <ListGroup>
          {devices.map((d) => (
            <ListRow
              key={d.id}
              leading={<Headphones className="h-4 w-4 text-primary" />}
              title={d.name}
              subtitle={<span className="font-mono text-xs">{d.addr}</span>}
              trailing={
                <Button
                  size="sm"
                  disabled={!enabled}
                  variant={d.connected ? 'tonal' : 'secondary'}
                  onClick={() =>
                    setDevices((list) =>
                      list.map((item) =>
                        item.id === d.id ? { ...item, connected: !item.connected } : item,
                      ),
                    )
                  }
                >
                  {d.connected ? 'Connected' : 'Connect'}
                </Button>
              }
            />
          ))}
        </ListGroup>
      </Card>
    </div>
  );
}
