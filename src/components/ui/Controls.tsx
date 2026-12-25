import React from 'react';

export function ToggleSwitch({
  checked,
  onChange,
  tone = 'green',
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  tone?: 'green' | 'amber' | 'primary';
  disabled?: boolean;
  label?: string;
}) {
  const onBg =
    tone === 'amber' ? 'bg-system-amber' : tone === 'primary' ? 'bg-primary' : 'bg-system-green';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 active:scale-[0.95] disabled:opacity-40 ${
        checked ? onBg : 'bg-border'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ds-ease-spring)] ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  fullWidth = false,
  mono = false,
  bg = 'subtle',
}: {
  options: { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (val: T) => void;
  fullWidth?: boolean;
  mono?: boolean;
  bg?: 'subtle' | 'surface';
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 rounded-full p-1 ${
        bg === 'surface' ? 'bg-surface' : 'bg-surface-subtle'
      } ${fullWidth ? 'w-full' : ''}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.96] cursor-pointer ${
              fullWidth ? 'flex-1' : ''
            } ${mono ? 'font-mono' : ''} ${
              active
                ? 'bg-primary-tint text-on-primary-tint shadow-xs'
                : 'text-muted hover:text-on-surface'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Slider({
  label,
  valueText,
  min,
  max,
  step = 1,
  value,
  onChange,
  accent = 'primary',
}: {
  label: string;
  valueText: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (val: number) => void;
  accent?: 'primary' | 'amber' | 'green';
}) {
  const accentColor =
    accent === 'amber' ? 'var(--ds-amber)' : accent === 'green' ? 'var(--ds-green)' : 'var(--ds-primary)';
  return (
    <label className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-muted">{label}</span>
        <span className="font-mono tabular-nums font-semibold text-on-surface">{valueText}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="ds-slider"
        style={{ '--slider-accent': accentColor } as React.CSSProperties}
      />
    </label>
  );
}
