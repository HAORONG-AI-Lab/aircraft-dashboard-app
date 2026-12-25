import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  EthernetPort,
  Eye,
  EyeOff,
  RotateCcw,
  Save,
  Server,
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

const LEASE_COLUMNS: DataTableColumn<UciSection>[] = [
  {
    key: 'name',
    header: 'Host',
    render: (h) => <span className="font-medium text-on-surface">{h.options.name ?? h.name ?? '-'}</span>,
  },
  {
    key: 'mac',
    header: 'MAC Address',
    mono: true,
    render: (h) => <span className="text-muted">{h.options.mac ?? '-'}</span>,
  },
  {
    key: 'ip',
    header: 'IPv4',
    mono: true,
    render: (h) => <span className="text-on-surface">{h.options.ip ?? '-'}</span>,
  },
];

export function NetworkPage() {
  const { uci, updateUciOption, showToast, setActiveTab } = useDashboardStore(
    useShallow((s) => ({
      uci: s.uci,
      updateUciOption: s.updateUciOption,
      showToast: s.showToast,
      setActiveTab: s.setActiveTab,
    })),
  );
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState<'system' | 'wifi' | 'lan' | 'dhcp' | null>(null);

  const sysSections = uci.system?.sections ?? [];
  const sysMain = sysSections.find((s) => s.section_type === 'system');
  const ntpSec = sysSections.find((s) => s.section_type === 'timeserver');

  const netSections = uci.network?.sections ?? [];
  const lan = netSections.find((s) => s.section_type === 'interface' && s.name === 'lan');
  const interfaces = netSections.filter((s) => s.section_type === 'interface');

  const wifiSections = uci.wireless?.sections ?? [];
  const radio = wifiSections.find((s) => s.section_type === 'wifi-device');
  const ap = wifiSections.find((s) => s.section_type === 'wifi-iface');

  const dhcpSections = uci.dhcp?.sections ?? [];
  const dhcpLan = dhcpSections.find((s) => s.section_type === 'dhcp' && s.name === 'lan');
  const staticLeases = dhcpSections.filter((s) => s.section_type === 'host');

  const fwSections = uci.firewall?.sections ?? [];
  const fwZones = fwSections.filter((s) => s.section_type === 'zone');
  const fwRules = fwSections.filter((s) => s.section_type === 'rule');

  const apEnabled = ap ? ap.options.disabled !== '1' : false;
  const dhcpEnabled = dhcpLan ? dhcpLan.options.ignore !== '1' : false;

  const [hostname, setHostname] = useState(sysMain?.options.hostname ?? 'OpenWrt');
  const [timezone, setTimezone] = useState(sysMain?.options.timezone ?? 'UTC');
  const [ntpServer, setNtpServer] = useState(
    ntpSec?.lists.server?.join(' ') ?? ntpSec?.options.server ?? '0.openwrt.pool.ntp.org',
  );
  const [sysDirty, setSysDirty] = useState(false);

  const [ssid, setSsid] = useState(ap?.options.ssid ?? 'OpenWrt');
  const [wifiKey, setWifiKey] = useState(ap?.options.key ?? '');
  const [encryption, setEncryption] = useState(ap?.options.encryption ?? 'none');
  const [hiddenSsid, setHiddenSsid] = useState(ap?.options.hidden === '1');
  const [channel, setChannel] = useState(radio?.options.channel ?? '36');
  const [band, setBand] = useState(radio?.options.band ?? '5g');
  const [htmode, setHtmode] = useState(radio?.options.htmode ?? 'VHT80');
  const [country, setCountry] = useState(radio?.options.country ?? 'US');
  const [txpower, setTxpower] = useState(radio?.options.txpower ?? '');
  const [wifiDirty, setWifiDirty] = useState(false);

  const [lanProto, setLanProto] = useState(lan?.options.proto ?? 'static');
  const [lanIp, setLanIp] = useState(lan?.options.ipaddr ?? '192.168.1.1');
  const [lanMask, setLanMask] = useState(lan?.options.netmask ?? '255.255.255.0');
  const [lanGateway, setLanGateway] = useState(lan?.options.gateway ?? '');
  const [lanDns, setLanDns] = useState(lan?.options.dns ?? '');
  const [lanDirty, setLanDirty] = useState(false);

  const [dhcpStart, setDhcpStart] = useState(dhcpLan?.options.start ?? '100');
  const [dhcpLimit, setDhcpLimit] = useState(dhcpLan?.options.limit ?? '150');
  const [dhcpLease, setDhcpLease] = useState(dhcpLan?.options.leasetime ?? '12h');
  const [dhcpDirty, setDhcpDirty] = useState(false);

  useEffect(() => {
    if (!sysDirty) {
      setHostname(sysMain?.options.hostname ?? 'OpenWrt');
      setTimezone(sysMain?.options.timezone ?? 'UTC');
      setNtpServer(
        ntpSec?.lists.server?.join(' ') ?? ntpSec?.options.server ?? '0.openwrt.pool.ntp.org',
      );
    }
  }, [sysMain?.options.hostname, sysMain?.options.timezone, ntpSec?.options.server, ntpSec?.lists.server, sysDirty]);

  useEffect(() => {
    if (!wifiDirty) {
      setSsid(ap?.options.ssid ?? 'OpenWrt');
      setWifiKey(ap?.options.key ?? '');
      setEncryption(ap?.options.encryption ?? 'none');
      setHiddenSsid(ap?.options.hidden === '1');
      setChannel(radio?.options.channel ?? '36');
      setBand(radio?.options.band ?? '5g');
      setHtmode(radio?.options.htmode ?? 'VHT80');
      setCountry(radio?.options.country ?? 'US');
      setTxpower(radio?.options.txpower ?? '');
    }
  }, [
    ap?.options.ssid,
    ap?.options.key,
    ap?.options.encryption,
    ap?.options.hidden,
    radio?.options.channel,
    radio?.options.band,
    radio?.options.htmode,
    radio?.options.country,
    radio?.options.txpower,
    wifiDirty,
  ]);

  useEffect(() => {
    if (!lanDirty) {
      setLanProto(lan?.options.proto ?? 'static');
      setLanIp(lan?.options.ipaddr ?? '192.168.1.1');
      setLanMask(lan?.options.netmask ?? '255.255.255.0');
      setLanGateway(lan?.options.gateway ?? '');
      setLanDns(lan?.options.dns ?? '');
    }
  }, [lan?.options.proto, lan?.options.ipaddr, lan?.options.netmask, lan?.options.gateway, lan?.options.dns, lanDirty]);

  useEffect(() => {
    if (!dhcpDirty) {
      setDhcpStart(dhcpLan?.options.start ?? '100');
      setDhcpLimit(dhcpLan?.options.limit ?? '150');
      setDhcpLease(dhcpLan?.options.leasetime ?? '12h');
    }
  }, [dhcpLan?.options.start, dhcpLan?.options.limit, dhcpLan?.options.leasetime, dhcpDirty]);

  const resetSystem = () => {
    setHostname(sysMain?.options.hostname ?? 'OpenWrt');
    setTimezone(sysMain?.options.timezone ?? 'UTC');
    setNtpServer(ntpSec?.lists.server?.join(' ') ?? ntpSec?.options.server ?? '0.openwrt.pool.ntp.org');
    setSysDirty(false);
  };

  const resetWifi = () => {
    setSsid(ap?.options.ssid ?? 'OpenWrt');
    setWifiKey(ap?.options.key ?? '');
    setEncryption(ap?.options.encryption ?? 'none');
    setHiddenSsid(ap?.options.hidden === '1');
    setChannel(radio?.options.channel ?? '36');
    setBand(radio?.options.band ?? '5g');
    setHtmode(radio?.options.htmode ?? 'VHT80');
    setCountry(radio?.options.country ?? 'US');
    setTxpower(radio?.options.txpower ?? '');
    setWifiDirty(false);
  };

  const resetLan = () => {
    setLanProto(lan?.options.proto ?? 'static');
    setLanIp(lan?.options.ipaddr ?? '192.168.1.1');
    setLanMask(lan?.options.netmask ?? '255.255.255.0');
    setLanGateway(lan?.options.gateway ?? '');
    setLanDns(lan?.options.dns ?? '');
    setLanDirty(false);
  };

  const resetDhcp = () => {
    setDhcpStart(dhcpLan?.options.start ?? '100');
    setDhcpLimit(dhcpLan?.options.limit ?? '150');
    setDhcpLease(dhcpLan?.options.leasetime ?? '12h');
    setDhcpDirty(false);
  };

  const saveSystem = async () => {
    if (!sysMain && !ntpSec) return;
    setSaving('system');
    let ok = true;
    if (sysMain) {
      ok = (await updateUciOption('system', sysMain.uuid, { hostname, timezone })) && ok;
    }
    if (ntpSec) {
      ok = (await updateUciOption('system', ntpSec.uuid, { server: ntpServer })) && ok;
    }
    setSaving(null);
    if (ok) {
      setSysDirty(false);
      showToast('success', 'System settings saved to OpenWrt UCI.');
    }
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
          hidden: hiddenSsid ? '1' : '0',
          ...(encryption === 'none' ? {} : { key: wifiKey }),
        })) && ok;
    }
    if (radio) {
      ok =
        (await updateUciOption('wireless', radio.uuid, {
          channel,
          band,
          htmode,
          country,
          ...(txpower.trim() ? { txpower: txpower.trim() } : {}),
        })) && ok;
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
      proto: lanProto,
      ipaddr: lanIp,
      netmask: lanMask,
      ...(lanGateway.trim() ? { gateway: lanGateway.trim() } : {}),
      ...(lanDns.trim() ? { dns: lanDns.trim() } : {}),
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

  const fwRuleColumns: DataTableColumn<UciSection>[] = [
    {
      key: 'name',
      header: 'Rule',
      render: (r) => <span className="font-medium text-on-surface">{r.options.name ?? r.name ?? '-'}</span>,
    },
    {
      key: 'src',
      header: 'Src → Dest',
      mono: true,
      render: (r) => (
        <span className="text-muted">
          {r.options.src ?? '*'} → {r.options.dest ?? 'device'}
        </span>
      ),
    },
    {
      key: 'proto',
      header: 'Proto / Port',
      mono: true,
      render: (r) => (
        <span className="text-muted">
          {r.options.proto ?? 'any'}
          {r.options.dest_port ? `:${r.options.dest_port}` : ''}
        </span>
      ),
    },
    {
      key: 'target',
      header: 'Action',
      render: (r) => (
        <StatusPill
          tone={r.options.target === 'ACCEPT' ? 'success' : r.options.target === 'DROP' ? 'error' : 'warning'}
          dot={false}
        >
          {r.options.target ?? '-'}
        </StatusPill>
      ),
    },
    {
      key: 'enabled',
      header: 'Enabled',
      render: (r) => {
        const on = r.options.enabled !== '0';
        return (
          <ToggleSwitch
            checked={on}
            tone="green"
            label={`Toggle rule ${r.options.name ?? r.uuid}`}
            onChange={async (next) => {
              const ok = await updateUciOption('firewall', r.uuid, { enabled: next ? '1' : '0' });
              if (ok) {
                showToast('success', `Rule ${r.options.name ?? ''} ${next ? 'enabled' : 'disabled'}.`);
              }
            }}
          />
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top 4 Summary StatTiles */}
      <div className="flex items-center justify-end">
        <Button size="sm" variant="subtle" onClick={() => setActiveTab('settings')}>
          Advanced UCI Editor
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Button>
      </div>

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
          subtext={`${radio?.options.band?.toUpperCase() ?? '5G'} · Ch ${radio?.options.channel ?? '36'} · ${radio?.options.htmode ?? 'VHT80'}`}
          badge={
            <StatusPill tone={apEnabled ? 'success' : 'neutral'} dot={apEnabled}>
              {apEnabled ? 'Enabled' : 'Disabled'}
            </StatusPill>
          }
        />
        <StatTile
          delayIndex={2}
          label="DHCP Pool"
          value={
            dhcpLan && dhcpEnabled
              ? `${dhcpLan.options.start ?? '100'} +${dhcpLan.options.limit ?? '150'}`
              : 'Disabled'
          }
          subtext={`Lease ${dhcpLan?.options.leasetime ?? '12h'} · ${staticLeases.length} static`}
          icon={<EthernetPort className="h-4 w-4 text-primary" />}
        />
        <StatTile
          delayIndex={3}
          label="Firewall"
          value={`${fwZones.length} Zones`}
          subtext={`${fwRules.length} rules`}
          icon={<Shield className="h-4 w-4 text-primary" />}
        />
      </div>

      {/* System (uci/system) Card */}
      <Card delayIndex={4} className="space-y-4">
        <SectionHeader
          size="sm"
          title="System Identity & Time (uci/system)"
          subtitle="Hostname, timezone, and NTP synchronization"
          trailing={
            <div className="flex items-center gap-2">
              {sysDirty && (
                <StatusPill tone="warning" dot={false}>
                  Unsaved
                </StatusPill>
              )}
              <Server className="h-4 w-4 text-primary" />
            </div>
          }
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-muted">Hostname</span>
            <TextField
              value={hostname}
              onChange={(e) => {
                setHostname(e.target.value);
                setSysDirty(true);
              }}
              className="w-full"
            />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-muted">Timezone</span>
            <TextField
              value={timezone}
              onChange={(e) => {
                setTimezone(e.target.value);
                setSysDirty(true);
              }}
              className="w-full"
            />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-muted">NTP Server</span>
            <TextField
              value={ntpServer}
              onChange={(e) => {
                setNtpServer(e.target.value);
                setSysDirty(true);
              }}
              className="w-full"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          {sysDirty && (
            <Button size="sm" variant="subtle" disabled={saving === 'system'} onClick={resetSystem}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
          <Button
            size="sm"
            variant="primary"
            disabled={!sysDirty || saving === 'system' || (!sysMain && !ntpSec)}
            onClick={saveSystem}
          >
            <Save className="h-3.5 w-3.5" />
            {saving === 'system' ? 'Saving...' : 'Save System'}
          </Button>
        </div>
      </Card>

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
              title="Band"
              trailing={
                <Select
                  surface="surface"
                  value={band}
                  onChange={(e) => {
                    setBand(e.target.value);
                    setWifiDirty(true);
                  }}
                >
                  <option value="2g">2.4 GHz (2g)</option>
                  <option value="5g">5 GHz (5g)</option>
                </Select>
              }
            />
            <ListRow
              title="Channel Width (htmode)"
              trailing={
                <Select
                  surface="surface"
                  value={htmode}
                  onChange={(e) => {
                    setHtmode(e.target.value);
                    setWifiDirty(true);
                  }}
                >
                  <option value="NOHT">NOHT (20 MHz legacy)</option>
                  <option value="HT20">HT20 (20 MHz)</option>
                  <option value="HT40">HT40 (40 MHz)</option>
                  <option value="VHT80">VHT80 (80 MHz)</option>
                </Select>
              }
            />
            <ListRow
              title="Country / TX Power"
              subtitle="Regulatory domain & dBm (optional)"
              trailing={
                <div className="flex items-center gap-1.5">
                  <TextField
                    surface="surface"
                    value={country}
                    onChange={(e) => {
                      setCountry(e.target.value.toUpperCase());
                      setWifiDirty(true);
                    }}
                    placeholder="US"
                    className="w-16"
                  />
                  <TextField
                    surface="surface"
                    value={txpower}
                    onChange={(e) => {
                      setTxpower(e.target.value);
                      setWifiDirty(true);
                    }}
                    placeholder="auto"
                    className="w-20"
                  />
                </div>
              }
            />
            <ListRow
              title="Hide SSID"
              subtitle="Do not broadcast network name"
              trailing={
                <ToggleSwitch
                  checked={hiddenSsid}
                  tone="primary"
                  label="Toggle hidden SSID"
                  onChange={(v) => {
                    setHiddenSsid(v);
                    setWifiDirty(true);
                  }}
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
              title="Protocol"
              trailing={
                <Select
                  surface="surface"
                  value={lanProto}
                  onChange={(e) => {
                    setLanProto(e.target.value);
                    setLanDirty(true);
                  }}
                >
                  <option value="static">Static</option>
                  <option value="dhcp">DHCP Client</option>
                </Select>
              }
            />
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
            <ListRow
              title="Gateway"
              subtitle="Optional upstream router"
              trailing={
                <TextField
                  surface="surface"
                  value={lanGateway}
                  onChange={(e) => {
                    setLanGateway(e.target.value);
                    setLanDirty(true);
                  }}
                  placeholder="auto"
                  className="w-40"
                />
              }
            />
            <ListRow
              title="DNS Servers"
              subtitle="Space-separated IPv4 list"
              trailing={
                <TextField
                  surface="surface"
                  value={lanDns}
                  onChange={(e) => {
                    setLanDns(e.target.value);
                    setLanDirty(true);
                  }}
                  placeholder="1.1.1.1 8.8.8.8"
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
              <div className="flex items-center gap-2">
                {dhcpDirty && (
                  <StatusPill tone="warning" dot={false}>
                    Unsaved
                  </StatusPill>
                )}
                <ToggleSwitch
                  checked={dhcpEnabled}
                  tone="green"
                  label="Toggle DHCP Server"
                  onChange={async (on) => {
                    if (!dhcpLan) return;
                    const ok = await updateUciOption('dhcp', dhcpLan.uuid, { ignore: on ? '0' : '1' });
                    if (ok) showToast('success', `DHCP server ${on ? 'enabled' : 'disabled'}.`);
                  }}
                />
              </div>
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

      {/* Static DHCP Leases & Firewall Traffic Rules */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card padding="none" delayIndex={8} className="overflow-hidden">
          <SectionHeader
            size="sm"
            title="Static DHCP Leases (uci/dhcp)"
            subtitle="Fixed MAC ↔ IPv4 reservations"
            className="border-b border-border px-5 py-3.5"
            trailing={
              <span className="font-mono text-xs tabular-nums text-muted">
                {staticLeases.length} entries
              </span>
            }
          />
          <DataTable
            columns={LEASE_COLUMNS}
            rows={staticLeases}
            rowKey={(h) => h.uuid}
            emptyText="No static leases configured."
          />
        </Card>

        <Card padding="none" delayIndex={9} className="overflow-hidden">
          <SectionHeader
            size="sm"
            title="Firewall Traffic Rules (uci/firewall)"
            subtitle="Toggle individual OpenWrt firewall rules"
            className="border-b border-border px-5 py-3.5"
            trailing={
              <span className="font-mono text-xs tabular-nums text-muted">
                {fwRules.length} rules
              </span>
            }
          />
          <DataTable
            columns={fwRuleColumns}
            rows={fwRules}
            rowKey={(r) => r.uuid}
            emptyText="No firewall traffic rules loaded."
          />
        </Card>
      </div>
    </div>
  );
}
