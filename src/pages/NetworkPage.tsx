import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  EthernetPort,
  Eye,
  EyeOff,
  RotateCcw,
  Save,
  Shield,
  Wifi,
} from 'lucide-react';
import {
  Button,
  Card,
  DataTable,
  DataTableColumn,
  ListGroup,
  ListRow,
  SectionHeader,
  Select,
  StatTile,
  StatusPill,
  TextField,
  ToggleSwitch,
} from '../components/ui';
import { useShallow } from 'zustand/react/shallow';
import { UciSection } from '../schemas';
import { useDashboardStore } from '../store/useDashboardStore';

const ZONE_COLUMNS: DataTableColumn<UciSection>[] = [
  {
    key: 'name',
    header: 'Zone',
    render: (z) => (
      <span className="font-semibold text-on-surface uppercase">{z.options.name ?? z.name ?? '-'}</span>
    ),
  },
  {
    key: 'input',
    header: 'Input',
    render: (z) => (
      <StatusPill tone={z.options.input === 'ACCEPT' ? 'success' : 'warning'} dot={false}>
        {z.options.input ?? '-'}
      </StatusPill>
    ),
  },
  {
    key: 'output',
    header: 'Output',
    render: (z) => (
      <StatusPill tone={z.options.output === 'ACCEPT' ? 'success' : 'warning'} dot={false}>
        {z.options.output ?? '-'}
      </StatusPill>
    ),
  },
  {
    key: 'forward',
    header: 'Forward',
    render: (z) => (
      <StatusPill
        tone={
          z.options.forward === 'ACCEPT'
            ? 'success'
            : z.options.forward === 'DROP'
              ? 'error'
              : 'neutral'
        }
        dot={false}
      >
        {z.options.forward ?? '-'}
      </StatusPill>
    ),
  },
  {
    key: 'masq',
    header: 'NAT / Masq',
    mono: true,
    render: (z) => <span className="text-muted">{z.options.masq === '1' ? 'Enabled' : '—'}</span>,
  },
];

export function NetworkPage() {
  const { uci, updateUciOption, showToast } = useDashboardStore(
    useShallow((s) => ({
      uci: s.uci,
      updateUciOption: s.updateUciOption,
      showToast: s.showToast,
    })),
  );
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState<'wifi' | 'lan' | 'dhcp' | null>(null);

  const netSections = uci.network?.sections ?? [];
  const lan = netSections.find((s) => s.section_type === 'interface' && s.name === 'lan');
  const interfaces = netSections.filter((s) => s.section_type === 'interface');

  const wifiSections = uci.wireless?.sections ?? [];
  const radio = wifiSections.find((s) => s.section_type === 'wifi-device');
  const ap = wifiSections.find((s) => s.section_type === 'wifi-iface');

  const dhcpSections = uci.dhcp?.sections ?? [];
  const dhcpLan = dhcpSections.find((s) => s.section_type === 'dhcp' && s.name === 'lan');

  const fwSections = uci.firewall?.sections ?? [];
  const fwZones = fwSections.filter((s) => s.section_type === 'zone');
  const fwRules = fwSections.filter((s) => s.section_type === 'rule');

  const apEnabled = ap ? ap.options.disabled !== '1' : false;

  const [ssid, setSsid] = useState(ap?.options.ssid ?? 'OpenWrt');
  const [wifiKey, setWifiKey] = useState(ap?.options.key ?? '');
  const [encryption, setEncryption] = useState(ap?.options.encryption ?? 'none');
  const [channel, setChannel] = useState(radio?.options.channel ?? '36');
  const [wifiDirty, setWifiDirty] = useState(false);

  const [lanIp, setLanIp] = useState(lan?.options.ipaddr ?? '192.168.1.1');
  const [lanMask, setLanMask] = useState(lan?.options.netmask ?? '255.255.255.0');
  const [lanDirty, setLanDirty] = useState(false);

  const [dhcpStart, setDhcpStart] = useState(dhcpLan?.options.start ?? '100');
  const [dhcpLimit, setDhcpLimit] = useState(dhcpLan?.options.limit ?? '150');
  const [dhcpLease, setDhcpLease] = useState(dhcpLan?.options.leasetime ?? '12h');
  const [dhcpDirty, setDhcpDirty] = useState(false);

  // Sync remote UCI changes into form fields when user has no unsaved edits
  useEffect(() => {
    if (!wifiDirty) {
      setSsid(ap?.options.ssid ?? 'OpenWrt');
      setWifiKey(ap?.options.key ?? '');
      setEncryption(ap?.options.encryption ?? 'none');
      setChannel(radio?.options.channel ?? '36');
    }
  }, [ap?.options.ssid, ap?.options.key, ap?.options.encryption, radio?.options.channel, wifiDirty]);

  useEffect(() => {
    if (!lanDirty) {
      setLanIp(lan?.options.ipaddr ?? '192.168.1.1');
      setLanMask(lan?.options.netmask ?? '255.255.255.0');
    }
  }, [lan?.options.ipaddr, lan?.options.netmask, lanDirty]);

  useEffect(() => {
    if (!dhcpDirty) {
      setDhcpStart(dhcpLan?.options.start ?? '100');
      setDhcpLimit(dhcpLan?.options.limit ?? '150');
      setDhcpLease(dhcpLan?.options.leasetime ?? '12h');
    }
  }, [dhcpLan?.options.start, dhcpLan?.options.limit, dhcpLan?.options.leasetime, dhcpDirty]);

  const resetWifi = () => {
    setSsid(ap?.options.ssid ?? 'OpenWrt');
    setWifiKey(ap?.options.key ?? '');
    setEncryption(ap?.options.encryption ?? 'none');
    setChannel(radio?.options.channel ?? '36');
    setWifiDirty(false);
  };

  const resetLan = () => {
    setLanIp(lan?.options.ipaddr ?? '192.168.1.1');
    setLanMask(lan?.options.netmask ?? '255.255.255.0');
    setLanDirty(false);
  };

  const resetDhcp = () => {
    setDhcpStart(dhcpLan?.options.start ?? '100');
    setDhcpLimit(dhcpLan?.options.limit ?? '150');
    setDhcpLease(dhcpLan?.options.leasetime ?? '12h');
    setDhcpDirty(false);
  };

  const saveWifi = async () => {
    if (!ap && !radio) return;
    setSaving('wifi');
    let ok = true;
    if (ap) {
      ok =
        (await updateUciOption('wireless', ap.uuid, {
          ssid,
          encryption,
          ...(encryption === 'none' ? {} : { key: wifiKey }),
        })) && ok;
    }
    if (radio) {
      ok = (await updateUciOption('wireless', radio.uuid, { channel })) && ok;
    }
    setSaving(null);
    if (ok) {
      setWifiDirty(false);
      showToast('success', 'Wi‑Fi settings saved to OpenWrt UCI.');
    }
  };

  const saveLan = async () => {
    if (!lan) return;
    setSaving('lan');
    const ok = await updateUciOption('network', lan.uuid, {
      ipaddr: lanIp,
      netmask: lanMask,
    });
    setSaving(null);
    if (ok) {
      setLanDirty(false);
      showToast('success', 'LAN interface updated (verify IP before reconnecting).');
    }
  };

  const saveDhcp = async () => {
    if (!dhcpLan) return;
    setSaving('dhcp');
    const ok = await updateUciOption('dhcp', dhcpLan.uuid, {
      start: dhcpStart,
      limit: dhcpLimit,
      leasetime: dhcpLease,
    });
    setSaving(null);
    if (ok) {
      setDhcpDirty(false);
      showToast('success', 'DHCP pool saved to uci/dhcp.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top 4 Summary StatTiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          delayIndex={0}
          label="LAN Interface"
          value={lan?.options.ipaddr ?? '192.168.1.1'}
          subtext={`${lan?.options.device ?? 'br-lan'} · ${lan?.options.proto ?? 'static'}`}
          badge={<StatusPill tone="success" dot={false}>Up</StatusPill>}
        />
        <StatTile
          delayIndex={1}
          label="Wi‑Fi Access Point"
          value={ap?.options.ssid ?? 'OpenWrt'}
          subtext={`${radio?.options.band?.toUpperCase() ?? '5G'} · Ch ${radio?.options.channel ?? '36'}`}
          badge={
            <StatusPill tone={apEnabled ? 'success' : 'neutral'} dot={apEnabled}>
              {apEnabled ? 'Enabled' : 'Disabled'}
            </StatusPill>
          }
        />
        <StatTile
          delayIndex={2}
          label="DHCP Pool"
          value={dhcpLan ? `${dhcpLan.options.start ?? '100'} +${dhcpLan.options.limit ?? '150'}` : 'Off'}
          subtext={`Lease ${dhcpLan?.options.leasetime ?? '12h'}`}
          icon={<EthernetPort className="h-4 w-4 text-primary" />}
        />
        <StatTile
          delayIndex={3}
          label="Firewall"
          value={`${fwZones.length} Zones`}
          subtext={`${fwRules.length} active rules`}
          icon={<Shield className="h-4 w-4 text-primary" />}
        />
      </div>

      {/* Wi-Fi & LAN Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Wi-Fi Access Point Card */}
        <Card delayIndex={4} className="space-y-4">
          <SectionHeader
            size="sm"
            title="Wi‑Fi Access Point (uci/wireless)"
            subtitle={`${radio?.name ?? 'radio0'} · ${radio?.options.band?.toUpperCase() ?? '5G'} · ${radio?.options.htmode ?? 'NOHT'}`}
            trailing={
              <div className="flex items-center gap-2">
                {wifiDirty && (
                  <StatusPill tone="warning" dot={false}>
                    Unsaved
                  </StatusPill>
                )}
                <Wifi className={`h-4 w-4 ${apEnabled ? 'text-system-green' : 'text-muted'}`} />
                <ToggleSwitch
                  checked={apEnabled}
                  tone="green"
                  label="Toggle Wi-Fi AP"
                  onChange={async (on) => {
                    if (!ap) return;
                    const ok = await updateUciOption('wireless', ap.uuid, { disabled: on ? '0' : '1' });
                    if (ok) {
                      showToast('success', `Wi‑Fi AP ${on ? 'enabled' : 'disabled'}.`);
                    }
                  }}
                />
              </div>
            }
          />

          <ListGroup>
            <ListRow
              title="SSID"
              subtitle="Broadcast network name"
              trailing={
                <TextField
                  surface="surface"
                  value={ssid}
                  onChange={(e) => {
                    setSsid(e.target.value);
                    setWifiDirty(true);
                  }}
                  className="w-44"
                />
              }
            />
            <ListRow
              title="Channel"
              subtitle={`Band ${radio?.options.band?.toUpperCase() ?? '5G'}`}
              trailing={
                <TextField
                  surface="surface"
                  value={channel}
                  onChange={(e) => {
                    setChannel(e.target.value);
                    setWifiDirty(true);
                  }}
                  className="w-24"
                />
              }
            />
            <ListRow
              title="Encryption"
              subtitle="WPA2-PSK recommended for cabin LAN"
              trailing={
                <Select
                  surface="surface"
                  value={encryption}
                  onChange={(e) => {
                    setEncryption(e.target.value);
                    setWifiDirty(true);
                  }}
                >
                  <option value="none">Open (none)</option>
                  <option value="psk2">WPA2-PSK</option>
                  <option value="sae-mixed">WPA2/WPA3</option>
                </Select>
              }
            />
            {encryption !== 'none' && (
              <ListRow
                title="Passphrase"
                subtitle="Minimum 8 characters"
                trailing={
                  <div className="flex items-center gap-1.5">
                    <TextField
                      surface="surface"
                      type={showKey ? 'text' : 'password'}
                      value={wifiKey}
                      onChange={(e) => {
                        setWifiKey(e.target.value);
                        setWifiDirty(true);
                      }}
                      placeholder="Enter key"
                      className="w-36"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      aria-label={showKey ? 'Hide key' : 'Show key'}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-muted hover:text-on-surface cursor-pointer"
                    >
                      {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                }
              />
            )}
          </ListGroup>

          <div className="flex justify-end gap-2">
            {wifiDirty && (
              <Button size="sm" variant="subtle" disabled={saving === 'wifi'} onClick={resetWifi}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            )}
            <Button
              size="sm"
              variant="primary"
              disabled={!wifiDirty || saving === 'wifi' || (!ap && !radio)}
              onClick={saveWifi}
            >
              <Save className="h-3.5 w-3.5" />
              {saving === 'wifi' ? 'Saving...' : 'Save Wi‑Fi'}
            </Button>
          </div>
        </Card>

        {/* Network Interfaces Card */}
        <Card delayIndex={5} className="space-y-4">
          <SectionHeader
            size="sm"
            title="LAN & Interfaces (uci/network)"
            subtitle="Static bridge configuration for Raspberry Pi 4B Ethernet"
            trailing={
              lanDirty ? (
                <StatusPill tone="warning" dot={false}>
                  Unsaved
                </StatusPill>
              ) : undefined
            }
          />

          <div className="flex items-start gap-2.5 rounded-[14px] bg-warning-bg px-3.5 py-2.5 text-xs text-on-warning-bg">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Changing the LAN IP will drop active SSH and HTTPS sessions until you reconnect to the new address.
            </span>
          </div>

          <ListGroup>
            <ListRow
              title="LAN IPv4 Address"
              subtitle={`Device ${lan?.options.device ?? 'br-lan'}`}
              trailing={
                <TextField
                  surface="surface"
                  value={lanIp}
                  onChange={(e) => {
                    setLanIp(e.target.value);
                    setLanDirty(true);
                  }}
                  className="w-40"
                />
              }
            />
            <ListRow
              title="Subnet Mask"
              trailing={
                <TextField
                  surface="surface"
                  value={lanMask}
                  onChange={(e) => {
                    setLanMask(e.target.value);
                    setLanDirty(true);
                  }}
                  className="w-40"
                />
              }
            />
            {interfaces.map((iface) => (
              <ListRow
                key={iface.uuid}
                title={<span className="font-mono text-xs">{iface.name ?? 'iface'}</span>}
                subtitle={`${iface.options.device ?? '-'} · ${iface.options.proto ?? '-'}`}
                trailing={
                  <StatusPill tone="success" dot={false}>
                    {iface.options.proto ?? 'active'}
                  </StatusPill>
                }
              />
            ))}
          </ListGroup>

          <div className="flex justify-end gap-2">
            {lanDirty && (
              <Button size="sm" variant="subtle" disabled={saving === 'lan'} onClick={resetLan}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            )}
            <Button
              size="sm"
              variant="primary"
              disabled={!lanDirty || saving === 'lan' || !lan}
              onClick={saveLan}
            >
              <Save className="h-3.5 w-3.5" />
              {saving === 'lan' ? 'Saving...' : 'Save LAN'}
            </Button>
          </div>
        </Card>
      </div>

      {/* DHCP & Firewall Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card delayIndex={6} className="space-y-4">
          <SectionHeader
            size="sm"
            title="DHCP Server (uci/dhcp)"
            subtitle="LAN IPv4 address pool"
            trailing={
              dhcpDirty ? (
                <StatusPill tone="warning" dot={false}>
                  Unsaved
                </StatusPill>
              ) : undefined
            }
          />
          <ListGroup>
            <ListRow
              title="Start Offset"
              trailing={
                <TextField
                  surface="surface"
                  value={dhcpStart}
                  onChange={(e) => {
                    setDhcpStart(e.target.value);
                    setDhcpDirty(true);
                  }}
                  className="w-24"
                />
              }
            />
            <ListRow
              title="Address Limit"
              trailing={
                <TextField
                  surface="surface"
                  value={dhcpLimit}
                  onChange={(e) => {
                    setDhcpLimit(e.target.value);
                    setDhcpDirty(true);
                  }}
                  className="w-24"
                />
              }
            />
            <ListRow
              title="Lease Time"
              trailing={
                <TextField
                  surface="surface"
                  value={dhcpLease}
                  onChange={(e) => {
                    setDhcpLease(e.target.value);
                    setDhcpDirty(true);
                  }}
                  className="w-24"
                />
              }
            />
          </ListGroup>
          <div className="flex justify-end gap-2">
            {dhcpDirty && (
              <Button size="sm" variant="subtle" disabled={saving === 'dhcp'} onClick={resetDhcp}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            )}
            <Button
              size="sm"
              variant="tonal"
              disabled={!dhcpDirty || saving === 'dhcp' || !dhcpLan}
              onClick={saveDhcp}
            >
              <Save className="h-3.5 w-3.5" />
              {saving === 'dhcp' ? 'Saving...' : 'Save DHCP'}
            </Button>
          </div>
        </Card>

        <Card padding="none" delayIndex={7} className="lg:col-span-2 overflow-hidden">
          <SectionHeader
            size="sm"
            title="Firewall Zones (uci/firewall)"
            subtitle="Active OpenWrt zone forwarding policies"
            className="border-b border-border px-5 py-3.5"
            trailing={
              <StatusPill tone="neutral" dot={false}>
                Read-only
              </StatusPill>
            }
          />
          <DataTable
            columns={ZONE_COLUMNS}
            rows={fwZones}
            rowKey={(z) => z.uuid}
            emptyText="No firewall zones loaded."
          />
        </Card>
      </div>
    </div>
  );
}
