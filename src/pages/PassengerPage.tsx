import { useEffect, useMemo, useState } from 'react';
import {
  BatteryCharging,
  Bell,
  BellOff,
  Compass,
  Headphones,
  Lightbulb,
  Lock,
  Minus,
  Moon,
  Pause,
  Play,
  Plane,
  Plus,
  SkipBack,
  SkipForward,
  Sun,
  Tablet,
  Thermometer,
  Volume2,
  Wifi,
  Wind,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { FlightTrackingMap } from '../components/FlightTrackingMap';
import {
  Button,
  Card,
  IconButton,
  SectionHeader,
  SegmentedControl,
  Slider,
  StatusPill,
  ToggleSwitch,
} from '../components/ui';
import { useDashboardStore } from '../store/useDashboardStore';
import { useTelemetryStore } from '../store/useTelemetryStore';

type MoodId = 'boarding' | 'cruise' | 'cinema' | 'sleep';
type ShadeState = 'open' | 'half' | 'closed';

const MOOD_PRESETS: {
  id: MoodId;
  label: string;
  desc: string;
  lightOn: string;
  brightness: string;
  acTemp: string;
  acMode: string;
}[] = [
  {
    id: 'boarding',
    label: 'Boarding',
    desc: 'Bright welcome · 21°C',
    lightOn: '1',
    brightness: '90',
    acTemp: '21',
    acMode: 'auto',
  },
  {
    id: 'cruise',
    label: 'Cruise',
    desc: 'Balanced daylight · 22°C',
    lightOn: '1',
    brightness: '65',
    acTemp: '22',
    acMode: 'auto',
  },
  {
    id: 'cinema',
    label: 'Cinema',
    desc: 'Dimmed warm · 21°C',
    lightOn: '1',
    brightness: '20',
    acTemp: '21',
    acMode: 'cool',
  },
  {
    id: 'sleep',
    label: 'Sleep',
    desc: 'Lights off · 20°C quiet',
    lightOn: '0',
    brightness: '0',
    acTemp: '20',
    acMode: 'auto',
  },
];

const SHADE_ZONES = [
  { id: 'fwd-l', label: 'Forward Left' },
  { id: 'fwd-r', label: 'Forward Right' },
  { id: 'mid-l', label: 'Club Left' },
  { id: 'mid-r', label: 'Club Right' },
  { id: 'aft-l', label: 'Aft Suite Left' },
  { id: 'aft-r', label: 'Aft Suite Right' },
];

const PHASE_LABELS: Record<string, string> = {
  takeoff: 'Takeoff',
  climb: 'Climbing',
  cruise: 'Cruising',
  turn: 'Banking Turn',
  descent: 'Descending',
  approach: 'Approach',
};

const formatZoneTitle = (raw: string | null | undefined, fallback: string) =>
  (raw || fallback).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function PassengerPage({
  onExitPassenger,
  onRequireLogin,
}: {
  onExitPassenger: () => void;
  onRequireLogin: () => void;
}) {
  const {
    uci,
    user,
    theme,
    toggleTheme,
    updateUciOption,
    showToast,
  } = useDashboardStore(
    useShallow((s) => ({
      uci: s.uci,
      user: s.user,
      theme: s.theme,
      toggleTheme: s.toggleTheme,
      updateUciOption: s.updateUciOption,
      showToast: s.showToast,
    })),
  );
  const { a429, track, resetTrack } = useTelemetryStore(
    useShallow((s) => ({ a429: s.a429, track: s.track, resetTrack: s.resetTrack })),
  );

  const [section, setSection] = useState<'cabin' | 'map' | 'media'>('cabin');
  const [ipadFrame, setIpadFrame] = useState(true);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );
  const [activeMood, setActiveMood] = useState<MoodId>('cruise');
  const [crewCall, setCrewCall] = useState(false);
  const [dnd, setDnd] = useState(false);
  const [shades, setShades] = useState<Record<string, ShadeState>>({
    'fwd-l': 'open',
    'fwd-r': 'open',
    'mid-l': 'half',
    'mid-r': 'half',
    'aft-l': 'closed',
    'aft-r': 'closed',
  });
  const [isPlaying, setIsPlaying] = useState(true);
  const [trackIndex, setTrackIndex] = useState(0);
  const [volume, setVolume] = useState(55);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const lights = uci.lights?.sections ?? [];
  const acZones = uci.ac?.sections ?? [];
  const musicTracks = useMemo(() => {
    const raw = uci.music?.sections ?? [];
    if (raw.length > 0) return raw;
    return [
      {
        section_type: 'track',
        name: 'track-1',
        uuid: 'fallback-1',
        options: { title: 'Stratosphere Ambient', artist: 'Cabin Audio', album: 'Cruise Set' },
        lists: {},
      },
      {
        section_type: 'track',
        name: 'track-2',
        uuid: 'fallback-2',
        options: { title: 'Cloudline Horizon', artist: 'Aero Ensemble', album: 'FL350 Sessions' },
        lists: {},
      },
    ];
  }, [uci.music]);

  const currentTrack = musicTracks[trackIndex % musicTracks.length];
  const isAuthenticated = Boolean(user);
  const flight = a429?.flight;

  const ensureAuth = () => {
    if (!isAuthenticated) {
      onRequireLogin();
      return false;
    }
    return true;
  };

  const applyMood = (preset: (typeof MOOD_PRESETS)[number]) => {
    if (!ensureAuth()) return;
    setActiveMood(preset.id);
    for (const sec of lights) {
      updateUciOption('lights', sec.uuid, {
        enabled: preset.lightOn,
        brightness: preset.brightness,
      });
    }
    for (const sec of acZones) {
      updateUciOption('ac', sec.uuid, {
        enabled: '1',
        target_temp: preset.acTemp,
        mode: preset.acMode,
      });
    }
    showToast('success', `Cabin mood set to ${preset.label}`);
  };

  const setAllShades = (state: ShadeState) => {
    setShades(Object.fromEntries(SHADE_ZONES.map((z) => [z.id, state])));
    showToast('success', `All window shades ${state}`);
  };

  const cabinContent = (
    <div
      className={`w-full bg-canvas text-on-canvas select-none touch-manipulation ${
        ipadFrame ? 'flex h-full flex-col overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* iPadOS Status Bar (shown only inside iPad Frame preview) */}
      {ipadFrame && (
        <div className="hidden lg:flex h-7 shrink-0 items-center justify-between bg-surface/90 px-6 text-[11px] font-semibold text-on-surface border-b border-border/50">
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums">{clockText}</span>
            <span className="text-muted">·</span>
            <span className="text-muted">Cabin-CMS</span>
          </div>
          <div className="flex items-center gap-2 text-on-surface">
            <Wifi className="h-3.5 w-3.5 text-primary" />
            <span className="text-[10px] font-medium">SATCOM</span>
            <BatteryCharging className="h-4 w-4 text-system-green" />
            <span className="font-mono text-[10px] tabular-nums">94%</span>
          </div>
        </div>
      )}

      {/* Minimal Cabin CMS Header */}
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-tint text-on-primary-tint">
            <Plane className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold tracking-tight text-on-surface">
              Private Cabin
            </div>
            <div className="truncate text-[11px] text-muted">
              {flight
                ? `${PHASE_LABELS[flight.phase] ?? flight.phase} · ${Math.round(flight.altitude).toLocaleString()} ft`
                : 'Cabin Management System'}
            </div>
          </div>
        </div>

        <div className="hidden md:block">
          <SegmentedControl
            value={section}
            onChange={setSection}
            options={[
              { value: 'cabin', label: 'Cabin' },
              { value: 'map', label: 'Flight Map' },
              { value: 'media', label: 'Audio & Service' },
            ]}
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={ipadFrame ? 'primary' : 'subtle'}
            size="sm"
            className="hidden lg:inline-flex"
            onClick={() => setIpadFrame((v) => !v)}
            title="Toggle iPad Frame Preview"
          >
            <Tablet className="h-3.5 w-3.5" />
            iPad
          </Button>
          <IconButton aria-label="Toggle Theme" onClick={toggleTheme} title="Toggle Light/Dark">
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </IconButton>
          <Button variant="subtle" size="sm" onClick={onExitPassenger}>
            <Compass className="h-3.5 w-3.5" />
            Crew View
          </Button>
        </div>
      </header>

      <main
        className={`mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 ${
          ipadFrame ? 'flex-1 overflow-y-auto' : ''
        }`}
      >
        {/* Live Flight Summary Banner */}
        <Card className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5 items-center">
          <div className="col-span-2 sm:col-span-4 lg:col-span-1 flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Flight Status
            </span>
            <div className="flex items-center gap-2">
              <StatusPill tone="primary" pulse>
                {flight ? (PHASE_LABELS[flight.phase] ?? flight.phase) : 'Standby'}
              </StatusPill>
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">Altitude</div>
            <div className="font-mono text-xl font-semibold tabular-nums text-on-surface">
              {flight ? `${Math.round(flight.altitude).toLocaleString()} ft` : '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">Ground Speed</div>
            <div className="font-mono text-xl font-semibold tabular-nums text-on-surface">
              {flight ? `${Math.round(flight.ground_speed)} kt` : '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">Heading</div>
            <div className="font-mono text-xl font-semibold tabular-nums text-primary">
              {flight ? `${Math.round(flight.true_heading).toString().padStart(3, '0')}°` : '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">Mach</div>
            <div className="font-mono text-xl font-semibold tabular-nums text-on-surface">
              {flight ? flight.mach.toFixed(2) : '—'}
            </div>
          </div>
        </Card>

        {/* Mobile Section Switcher */}
        <div className="md:hidden">
          <SegmentedControl
            value={section}
            onChange={setSection}
            options={[
              { value: 'cabin', label: 'Cabin' },
              { value: 'map', label: 'Map' },
              { value: 'media', label: 'Audio' },
            ]}
          />
        </div>

        {/* Service Action Bar: Crew Call & DND */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              const next = !crewCall;
              setCrewCall(next);
              if (next) setDnd(false);
              showToast('success', next ? 'Flight attendant notified.' : 'Crew call cancelled.');
            }}
            className={`flex items-center justify-between rounded-[20px] border p-5 text-left transition cursor-pointer ${
              crewCall
                ? 'border-primary bg-primary-tint text-on-primary-tint shadow-sm'
                : 'border-border bg-surface text-on-surface hover:bg-surface-subtle'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  crewCall ? 'bg-primary text-white' : 'bg-surface-subtle text-primary'
                }`}
              >
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[15px] font-semibold">
                  {crewCall ? 'Attendant Called' : 'Call Crew'}
                </div>
                <div className="text-xs opacity-75">
                  {crewCall ? 'Tap again to cancel request' : 'Request refreshments or assistance'}
                </div>
              </div>
            </div>
            <StatusPill tone={crewCall ? 'primary' : 'neutral'} dot={crewCall}>
              {crewCall ? 'ACTIVE' : 'READY'}
            </StatusPill>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !dnd;
              setDnd(next);
              if (next) setCrewCall(false);
              showToast('success', next ? 'Do Not Disturb enabled.' : 'Do Not Disturb cleared.');
            }}
            className={`flex items-center justify-between rounded-[20px] border p-5 text-left transition cursor-pointer ${
              dnd
                ? 'border-warning-bg bg-warning-bg text-on-warning-bg shadow-sm'
                : 'border-border bg-surface text-on-surface hover:bg-surface-subtle'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  dnd ? 'bg-on-warning-bg/15 text-on-warning-bg' : 'bg-surface-subtle text-muted'
                }`}
              >
                <BellOff className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[15px] font-semibold">
                  {dnd ? 'Do Not Disturb On' : 'Do Not Disturb'}
                </div>
                <div className="text-xs opacity-75">
                  {dnd ? 'Cabin privacy mode active' : 'Pause non-essential crew visits'}
                </div>
              </div>
            </div>
            <StatusPill tone={dnd ? 'warning' : 'neutral'} dot={dnd}>
              {dnd ? 'QUIET' : 'OFF'}
            </StatusPill>
          </button>
        </div>

        {/* Section: CABIN (Moods, Lighting, Climate, Window Shades) */}
        {section === 'cabin' && (
          <div className="space-y-6">
            {/* Cabin Mood Scenes */}
            <Card className="space-y-4">
              <SectionHeader
                size="sm"
                title="Cabin Mood Scenes"
                trailing={
                  !isAuthenticated ? (
                    <StatusPill tone="neutral" dot={false}>
                      <Lock className="h-3 w-3" /> Sign in to control
                    </StatusPill>
                  ) : (
                    <StatusPill tone="success" dot>
                      Synced
                    </StatusPill>
                  )
                }
              />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {MOOD_PRESETS.map((preset) => {
                  const active = activeMood === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyMood(preset)}
                      className={`rounded-[16px] border p-4 text-left transition cursor-pointer ${
                        active
                          ? 'border-primary bg-primary-tint text-on-primary-tint'
                          : 'border-border bg-surface-subtle text-on-surface hover:border-primary/40'
                      }`}
                    >
                      <div className="text-sm font-semibold">{preset.label}</div>
                      <div className="mt-1 text-[11px] opacity-75">{preset.desc}</div>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Lighting & Climate Side by Side */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Cabin Lighting */}
              <Card className="space-y-4">
                <SectionHeader
                  size="sm"
                  title="Cabin Lighting"
                  trailing={<Lightbulb className="h-4 w-4 text-primary" />}
                />
                {lights.length === 0 ? (
                  <div className="rounded-[14px] bg-surface-subtle p-6 text-center text-sm text-muted">
                    {isAuthenticated ? 'No lighting zones found.' : 'Sign in to view & adjust cabin lights.'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {lights.map((sec) => {
                      const on = sec.options.enabled === '1';
                      const brightness = Number(sec.options.brightness ?? (on ? 75 : 0));
                      return (
                        <div
                          key={sec.uuid}
                          className="space-y-2.5 rounded-[16px] bg-surface-subtle p-4"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-sm font-semibold text-on-surface">
                                {formatZoneTitle(sec.name, 'Lighting Zone')}
                              </div>
                              <div className="text-xs text-muted">
                                {on ? `${brightness}% brightness` : 'Off'}
                              </div>
                            </div>
                            <ToggleSwitch
                              checked={on}
                              label={`Toggle ${sec.name || 'light'}`}
                              onChange={(next) => {
                                if (!ensureAuth()) return;
                                updateUciOption('lights', sec.uuid, {
                                  enabled: next ? '1' : '0',
                                  brightness: next ? String(brightness > 0 ? brightness : 75) : '0',
                                });
                              }}
                            />
                          </div>
                          <Slider
                            label="Brightness"
                            valueText={`${brightness}%`}
                            min={0}
                            max={100}
                            value={brightness}
                            onChange={(val) => {
                              if (!ensureAuth()) return;
                              updateUciOption('lights', sec.uuid, {
                                enabled: val > 0 ? '1' : '0',
                                brightness: String(val),
                              });
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Climate Zones */}
              <Card className="space-y-4">
                <SectionHeader
                  size="sm"
                  title="Climate Comfort"
                  trailing={<Thermometer className="h-4 w-4 text-primary" />}
                />
                {acZones.length === 0 ? (
                  <div className="rounded-[14px] bg-surface-subtle p-6 text-center text-sm text-muted">
                    {isAuthenticated ? 'No climate zones found.' : 'Sign in to view & adjust cabin climate.'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {acZones.map((sec) => {
                      const on = sec.options.enabled === '1';
                      const temp = Number(sec.options.target_temp ?? 21);
                      const mode = sec.options.mode ?? 'auto';
                      return (
                        <div
                          key={sec.uuid}
                          className="space-y-3 rounded-[16px] bg-surface-subtle p-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <div className="text-sm font-semibold text-on-surface">
                                {formatZoneTitle(sec.name, 'Cabin Zone')}
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-muted">
                                <Wind className="h-3 w-3" />
                                {on ? `${mode.toUpperCase()} · Fan ${sec.options.fan_speed ?? 2}` : 'Standby'}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <IconButton
                                aria-label="Decrease temperature"
                                onClick={() => {
                                  if (!ensureAuth()) return;
                                  updateUciOption('ac', sec.uuid, {
                                    enabled: '1',
                                    target_temp: String(Math.max(16, temp - 1)),
                                  });
                                }}
                              >
                                <Minus className="h-4 w-4" />
                              </IconButton>
                              <span className="w-12 text-center font-mono text-lg font-semibold tabular-nums text-on-surface">
                                {temp}°C
                              </span>
                              <IconButton
                                aria-label="Increase temperature"
                                onClick={() => {
                                  if (!ensureAuth()) return;
                                  updateUciOption('ac', sec.uuid, {
                                    enabled: '1',
                                    target_temp: String(Math.min(28, temp + 1)),
                                  });
                                }}
                              >
                                <Plus className="h-4 w-4" />
                              </IconButton>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <SegmentedControl
                              value={mode}
                              onChange={(m) => {
                                if (!ensureAuth()) return;
                                updateUciOption('ac', sec.uuid, { mode: m, enabled: '1' });
                              }}
                              options={[
                                { value: 'cool', label: 'Cool' },
                                { value: 'auto', label: 'Auto' },
                                { value: 'heat', label: 'Heat' },
                              ]}
                            />
                            <ToggleSwitch
                              checked={on}
                              label={`Toggle ${sec.name || 'climate'}`}
                              onChange={(next) => {
                                if (!ensureAuth()) return;
                                updateUciOption('ac', sec.uuid, { enabled: next ? '1' : '0' });
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>

            {/* Window Shades (UI Preview) */}
            <Card className="space-y-4">
              <SectionHeader
                size="sm"
                title="Electronic Window Shades"
                trailing={
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill tone="neutral" dot={false}>
                      UI Preview · Local State
                    </StatusPill>
                    <Button variant="subtle" size="sm" onClick={() => setAllShades('open')}>
                      All Open
                    </Button>
                    <Button variant="subtle" size="sm" onClick={() => setAllShades('closed')}>
                      All Closed
                    </Button>
                  </div>
                }
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SHADE_ZONES.map((z) => {
                  const state = shades[z.id] ?? 'open';
                  return (
                    <div
                      key={z.id}
                      className="flex items-center justify-between gap-3 rounded-[16px] bg-surface-subtle p-3.5"
                    >
                      <span className="text-sm font-medium text-on-surface">{z.label}</span>
                      <SegmentedControl
                        value={state}
                        onChange={(v) => setShades((prev) => ({ ...prev, [z.id]: v as ShadeState }))}
                        options={[
                          { value: 'open', label: 'Open' },
                          { value: 'half', label: '50%' },
                          { value: 'closed', label: 'Shut' },
                        ]}
                      />
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* Section: FLIGHT MAP */}
        {section === 'map' && (
          <div className="space-y-5">
            {flight ? (
              <FlightTrackingMap flight={flight} track={track} onClearTrack={resetTrack} />
            ) : (
              <Card className="p-10 text-center text-sm text-muted">
                Waiting for live flight position...
              </Card>
            )}
          </div>
        )}

        {/* Section: MEDIA & AUDIO */}
        {section === 'media' && (
          <Card className="space-y-5">
            <SectionHeader
              size="sm"
              title="Cabin Audio Entertainment"
              trailing={
                <StatusPill tone="neutral" dot={false}>
                  UI Preview · Local State
                </StatusPill>
              }
            />
            <div className="flex flex-col items-center gap-4 rounded-[20px] bg-surface-subtle p-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-tint text-on-primary-tint">
                <Headphones className="h-8 w-8" />
              </div>
              <div>
                <div className="text-lg font-semibold text-on-surface">
                  {currentTrack?.options.title || 'Cabin Ambient'}
                </div>
                <div className="text-sm text-muted">
                  {currentTrack?.options.artist || 'Aero Ensemble'} ·{' '}
                  {currentTrack?.options.album || 'Flight Collection'}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <IconButton
                  aria-label="Previous track"
                  onClick={() =>
                    setTrackIndex((i) => (i - 1 + musicTracks.length) % musicTracks.length)
                  }
                >
                  <SkipBack className="h-4 w-4" />
                </IconButton>
                <Button variant="primary" size="md" onClick={() => setIsPlaying((p) => !p)}>
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPlaying ? 'Pause' : 'Play'}
                </Button>
                <IconButton
                  aria-label="Next track"
                  onClick={() => setTrackIndex((i) => (i + 1) % musicTracks.length)}
                >
                  <SkipForward className="h-4 w-4" />
                </IconButton>
              </div>
              <div className="flex w-full max-w-sm items-center gap-3 pt-2">
                <Volume2 className="h-4 w-4 shrink-0 text-muted" />
                <div className="flex-1">
                  <Slider
                    label="Volume"
                    valueText={`${volume}%`}
                    min={0}
                    max={100}
                    value={volume}
                    onChange={setVolume}
                  />
                </div>
              </div>
            </div>
          </Card>
        )}
      </main>

      {/* iPadOS Home Indicator */}
      {ipadFrame && (
        <div className="hidden lg:flex h-5 shrink-0 items-center justify-center bg-canvas">
          <div className="h-1 w-36 rounded-full bg-on-surface/25" />
        </div>
      )}
    </div>
  );

  if (!ipadFrame) {
    return cabinContent;
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-canvas lg:bg-[#e5e9f0] lg:dark:bg-[#0f1115] lg:p-6">
      {/* Authentic iPad Landscape Bezel (only visible on lg+ screens) */}
      <div className="relative w-full lg:max-w-[1120px] lg:h-[min(86vh,760px)] lg:rounded-[40px] lg:bg-[#1a1c20] lg:p-4 lg:shadow-[0_28px_70px_-15px_rgba(0,0,0,0.45)] lg:ring-1 lg:ring-white/15">
        {/* Landscape Front Camera dot */}
        <span
          aria-hidden="true"
          className="hidden lg:block absolute left-1.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#2c3038] ring-1 ring-white/10"
        />
        <div className="h-full w-full overflow-hidden lg:rounded-[26px] lg:ring-1 lg:ring-black/30">
          {cabinContent}
        </div>
      </div>
    </div>
  );
}
