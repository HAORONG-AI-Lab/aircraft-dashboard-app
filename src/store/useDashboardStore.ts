import { create } from 'zustand';
import { z } from 'zod';
import {
  FlightPhase,
  LogFileEntry,
  LogFilesResponseSchema,
  LoginResponseSchema,
  MqttLogEntry,
  SystemStats,
  UciPackage,
  UciPackageSchema,
  UciSectionSchema,
  UserInfo,
  WsEventSchema,
} from '../schemas';
import {
  DEMO_MQTT_LOGS,
  DEMO_SYSTEM_STATS,
  DEMO_UCI,
  buildDemoA429Frame,
} from '../data/demoData';
import { useTelemetryStore } from './useTelemetryStore';

export type NavTab =
  | 'landing'
  | 'a429'
  | 'passenger'
  | 'cabin'
  | 'music'
  | 'bluetooth'
  | 'network'
  | 'logs'
  | 'settings'
  | 'design-system';

export type ThemeMode = 'light' | 'dark';

export interface ToastMessage {
  id: number;
  tone: 'error' | 'success';
  message: string;
}

export interface TerminalLine {
  id: number;
  ts: string;
  level: 'info' | 'warn' | 'error' | 'cmd';
  source: string;
  text: string;
}

const VALID_TABS = new Set<NavTab>([
  'landing',
  'a429',
  'passenger',
  'cabin',
  'music',
  'bluetooth',
  'network',
  'logs',
  'settings',
  'design-system',
]);

export function tabFromHash(): NavTab {
  if (typeof window === 'undefined') return 'landing';
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (!raw || raw === 'overview' || raw === 'landing') return 'landing';
  if (VALID_TABS.has(raw as NavTab)) return raw as NavTab;
  return 'landing';
}

export function hashForTab(tab: NavTab): string {
  return tab === 'landing' ? '#/overview' : `#/${tab}`;
}

interface DashboardState {
  serverUrl: string;
  activeTab: NavTab;
  sidebarOpen: boolean;
  theme: ThemeMode;
  demoMode: boolean;
  refreshHz: 1 | 5 | 10;
  wsConnected: boolean;
  token: string | null;
  user: UserInfo | null;
  uci: Record<string, UciPackage>;
  pendingUciCount: number;
  stats: SystemStats | null;
  mqttLogs: MqttLogEntry[];
  logFiles: LogFileEntry[];
  logsLoading: boolean;
  terminalLines: TerminalLine[];
  toast: ToastMessage | null;

  setServerUrl: (url: string) => void;
  setActiveTab: (tab: NavTab) => void;
  toggleSidebar: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setRefreshHz: (hz: 1 | 5 | 10) => void;
  setDemoMode: (enabled: boolean) => void;
  showToast: (tone: 'error' | 'success', message: string) => void;
  clearToast: () => void;
  appendTerminalLine: (level: TerminalLine['level'], source: string, text: string) => void;
  clearTerminal: () => void;
  fetchLogFiles: () => Promise<void>;
  requestLogBundle: (target?: string) => Promise<void>;
  downloadLogFile: (filename: string) => Promise<void>;
  runRemoteCommand: (command: string, args: string[], target?: string) => Promise<void>;
  restoreSession: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  fetchAllUci: () => Promise<void>;
  updateUciOption: (pkg: string, sectionId: string, options: Record<string, string>) => Promise<boolean>;
  sendA429Command: (
    cmd: { action: 'pause' | 'resume' | 'reset' } | { action: 'set_phase'; phase: FlightPhase },
  ) => Promise<void>;
  publishMqtt: (topic: string, payload: string, retain?: boolean) => Promise<void>;
  connectWs: () => () => void;
}

const IS_DEMO_ONLY = import.meta.env.VITE_DEMO_ONLY === '1';
const ENV_API_TARGET = (import.meta.env.VITE_API_TARGET as string | undefined)?.replace(/\/+$/, '');

const defaultServerUrl = () => {
  if (typeof window === 'undefined') return ENV_API_TARGET || 'https://192.168.1.1:3000';
  const saved = localStorage.getItem('aircraft_server_url');
  if (saved && !ENV_API_TARGET) return saved;
  if (window.location.protocol.startsWith('http')) return '';
  return ENV_API_TARGET || 'https://192.168.1.1:3000';
};

const initialTheme = (): ThemeMode => {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem('aircraft_theme');
  return saved === 'dark' ? 'dark' : 'light';
};

const initialRefreshHz = (): 1 | 5 | 10 => {
  if (typeof window === 'undefined') return 10;
  const raw = Number(localStorage.getItem('aircraft_refresh_hz'));
  return raw === 1 || raw === 5 || raw === 10 ? raw : 10;
};

const applyThemeClass = (theme: ThemeMode) => {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
};

const authHeaders = (token: string | null): Record<string, string> => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

let demoPhase: FlightPhase = 'cruise';
let demoPaused = false;
let demoTick = 0;
let toastSeq = 1;
let terminalSeq = 1;
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let wsReconnectHook: (() => void) | null = null;

const DEMO_LOG_FILES: LogFileEntry[] = [
  { filename: 'system-logs-demo-cruise.log.gz.enc', size_bytes: 912, encrypted: true },
  { filename: 'system-logs-demo-boot.log.gz.enc', size_bytes: 1248, encrypted: true },
];

const formatIsoTime = () => new Date().toISOString().slice(11, 23);

const triggerBrowserDownload = (blob: Blob, filename: string) => {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const buildDemoEncryptedBlob = (): Blob => {
  const bytes = new Uint8Array(69);
  bytes[0] = 0x41;
  bytes[1] = 0x4c;
  bytes[2] = 0x47;
  bytes[3] = 0x45;
  bytes[4] = 0x01;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes.subarray(5));
  } else {
    for (let i = 5; i < bytes.length; i += 1) {
      bytes[i] = (i * 37 + 19) & 0xff;
    }
  }
  return new Blob([bytes], { type: 'application/octet-stream' });
};

const simulatedCommandOutput = (command: string, args: string[]): { level: TerminalLine['level']; text: string } => {
  switch (command) {
    case 'uptime':
      return { level: 'info', text: '10:18:04 up 2 days, 4:12, 1 user, load average: 0.14, 0.18, 0.15' };
    case 'uname':
      return { level: 'info', text: 'Linux openwrt-pi4 6.6.73 #0 SMP aarch64 GNU/Linux' };
    case 'df':
      return { level: 'info', text: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/root       2.0G  412M  1.6G  21% /' };
    case 'date':
      return { level: 'info', text: new Date().toUTCString() };
    case 'whoami':
      return { level: 'info', text: 'root' };
    case 'hostname':
      return { level: 'info', text: 'openwrt-pi4' };
    case 'echo':
      return { level: 'info', text: args.join(' ') };
    default:
      return { level: 'error', text: `command '${command}' is not allowlisted` };
  }
};

interface PendingUciMutation {
  pkg: string;
  prevPkg: UciPackage | undefined;
  timer: ReturnType<typeof setTimeout>;
}

const pendingUciMutations = new Map<string, PendingUciMutation>();

const clearAllPendingUci = () => {
  for (const entry of pendingUciMutations.values()) {
    clearTimeout(entry.timer);
  }
  pendingUciMutations.clear();
};

export const useDashboardStore = create<DashboardState>((set, get) => {
  const startTheme = initialTheme();
  applyThemeClass(startTheme);

  const savedToken = typeof window !== 'undefined' ? localStorage.getItem('aircraft_token') : null;

  return {
    serverUrl: defaultServerUrl(),
    activeTab: tabFromHash(),
    sidebarOpen: true,
    theme: startTheme,
    demoMode: IS_DEMO_ONLY,
    refreshHz: initialRefreshHz(),
    wsConnected: false,
    token: savedToken,
    user: null,
    uci: IS_DEMO_ONLY ? structuredClone(DEMO_UCI) : {},
    pendingUciCount: 0,
    stats: IS_DEMO_ONLY ? DEMO_SYSTEM_STATS : null,
    mqttLogs: IS_DEMO_ONLY ? DEMO_MQTT_LOGS : [],
    logFiles: IS_DEMO_ONLY ? [...DEMO_LOG_FILES] : [],
    logsLoading: false,
    terminalLines: IS_DEMO_ONLY
      ? [
          {
            id: terminalSeq++,
            ts: formatIsoTime(),
            level: 'info',
            source: 'log-collector',
            text: 'online (target=local, gzip + AES-256-GCM)',
          },
          {
            id: terminalSeq++,
            ts: formatIsoTime(),
            level: 'info',
            source: 'cmd-runner',
            text: 'online (target=local, allowlist=date,df,echo,hostname,uname,uptime,whoami)',
          },
        ]
      : [],
    toast: null,

    appendTerminalLine: (level, source, text) => {
      const entry: TerminalLine = {
        id: terminalSeq++,
        ts: formatIsoTime(),
        level,
        source,
        text,
      };
      set((s) => ({ terminalLines: [...s.terminalLines, entry].slice(-300) }));
    },

    clearTerminal: () => set({ terminalLines: [] }),

    fetchLogFiles: async () => {
      const { demoMode, token, serverUrl, wsConnected, logFiles } = get();
      if (IS_DEMO_ONLY || (demoMode && !wsConnected) || !token || token === 'demo-token') {
        if (logFiles.length === 0) {
          set({ logFiles: [...DEMO_LOG_FILES] });
        }
        return;
      }

      set({ logsLoading: true });
      try {
        const res = await fetch(`${serverUrl}/api/logs`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          get().appendTerminalLine('error', 'logs-api', `GET /api/logs failed (${res.status})`);
          get().showToast('error', `Failed to list logs (${res.status})`);
          return;
        }
        const parsed = LogFilesResponseSchema.safeParse(await res.json());
        if (!parsed.success) {
          get().appendTerminalLine('error', 'logs-api', 'Invalid /api/logs response schema');
          return;
        }
        set({ logFiles: parsed.data.files });
        get().appendTerminalLine('info', 'logs-api', `GET /api/logs -> ${parsed.data.files.length} bundle(s)`);
      } catch {
        get().appendTerminalLine('error', 'logs-api', 'Network error fetching /api/logs');
        get().showToast('error', 'Failed to reach server for system logs.');
      } finally {
        set({ logsLoading: false });
      }
    },

    requestLogBundle: async (target = 'local') => {
      const reqId = `ui-${Date.now()}`;
      const topic = `aircraft/logs/request/${target}`;
      const payload = JSON.stringify({ req_id: reqId, lines: 200 });
      if (IS_DEMO_ONLY || (get().demoMode && !get().wsConnected) || !get().token || get().token === 'demo-token') {
        const filename = `system-logs-${reqId}.log.gz.enc`;
        const entry: LogFileEntry = { filename, size_bytes: 912, encrypted: true };
        set((s) => ({ logFiles: [entry, ...s.logFiles] }));
        get().appendTerminalLine('info', topic, payload);
        get().appendTerminalLine(
          'info',
          `aircraft/logs/ready/${reqId}`,
          JSON.stringify({ req_id: reqId, target, ok: true, filename, size_bytes: 912, compressed: true, encrypted: true }),
        );
        get().showToast('success', `Generated encrypted bundle ${filename}`);
        return;
      }

      get().appendTerminalLine('info', topic, payload);
      await get().publishMqtt(topic, payload, false);
      await get().fetchLogFiles();
    },

    downloadLogFile: async (filename) => {
      const { demoMode, wsConnected, token, serverUrl } = get();
      if (IS_DEMO_ONLY || (demoMode && !wsConnected) || !token || token === 'demo-token') {
        const blob = buildDemoEncryptedBlob();
        triggerBrowserDownload(blob, filename);
        get().appendTerminalLine(
          'info',
          'download',
          `Downloaded ${filename} (${blob.size} bytes, magic=ALGE, AES-256-GCM)`,
        );
        get().showToast('success', `Downloaded encrypted bundle ${filename}`);
        return;
      }

      try {
        const res = await fetch(`${serverUrl}/api/logs/${encodeURIComponent(filename)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          get().appendTerminalLine('error', 'download', `GET /api/logs/${filename} failed (${res.status})`);
          get().showToast('error', `Log download failed (${res.status})`);
          return;
        }
        const blob = await res.blob();
        triggerBrowserDownload(blob, filename);
        get().appendTerminalLine(
          'info',
          'download',
          `Downloaded ${filename} (${blob.size} bytes${filename.endsWith('.log.gz.enc') ? ', encrypted' : ''})`,
        );
        get().showToast('success', `Downloaded ${filename}`);
      } catch {
        get().appendTerminalLine('error', 'download', `Network error downloading ${filename}`);
        get().showToast('error', 'Network error downloading log bundle.');
      }
    },

    runRemoteCommand: async (command, args, target = 'local') => {
      const cleanCmd = command.trim();
      if (!cleanCmd) return;
      const rendered = [cleanCmd, ...args].join(' ');
      get().appendTerminalLine('cmd', `cmd:${target}`, `$ ${rendered}`);
      if (IS_DEMO_ONLY || (get().demoMode && !get().wsConnected) || !get().token || get().token === 'demo-token') {
        const sim = simulatedCommandOutput(cleanCmd, args);
        get().appendTerminalLine(sim.level, `cmd-runner:${target}`, sim.text);
        return;
      }
      const reqId = `cmd-${Date.now()}`;
      await get().publishMqtt(
        `aircraft/cmd/exec/${target}`,
        JSON.stringify({ req_id: reqId, command: cleanCmd, args }),
        false,
      );
    },

    showToast: (tone, message) => {
      if (toastTimer) clearTimeout(toastTimer);
      const id = toastSeq++;
      set({ toast: { id, tone, message } });
      toastTimer = setTimeout(() => {
        if (get().toast?.id === id) set({ toast: null });
      }, 3600);
    },

    clearToast: () => set({ toast: null }),

    setServerUrl: (url) => {
      const clean = url.replace(/\/+$/, '');
      localStorage.setItem('aircraft_server_url', clean);
      set({ serverUrl: clean });
    },

    setActiveTab: (tab) => {
      if (typeof window !== 'undefined') {
        const nextHash = hashForTab(tab);
        if (window.location.hash !== nextHash) {
          window.location.hash = nextHash;
        }
      }
      set({ activeTab: tab });
      if (tab === 'logs') {
        void get().fetchLogFiles();
      }
    },

    toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

    setTheme: (theme) => {
      localStorage.setItem('aircraft_theme', theme);
      applyThemeClass(theme);
      set({ theme });
    },

    toggleTheme: () => {
      const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
      get().setTheme(next);
    },

    setRefreshHz: (refreshHz) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('aircraft_refresh_hz', String(refreshHz));
      }
      set({ refreshHz });
    },

    setDemoMode: (enabled) => {
      set({ demoMode: enabled });
      if (enabled) {
        set({
          uci: structuredClone(DEMO_UCI),
          stats: DEMO_SYSTEM_STATS,
          mqttLogs: DEMO_MQTT_LOGS,
        });
        useTelemetryStore.getState().setFrame(buildDemoA429Frame(demoPhase, demoTick, demoPaused));
      } else {
        set({ uci: {}, mqttLogs: [] });
        useTelemetryStore.getState().resetTrack();
        get().fetchAllUci();
      }
    },

    restoreSession: async () => {
      const token = get().token;
      if (!token || IS_DEMO_ONLY) return;
      const base = get().serverUrl;
      try {
        const res = await fetch(`${base}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          localStorage.removeItem('aircraft_token');
          set({ token: null, user: null });
          return;
        }
        const data = await res.json();
        set({
          user: {
            id: data.id,
            username: data.username,
            role: data.role,
            created_at: new Date().toISOString(),
          },
        });
        wsReconnectHook?.();
      } catch {
        localStorage.removeItem('aircraft_token');
        set({ token: null, user: null });
      }
    },

    login: async (username, password) => {
      const base = get().serverUrl;
      if (get().demoMode && !get().wsConnected) {
        set({
          token: 'demo-token',
          user: {
            id: 1,
            username: username || 'captain',
            role: 'engineer',
            created_at: new Date().toISOString(),
          },
        });
        get().showToast('success', `Signed in as ${username || 'captain'} (Demo)`);
        return;
      }
      const res = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) throw new Error('Invalid username or password');
      const parsed = LoginResponseSchema.parse(await res.json());
      localStorage.setItem('aircraft_token', parsed.token);
      set({ token: parsed.token, user: parsed.user });
      get().fetchAllUci();
      wsReconnectHook?.();
      get().showToast('success', `Signed in as ${parsed.user.username}`);
    },

    logout: () => {
      localStorage.removeItem('aircraft_token');
      set({
        token: null,
        user: null,
        mqttLogs: get().demoMode ? DEMO_MQTT_LOGS : [],
      });
      get().setActiveTab('landing');
      wsReconnectHook?.();
    },

    fetchAllUci: async () => {
      if (IS_DEMO_ONLY) return;
      const base = get().serverUrl;
      const token = get().token;
      try {
        const res = await fetch(`${base}/api/uci`, {
          headers: token && token !== 'demo-token' ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) return;
        const data = z.record(z.string(), UciPackageSchema).parse(await res.json());
        set({ uci: data });
      } catch {
        return;
      }
    },

    updateUciOption: async (pkg, sectionId, options) => {
      const prevPkg = get().uci[pkg];
      const matched = prevPkg?.sections.find(
        (sec) => sec.uuid === sectionId || sec.name === sectionId,
      );
      const wireSectionId = matched?.name || sectionId;

      set((s) => {
        const target = s.uci[pkg];
        if (!target) return s;
        const sections = target.sections.map((sec) =>
          sec.uuid === sectionId || sec.name === sectionId
            ? { ...sec, options: { ...sec.options, ...options } }
            : sec,
        );
        return { uci: { ...s.uci, [pkg]: { ...target, sections } } };
      });

      if (IS_DEMO_ONLY || (get().demoMode && !get().wsConnected)) return true;

      const base = get().serverUrl;
      const token = get().token;
      try {
        const res = await fetch(
          `${base}/api/uci/${encodeURIComponent(pkg)}/${encodeURIComponent(wireSectionId)}`,
          {
            method: 'PATCH',
            headers: authHeaders(token),
            body: JSON.stringify({ options }),
          },
        );
        if (!res.ok) {

          if (prevPkg) {
            set((s) => ({ uci: { ...s.uci, [pkg]: prevPkg } }));
          }
          if (res.status === 401) {
            localStorage.removeItem('aircraft_token');
            set({ token: null, user: null });
            get().setActiveTab('landing');
            get().showToast('error', 'Session expired — please sign in again.');
          } else {
            const msg = await res.text().catch(() => '');
            get().showToast('error', msg || `Failed to save ${pkg} (${res.status})`);
          }
          return false;
        }

        const body = await res.json().catch(() => null);
        if (res.status === 202 && body && typeof body.req_id === 'string') {
          const reqId = body.req_id;
          const timer = setTimeout(() => {
            const pending = pendingUciMutations.get(reqId);
            if (!pending) return;
            pendingUciMutations.delete(reqId);
            set((s) => ({
              pendingUciCount: pendingUciMutations.size,
              ...(pending.prevPkg ? { uci: { ...s.uci, [pending.pkg]: pending.prevPkg } } : {}),
            }));
            get().showToast('error', `Timed out waiting for ${pending.pkg} ACK. Changes reverted.`);
          }, 5000);
          pendingUciMutations.set(reqId, { pkg, prevPkg, timer });
          set({ pendingUciCount: pendingUciMutations.size });
          return true;
        }

        const parsedSec = UciSectionSchema.safeParse(body);
        if (parsedSec.success) {
          const updated = parsedSec.data;
          set((s) => {
            const target = s.uci[pkg];
            if (!target) return s;
            const sections = target.sections.map((sec) =>
              sec.uuid === updated.uuid ? updated : sec,
            );
            return { uci: { ...s.uci, [pkg]: { ...target, sections } } };
          });
        }
        return true;
      } catch {
        if (prevPkg) {
          set((s) => ({ uci: { ...s.uci, [pkg]: prevPkg } }));
        }
        get().showToast('error', `Network error updating ${pkg}. Changes reverted.`);
        return false;
      }
    },

    sendA429Command: async (cmd) => {
      if (IS_DEMO_ONLY || (get().demoMode && !get().wsConnected)) {
        if (cmd.action === 'pause') demoPaused = true;
        else if (cmd.action === 'resume') demoPaused = false;
        else if (cmd.action === 'reset') {
          demoPhase = 'cruise';
          demoPaused = false;
          demoTick = 0;
          useTelemetryStore.getState().resetTrack();
        } else if (cmd.action === 'set_phase') {
          demoPhase = cmd.phase;
        }
        useTelemetryStore.getState().setFrame(buildDemoA429Frame(demoPhase, demoTick, demoPaused));
        return;
      }

      const base = get().serverUrl;
      try {
        const res = await fetch(`${base}/api/a429/control`, {
          method: 'POST',
          headers: authHeaders(get().token),
          body: JSON.stringify(cmd),
        });
        if (!res.ok) {
          if (res.status === 401) {
            get().showToast('error', 'Sign in required to control A429 simulator.');
          } else {
            get().showToast('error', `A429 command failed (${res.status})`);
          }
        }
      } catch {
        get().showToast('error', 'Failed to reach dashboard-server for A429 command.');
      }
    },

    publishMqtt: async (topic, payload, retain = false) => {
      if (IS_DEMO_ONLY || (get().demoMode && !get().wsConnected)) {
        const entry: MqttLogEntry = { topic, payload, timestamp_ms: Date.now() };
        set((s) => ({ mqttLogs: [entry, ...s.mqttLogs].slice(0, 80) }));
        get().showToast('success', `Simulated publish to ${topic}`);
        return;
      }

      const base = get().serverUrl;
      try {
        const res = await fetch(`${base}/api/mqtt/publish`, {
          method: 'POST',
          headers: authHeaders(get().token),
          body: JSON.stringify({ topic, payload, retain }),
        });
        if (!res.ok) {
          if (res.status === 401) {
            get().showToast('error', 'Sign in required to publish MQTT messages.');
          } else {
            get().showToast('error', `MQTT publish failed (${res.status})`);
          }
          return;
        }
        get().showToast('success', `Published to ${topic}`);
      } catch {
        get().showToast('error', 'Network error publishing MQTT message.');
      }
    },

    connectWs: () => {
      let closed = false;
      let activeWs: WebSocket | null = null;
      let retryTimer: ReturnType<typeof setTimeout> | null = null;
      let lastUiFrameMs = 0;

      const shouldPushFrame = (nowMs: number) => {
        const minGap = Math.max(0, Math.floor(1000 / get().refreshHz) - 10);
        if (nowMs - lastUiFrameMs < minGap) return false;
        lastUiFrameMs = nowMs;
        return true;
      };

      const closeActiveSocket = () => {
        if (retryTimer) {
          clearTimeout(retryTimer);
          retryTimer = null;
        }
        if (activeWs) {
          activeWs.onopen = null;
          activeWs.onclose = null;
          activeWs.onerror = null;
          activeWs.onmessage = null;
          activeWs.close();
          activeWs = null;
        }
      };

      const demoTimer = setInterval(() => {
        if (closed) return;
        const state = get();
        if (state.wsConnected || !state.demoMode) return;
        if (!demoPaused) demoTick += 0.1;
        if (shouldPushFrame(performance.now())) {
          useTelemetryStore.getState().pushFrame(buildDemoA429Frame(demoPhase, demoTick, demoPaused));
        }
      }, 100);

      if (IS_DEMO_ONLY) {
        return () => {
          closed = true;
          clearInterval(demoTimer);
        };
      }

      get().restoreSession();

      const open = () => {
        if (closed) return;
        closeActiveSocket();

        const base = get().serverUrl;
        const token = get().token;
        const q = token && token !== 'demo-token' ? `?token=${encodeURIComponent(token)}` : '';
        const wsUrl = base
          ? `${base.replace(/^http/, 'ws')}/ws${q}`
          : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws${q}`;

        let socket: WebSocket;
        try {
          socket = new WebSocket(wsUrl);
        } catch {
          retryTimer = setTimeout(open, 4000);
          return;
        }
        activeWs = socket;

        socket.onopen = () => {
          if (closed || activeWs !== socket) return;
          set({ wsConnected: true });
          get().fetchAllUci();
        };
        socket.onclose = () => {
          if (closed || activeWs !== socket) return;
          activeWs = null;
          set({ wsConnected: false });
          retryTimer = setTimeout(open, 4000);
        };
        socket.onerror = () => {
          if (closed || activeWs !== socket) return;
          socket.close();
        };
        socket.onmessage = (ev) => {
          if (closed || activeWs !== socket) return;
          try {
            const parsed = WsEventSchema.safeParse(JSON.parse(ev.data));
            if (!parsed.success) return;
            const evt = parsed.data;
            if (evt.type === 'a429_frame') {
              if (shouldPushFrame(performance.now())) {
                useTelemetryStore.getState().pushFrame(evt.data);
              }
            } else if (evt.type === 'uci_updated') {
              set((s) => {
                const cur = s.uci[evt.data.name];
                if (cur && evt.data.version > 0 && evt.data.version < cur.version) {
                  return s;
                }
                return { uci: { ...s.uci, [evt.data.name]: evt.data } };
              });
            } else if (evt.type === 'uci_ack') {
              const pending = pendingUciMutations.get(evt.data.req_id);
              if (pending) {
                clearTimeout(pending.timer);
                pendingUciMutations.delete(evt.data.req_id);
                if (!evt.data.ok) {
                  set((s) => ({
                    pendingUciCount: pendingUciMutations.size,
                    ...(pending.prevPkg ? { uci: { ...s.uci, [pending.pkg]: pending.prevPkg } } : {}),
                  }));
                  get().showToast(
                    'error',
                    evt.data.error || `Failed to commit ${evt.data.pkg} to UCI.`,
                  );
                } else {
                  set({ pendingUciCount: pendingUciMutations.size });
                }
              }
            } else if (evt.type === 'system_stats') {
              set({ stats: evt.data });
            } else if (evt.type === 'mqtt_message') {
              set((s) => ({ mqttLogs: [evt.data, ...s.mqttLogs].slice(0, 80) }));
              const topic = evt.data.topic;
              if (
                topic.startsWith('aircraft/cmd/output/') ||
                topic.startsWith('aircraft/cmd/result/') ||
                topic.startsWith('aircraft/logs/ready/') ||
                topic.startsWith('aircraft/system/health/')
              ) {
                const level: TerminalLine['level'] = topic.startsWith('aircraft/cmd/result/') &&
                  evt.data.payload.includes('"ok":false')
                  ? 'error'
                  : 'info';
                get().appendTerminalLine(level, topic, evt.data.payload);
                if (topic.startsWith('aircraft/logs/ready/')) {
                  void get().fetchLogFiles();
                }
              }
            }
          } catch {
            return;
          }
        };
      };

      wsReconnectHook = () => open();

      open();
      return () => {
        closed = true;
        wsReconnectHook = null;
        clearInterval(demoTimer);
        clearAllPendingUci();
        closeActiveSocket();
      };
    },
  };
});
