import { useState } from 'react';
import {
  Button,
  Card,
  ListGroup,
  ListRow,
  SectionHeader,
  SegmentedControl,
  Select,
  Slider,
  StatTile,
  StatusPill,
  TextField,
  ToggleSwitch,
} from '../components/ui';
import { useShallow } from 'zustand/react/shallow';
import { useDashboardStore } from '../store/useDashboardStore';

const SWATCHES = [
  { name: 'Canvas', cls: 'bg-canvas', hex: 'var(--ds-canvas)' },
  { name: 'Sidebar', cls: 'bg-sidebar', hex: 'var(--ds-sidebar)' },
  { name: 'Surface', cls: 'bg-surface', hex: 'var(--ds-surface)' },
  { name: 'Subtle', cls: 'bg-surface-subtle', hex: 'var(--ds-surface-subtle)' },
  { name: 'Primary', cls: 'bg-primary', hex: 'var(--ds-primary)' },
  { name: 'Primary Tint', cls: 'bg-primary-tint', hex: 'var(--ds-primary-tint)' },
  { name: 'Green', cls: 'bg-system-green', hex: 'var(--ds-green)' },
  { name: 'Amber', cls: 'bg-system-amber', hex: 'var(--ds-amber)' },
  { name: 'Red', cls: 'bg-system-red', hex: 'var(--ds-red)' },
];

export function DesignSystemPage() {
  const { theme, toggleTheme } = useDashboardStore(
    useShallow((s) => ({ theme: s.theme, toggleTheme: s.toggleTheme })),
  );
  const [sw1, setSw1] = useState(true);
  const [sw2, setSw2] = useState(false);
  const [seg, setSeg] = useState<'cool' | 'auto' | 'heat'>('auto');
  const [slider, setSlider] = useState(68);

  return (
    <div className="space-y-5">
      <Card delayIndex={0} className="space-y-4">
        <SectionHeader
          title="Color Tokens (Light & Dark Cockpit)"
          subtitle="Google Home Material 3 tonal hierarchy shared across every component"
          trailing={
            <Button variant="tonal" size="sm" onClick={toggleTheme}>
              Switch to {theme === 'light' ? 'Dark Cockpit' : 'Light Mode'}
            </Button>
          }
        />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {SWATCHES.map((s) => (
            <div key={s.name} className="space-y-1.5">
              <div className={`h-12 rounded-[14px] border border-border ${s.cls}`} />
              <div className="text-xs font-medium text-on-surface">{s.name}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card delayIndex={1} className="space-y-4">
        <SectionHeader
          title="Buttons, Pills & Toggles"
          subtitle="Imported from app/src/components/ui"
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="tonal">Tonal</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="subtle">Subtle</Button>
          <Button variant="danger">Danger</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <StatusPill tone="success" pulse>Online</StatusPill>
          <StatusPill tone="primary">Cruise</StatusPill>
          <StatusPill tone="warning">Active</StatusPill>
          <StatusPill tone="error">Alert</StatusPill>
          <StatusPill tone="neutral" dot={false}>Standby</StatusPill>
        </div>
        <div className="flex flex-wrap items-center gap-6 pt-2">
          <div className="flex items-center gap-2.5 text-xs font-medium text-muted">
            <span>Switch (Green)</span>
            <ToggleSwitch checked={sw1} onChange={setSw1} tone="green" />
          </div>
          <div className="flex items-center gap-2.5 text-xs font-medium text-muted">
            <span>Switch (Amber)</span>
            <ToggleSwitch checked={sw2} onChange={setSw2} tone="amber" />
          </div>
          <SegmentedControl
            value={seg}
            onChange={setSeg}
            options={[
              { value: 'cool', label: 'Cool' },
              { value: 'auto', label: 'Auto' },
              { value: 'heat', label: 'Heat' },
            ]}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card delayIndex={2} className="space-y-4">
          <SectionHeader title="Inputs, Select & Slider" />
          <div className="flex flex-wrap gap-2.5">
            <TextField defaultValue="https://192.168.1.1:3000" className="flex-1 min-w-[200px]" />
            <Select defaultValue="psk2">
              <option value="none">Open (none)</option>
              <option value="psk2">WPA2-PSK</option>
              <option value="sae-mixed">WPA2/WPA3</option>
            </Select>
          </div>
          <Slider
            label="Cabin Brightness"
            valueText={`${slider}%`}
            min={0}
            max={100}
            value={slider}
            accent="amber"
            onChange={setSlider}
          />
        </Card>

        <Card delayIndex={3} className="space-y-4">
          <SectionHeader title="Metric & Grouped List" />
          <StatTile
            label="Sample Metric"
            value="18,400 ft"
            subtext="248 kt · HDG 274°"
            badge={<StatusPill tone="primary" dot={false}>CRUISE</StatusPill>}
          />
          <ListGroup>
            <ListRow
              title="dashboard-server"
              subtitle="HTTP / WebSocket API · Port 3000"
              trailing={<StatusPill tone="success" dot={false}>Online</StatusPill>}
            />
          </ListGroup>
        </Card>
      </div>
    </div>
  );
}
