import { useMemo, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import {
  Button,
  Card,
  ListGroup,
  ListRow,
  SectionHeader,
  SegmentedControl,
  StatusPill,
  TextField,
  ToggleSwitch,
} from '../components/ui';
import { useShallow } from 'zustand/react/shallow';
import { useDashboardStore } from '../store/useDashboardStore';

export function SettingsPage() {
  const {
    uci,
    updateUciOption,
    showToast,
    mqttLogs,
    publishMqtt,
    serverUrl,
    setServerUrl,
    theme,
    toggleTheme,
    demoMode,
    setDemoMode,
    refreshHz,
    setRefreshHz,
    wsConnected,
  } = useDashboardStore(
    useShallow((s) => ({
      uci: s.uci,
      updateUciOption: s.updateUciOption,
      showToast: s.showToast,
      mqttLogs: s.mqttLogs,
      publishMqtt: s.publishMqtt,
      serverUrl: s.serverUrl,
      setServerUrl: s.setServerUrl,
      theme: s.theme,
      toggleTheme: s.toggleTheme,
      demoMode: s.demoMode,
      setDemoMode: s.setDemoMode,
      refreshHz: s.refreshHz,
      setRefreshHz: s.setRefreshHz,
      wsConnected: s.wsConnected,
    })),
  );

  const pkgNames = Object.keys(uci);
  const [selectedPkg, setSelectedPkg] = useState<string>(pkgNames[0] ?? 'system');
  const [urlInput, setUrlInput] = useState(serverUrl || 'https://192.168.1.1:3000');
  const [pubTopic, setPubTopic] = useState('aircraft/cabin/lights/dome');
  const [pubPayload, setPubPayload] = useState('{"power":true,"brightness":78}');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingUci, setSavingUci] = useState(false);

  const activePkg = uci[selectedPkg] ?? (pkgNames[0] ? uci[pkgNames[0]] : undefined);

  const dirtyEntries = useMemo(() => {
    if (!activePkg) return [];
    const list: { draftKey: string; sectionUuid: string; optionKey: string; value: string }[] = [];
    for (const sec of activePkg.sections) {
      for (const [k, v] of Object.entries(sec.options)) {
        const draftKey = `${activePkg.name}::${sec.uuid}::${k}`;
        if (draftKey in drafts && drafts[draftKey] !== v) {
          list.push({ draftKey, sectionUuid: sec.uuid, optionKey: k, value: drafts[draftKey] });
        }
      }
    }
    return list;
  }, [activePkg, drafts]);

  const discardActiveDrafts = () => {
    if (!activePkg) return;
    const prefix = `${activePkg.name}::`;
    setDrafts((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        if (key.startsWith(prefix)) delete next[key];
      }
      return next;
    });
  };

  const saveActiveDrafts = async () => {
    if (!activePkg || dirtyEntries.length === 0) return;
    setSavingUci(true);
    const bySection = new Map<string, { opts: Record<string, string>; keys: string[] }>();
    for (const item of dirtyEntries) {
      const bucket = bySection.get(item.sectionUuid) ?? { opts: {}, keys: [] };
      bucket.opts[item.optionKey] = item.value;
      bucket.keys.push(item.draftKey);
      bySection.set(item.sectionUuid, bucket);
    }

    let allOk = true;
    const clearedKeys: string[] = [];
    for (const [sectionUuid, { opts, keys }] of bySection.entries()) {
      const ok = await updateUciOption(activePkg.name, sectionUuid, opts);
      if (ok) {
        clearedKeys.push(...keys);
      } else {
        allOk = false;
      }
    }

    if (clearedKeys.length > 0) {
      setDrafts((prev) => {
        const next = { ...prev };
        for (const k of clearedKeys) delete next[k];
        return next;
      });
    }
    setSavingUci(false);
    if (allOk) {
      showToast('success', `Saved ${dirtyEntries.length} change(s) to uci/${activePkg.name}.`);
    }
  };

  return (
    <div className="space-y-5">
      {/* Appearance & Display */}
      <Card delayIndex={0} className="space-y-4">
        <SectionHeader
          title="Appearance & Display"
          subtitle="Unified cockpit theme, contrast, and telemetry presentation preferences"
          trailing={<StatusPill tone="primary" dot={false}>Synced</StatusPill>}
        />
        <ListGroup>
          <ListRow
            title="Dark Cockpit Mode"
            subtitle="Switch all Aircraft OS surfaces to low-glare night flight palette"
            trailing={
              <ToggleSwitch
                checked={theme === 'dark'}
                tone="green"
                label="Toggle Dark Cockpit Mode"
                onChange={toggleTheme}
              />
            }
          />
          <ListRow
            title="Offline Demo Telemetry"
            subtitle="Simulate 10Hz ARINC 429 flight data when backend is disconnected"
            trailing={
              <ToggleSwitch
                checked={demoMode}
                tone="primary"
                label="Toggle Demo Mode"
                onChange={setDemoMode}
              />
            }
          />
          <ListRow
            title="Telemetry Refresh Rate"
            subtitle="ARINC 429 & ubus WebSocket polling cadence"
            trailing={
              <SegmentedControl
                mono
                bg="surface"
                value={String(refreshHz) as '1' | '5' | '10'}
                onChange={(v) => setRefreshHz(Number(v) as 1 | 5 | 10)}
                options={[
                  { value: '1', label: '1 Hz' },
                  { value: '5', label: '5 Hz' },
                  { value: '10', label: '10 Hz' },
                ]}
              />
            }
          />
          <ListRow
            title="Units & Baro Format"
            subtitle="Standard ICAO flight instrumentation units"
            trailing={<span className="font-mono text-xs text-on-surface">ft · kt · °C · hPa</span>}
          />
        </ListGroup>
      </Card>

      {/* Backend Endpoint */}
      <Card delayIndex={1} className="space-y-4">
        <SectionHeader
          title="Raspberry Pi / OpenWrt Backend Endpoint"
          subtitle="Target ubus & WebSocket telemetry bridge on local avionics LAN"
          trailing={
            <StatusPill tone={wsConnected ? 'success' : 'warning'}>
              {wsConnected ? 'Connected' : 'Demo Mode'}
            </StatusPill>
          }
        />
        <div className="flex flex-wrap gap-3">
          <TextField
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://192.168.1.1:3000"
            className="flex-1 min-w-[240px]"
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setServerUrl(urlInput);
              window.location.reload();
            }}
          >
            Save &amp; Reconnect
          </Button>
        </div>
      </Card>

      {/* OpenWrt UCI Config Editor */}
      <Card delayIndex={2} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[18px] font-semibold tracking-tight text-on-surface">
                OpenWrt UCI Config Editor
              </h2>
              {dirtyEntries.length > 0 && (
                <StatusPill tone="warning" dot={false}>
                  {dirtyEntries.length} unsaved
                </StatusPill>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Live /etc/config package parameters synced via ubus (explicit Save required)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {dirtyEntries.length > 0 && (
              <>
                <Button variant="subtle" size="sm" disabled={savingUci} onClick={discardActiveDrafts}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Discard
                </Button>
                <Button variant="primary" size="sm" disabled={savingUci} onClick={saveActiveDrafts}>
                  <Save className="h-3.5 w-3.5" />
                  {savingUci ? 'Saving...' : `Save Changes (${dirtyEntries.length})`}
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <SegmentedControl
            mono
            value={activePkg?.name ?? selectedPkg}
            onChange={setSelectedPkg}
            options={pkgNames.map((n) => ({ value: n, label: n }))}
          />
        </div>

        {activePkg ? (
          <ListGroup>
            {activePkg.sections.flatMap((sec) =>
              Object.entries(sec.options).map(([k, v]) => {
                const draftKey = `${activePkg.name}::${sec.uuid}::${k}`;
                const val = drafts[draftKey] ?? v;
                const isDirty = draftKey in drafts && drafts[draftKey] !== v;
                return (
                  <ListRow
                    key={draftKey}
                    className={isDirty ? 'bg-primary-tint/25 ring-1 ring-inset ring-primary/45' : ''}
                    title={
                      <span className="font-mono text-xs text-muted">
                        {activePkg.name}.{sec.name ?? sec.section_type}.{k}
                      </span>
                    }
                    trailing={
                      <TextField
                        surface="surface"
                        value={val}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setDrafts((prev) => {
                            const next = { ...prev };
                            if (nextVal === v) delete next[draftKey];
                            else next[draftKey] = nextVal;
                            return next;
                          });
                        }}
                        className="w-48"
                      />
                    }
                  />
                );
              }),
            )}
          </ListGroup>
        ) : (
          <p className="text-xs text-muted">No UCI packages loaded.</p>
        )}
      </Card>

      {/* Live MQTT Monitor & Publisher */}
      <Card delayIndex={3} className="space-y-4">
        <SectionHeader
          title="Live MQTT Monitor & Publisher"
          subtitle="Bridged via dashboard-server WebSocket · Subscribed to aircraft/#"
          trailing={<span className="font-mono text-xs text-muted">QoS 0</span>}
        />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <TextField
            value={pubTopic}
            onChange={(e) => setPubTopic(e.target.value)}
            placeholder="Topic"
            className="md:col-span-5"
          />
          <TextField
            value={pubPayload}
            onChange={(e) => setPubPayload(e.target.value)}
            placeholder="Payload"
            className="md:col-span-5"
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => publishMqtt(pubTopic, pubPayload)}
            className="md:col-span-2"
          >
            Publish
          </Button>
        </div>

        <ListGroup className="max-h-56 overflow-y-auto">
          {mqttLogs.length === 0 ? (
            <div className="px-4 py-3 text-xs text-muted">No MQTT messages captured yet...</div>
          ) : (
            mqttLogs.map((m, i) => (
              <div
                key={`${m.timestamp_ms}-${i}`}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 font-mono text-xs"
              >
                <span className="text-primary">{m.topic}</span>
                <span className="text-on-surface break-all">{m.payload}</span>
                <span className="tabular-nums text-muted">
                  {new Date(m.timestamp_ms).toLocaleTimeString()}
                </span>
              </div>
            ))
          )}
        </ListGroup>
      </Card>
    </div>
  );
}
