import { useMemo, useState } from 'react';
import {
  Activity,
  Download,
  FileArchive,
  Lock,
  RefreshCw,
  Terminal,
  Trash2,
  Wifi,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import {
  Button,
  Card,
  ListGroup,
  ListRow,
  SectionHeader,
  SegmentedControl,
  StatTile,
  StatusPill,
  TextField,
} from '../components/ui';
import { useDashboardStore } from '../store/useDashboardStore';

type TerminalFilter = 'all' | 'logs' | 'mqtt' | 'cmd';

interface MergedTerminalEntry {
  key: string;
  ts: string;
  kind: 'logs' | 'mqtt' | 'cmd';
  level: 'info' | 'warn' | 'error' | 'cmd';
  source: string;
  text: string;
  sortKey: number;
}

const QUICK_COMMANDS: { label: string; command: string; args: string[] }[] = [
  { label: 'uptime', command: 'uptime', args: [] },
  { label: 'uname -a', command: 'uname', args: ['-a'] },
  { label: 'df -h', command: 'df', args: ['-h'] },
  { label: 'date', command: 'date', args: [] },
  { label: 'whoami', command: 'whoami', args: [] },
  { label: 'hostname', command: 'hostname', args: [] },
];

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const LEVEL_STYLES: Record<MergedTerminalEntry['level'], string> = {
  cmd: 'text-sky-300',
  error: 'text-rose-400',
  warn: 'text-amber-300',
  info: 'text-emerald-300',
};

export function LogsPage() {
  const {
    logFiles,
    logsLoading,
    terminalLines,
    mqttLogs,
    wsConnected,
    demoMode,
    fetchLogFiles,
    requestLogBundle,
    downloadLogFile,
    runRemoteCommand,
    clearTerminal,
  } = useDashboardStore(
    useShallow((s) => ({
      logFiles: s.logFiles,
      logsLoading: s.logsLoading,
      terminalLines: s.terminalLines,
      mqttLogs: s.mqttLogs,
      wsConnected: s.wsConnected,
      demoMode: s.demoMode,
      fetchLogFiles: s.fetchLogFiles,
      requestLogBundle: s.requestLogBundle,
      downloadLogFile: s.downloadLogFile,
      runRemoteCommand: s.runRemoteCommand,
      clearTerminal: s.clearTerminal,
    })),
  );

  const [filter, setFilter] = useState<TerminalFilter>('all');
  const [search, setSearch] = useState('');
  const [cmdInput, setCmdInput] = useState('');

  const mergedEntries = useMemo<MergedTerminalEntry[]>(() => {
    const entries: MergedTerminalEntry[] = [];
    for (const line of terminalLines) {
      const kind: MergedTerminalEntry['kind'] =
        line.level === 'cmd' || line.source.startsWith('cmd') || line.source.startsWith('aircraft/cmd/')
          ? 'cmd'
          : 'logs';
      entries.push({
        key: `term-${line.id}`,
        ts: line.ts,
        kind,
        level: line.level,
        source: line.source,
        text: line.text,
        sortKey: line.id,
      });
    }
    for (const log of mqttLogs) {
      entries.push({
        key: `mqtt-${log.topic}-${log.timestamp_ms}`,
        ts: new Date(log.timestamp_ms).toISOString().slice(11, 23),
        kind: 'mqtt',
        level: 'info',
        source: log.topic,
        text: log.payload,
        sortKey: 1_000_000 + log.timestamp_ms,
      });
    }

    const needle = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter !== 'all' && entry.kind !== filter) return false;
      if (!needle) return true;
      return (
        entry.source.toLowerCase().includes(needle) ||
        entry.text.toLowerCase().includes(needle)
      );
    });
  }, [terminalLines, mqttLogs, filter, search]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = cmdInput.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return;
    const [command, ...args] = parts;
    void runRemoteCommand(command, args);
    setCmdInput('');
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile
          delayIndex={0}
          label="Encrypted Bundles"
          value={String(logFiles.length)}
          subtext="gzip + AES-256-GCM (.log.gz.enc)"
          icon={<FileArchive className="h-4 w-4 text-primary" />}
        />
        <StatTile
          delayIndex={1}
          label="Terminal Events"
          value={String(terminalLines.length + mqttLogs.length)}
          subtext={`${terminalLines.length} log/cmd · ${mqttLogs.length} mqtt`}
          icon={<Activity className="h-4 w-4 text-system-green" />}
        />
        <StatTile
          delayIndex={2}
          label="Link Status"
          value={wsConnected ? 'Live WS' : demoMode ? 'Demo Sim' : 'Offline'}
          subtext={wsConnected ? 'Streaming MQTT logs' : 'Local simulated mode'}
          badge={
            <StatusPill
              tone={wsConnected ? 'success' : demoMode ? 'warning' : 'error'}
              pulse={wsConnected}
            >
              {wsConnected ? 'Connected' : demoMode ? 'Demo' : 'Offline'}
            </StatusPill>
          }
          icon={<Wifi className="h-4 w-4 text-muted" />}
        />
      </div>

      <Card delayIndex={3}>
        <SectionHeader
          title="Encrypted System Logs"
          subtitle="Request compressed AES-256-GCM bundles from log-collector and download via Drogon API"
          trailing={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={logsLoading}
                onClick={() => void fetchLogFiles()}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => void requestLogBundle()}
              >
                <FileArchive className="h-3.5 w-3.5" />
                Generate Encrypted Log
              </Button>
            </div>
          }
        />

        <div className="mt-4">
          {logFiles.length === 0 ? (
            <div className="rounded-[18px] bg-surface-subtle px-4 py-6 text-center text-xs text-muted">
              No log bundles available yet. Click Generate Encrypted Log to trigger log-collector.
            </div>
          ) : (
            <ListGroup>
              {logFiles.map((file) => (
                <ListRow
                  key={file.filename}
                  leading={
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-primary-tint text-on-primary-tint">
                      <Lock className="h-4 w-4" />
                    </div>
                  }
                  title={<span className="font-mono text-xs">{file.filename}</span>}
                  subtitle={<span className="font-mono">{formatBytes(file.size_bytes)}</span>}
                  trailing={
                    <div className="flex items-center gap-2">
                      <StatusPill tone={file.encrypted ? 'success' : 'warning'} dot={false}>
                        {file.encrypted ? 'AES-256-GCM' : 'Plaintext'}
                      </StatusPill>
                      <Button
                        variant="tonal"
                        size="sm"
                        onClick={() => void downloadLogFile(file.filename)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download .enc
                      </Button>
                    </div>
                  }
                />
              ))}
            </ListGroup>
          )}
        </div>

        <div className="mt-3 rounded-[14px] bg-surface-subtle px-3.5 py-2.5 text-[11px] text-muted">
          Offline decrypt:{' '}
          <code className="font-mono text-on-surface">
            log-collector --decrypt &lt;file.log.gz.enc&gt; --encrypt-key &quot;$LOG_ENCRYPTION_KEY&quot;
          </code>
        </div>
      </Card>

      <Card delayIndex={4}>
        <SectionHeader
          title="Log & Command Terminal"
          subtitle="Live MQTT stream, collector ready events, and allowlisted remote commands"
          trailing={
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl<TerminalFilter>
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'logs', label: 'Logs' },
                  { value: 'mqtt', label: 'MQTT' },
                  { value: 'cmd', label: 'Cmd' },
                ]}
              />
              <Button variant="subtle" size="sm" onClick={clearTerminal}>
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </Button>
            </div>
          }
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <TextField
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by topic, source, or text..."
            aria-label="Filter terminal output"
            className="min-w-[220px] flex-1"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_COMMANDS.map((preset) => (
              <Button
                key={preset.label}
                variant="subtle"
                size="sm"
                className="font-mono"
                onClick={() => void runRemoteCommand(preset.command, preset.args)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>

        <div
          role="log"
          aria-live="polite"
          className="mt-3 max-h-[420px] min-h-[240px] overflow-y-auto rounded-[12px] bg-[#0b0f14] p-4 font-mono text-xs leading-relaxed text-[#e6edf3]"
        >
          {mergedEntries.length === 0 ? (
            <div className="flex items-center gap-2 text-slate-400">
              <Terminal className="h-4 w-4" />
              <span>No terminal events match the current filter.</span>
            </div>
          ) : (
            <div className="space-y-1.5">
              {mergedEntries.map((entry) => (
                <div key={entry.key} className="whitespace-pre-wrap break-all">
                  <span className="text-slate-500">{entry.ts}</span>{' '}
                  <span className="text-indigo-300">[{entry.source}]</span>{' '}
                  <span className={LEVEL_STYLES[entry.level]}>{entry.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleCommandSubmit} className="mt-3 flex items-center gap-2">
          <TextField
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            placeholder="Run allowlisted command (e.g. uname -a)"
            aria-label="Command input"
            className="flex-1 font-mono"
          />
          <Button type="submit" variant="primary" size="sm">
            <Terminal className="h-3.5 w-3.5" />
            Run
          </Button>
        </form>
      </Card>
    </div>
  );
}
