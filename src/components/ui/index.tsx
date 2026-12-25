import React from 'react';
import { X } from 'lucide-react';

/* =====================================================================
 * Aircraft OS — Reusable Google Home (Material 3) UI Component Library
 * ===================================================================== */

// --- Card ---
interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: 'surface' | 'subtle' | 'primary' | 'warning' | 'success' | 'error';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  delayIndex?: number;
}

const CARD_TONES = {
  surface: 'bg-surface text-on-surface shadow-[var(--ds-shadow-card)]',
  subtle: 'bg-surface-subtle text-on-surface',
  primary: 'bg-primary-tint text-on-primary-tint',
  warning: 'bg-warning-bg text-on-warning-bg',
  success: 'bg-success-bg text-on-success-bg',
  error: 'bg-error-bg text-on-error-bg',
};

const CARD_PAD = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  tone = 'surface',
  padding = 'md',
  delayIndex,
  className = '',
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`rounded-[24px] transition-colors duration-200 ${CARD_TONES[tone]} ${CARD_PAD[padding]} ${
        delayIndex !== undefined ? 'animate-card-enter' : ''
      } ${className}`}
      style={delayIndex !== undefined ? { animationDelay: `${delayIndex * 35}ms`, ...style } : style}
      {...rest}
    >
      {children}
    </div>
  );
}

// --- StatusPill ---
export type PillTone = 'success' | 'primary' | 'warning' | 'error' | 'neutral';

const PILL_STYLES: Record<PillTone, { wrap: string; dot: string }> = {
  success: { wrap: 'bg-success-bg text-on-success-bg', dot: 'bg-system-green' },
  primary: { wrap: 'bg-primary-tint text-on-primary-tint', dot: 'bg-primary' },
  warning: { wrap: 'bg-warning-bg text-on-warning-bg', dot: 'bg-system-amber' },
  error: { wrap: 'bg-error-bg text-on-error-bg', dot: 'bg-system-red' },
  neutral: { wrap: 'bg-surface-subtle text-muted', dot: 'bg-muted' },
};

export function StatusPill({
  tone = 'success',
  dot = true,
  pulse = false,
  children,
  className = '',
}: {
  tone?: PillTone;
  dot?: boolean;
  pulse?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const s = PILL_STYLES[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none whitespace-nowrap transition-colors duration-150 ${s.wrap} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${s.dot} ${pulse ? 'animate-pulse-dot' : ''}`} />}
      {children}
    </span>
  );
}

// --- Button ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'tonal' | 'secondary' | 'subtle' | 'danger';
  size?: 'sm' | 'md';
}

const BTN_VARIANTS = {
  primary: 'bg-primary text-on-primary hover:opacity-90',
  tonal: 'bg-primary-tint text-on-primary-tint hover:brightness-95',
  secondary: 'bg-surface text-on-surface border border-border hover:bg-surface-subtle',
  subtle: 'bg-surface-subtle text-on-surface hover:bg-border/70',
  danger: 'bg-error-bg text-on-error-bg hover:brightness-95',
};

const BTN_SIZES = {
  sm: 'px-3.5 py-1.5 text-xs gap-1.5',
  md: 'px-5 py-2.5 text-sm gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-full font-semibold transition-all duration-150 active:scale-[0.96] disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${BTN_VARIANTS[variant]} ${BTN_SIZES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

// --- IconButton ---
export function IconButton({
  className = '',
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-on-surface shadow-[var(--ds-shadow-card)] transition-all duration-150 hover:bg-surface-subtle active:scale-[0.92] cursor-pointer ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

// --- ToggleSwitch (Material 3 / Google Home smooth spring switch) ---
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

// --- SegmentedControl (Pill Tabs with smooth highlight) ---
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

// --- Slider ---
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

// --- StatTile ---
export function StatTile({
  label,
  value,
  subtext,
  badge,
  icon,
  size = 'default',
  delayIndex,
}: {
  label: string;
  value: string;
  subtext?: string;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
  size?: 'default' | 'compact';
  delayIndex?: number;
}) {
  if (size === 'compact') {
    return (
      <div className="rounded-[16px] bg-surface-subtle p-3 transition-colors duration-150">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-muted">{label}</span>
          {badge ?? icon}
        </div>
        <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-on-surface">
          {value}
        </div>
        {subtext && <div className="mt-0.5 font-mono text-[11px] tabular-nums text-muted">{subtext}</div>}
      </div>
    );
  }

  return (
    <Card delayIndex={delayIndex} className="flex h-full flex-col justify-between gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">{label}</span>
        {badge ?? icon}
      </div>
      <div className="space-y-1">
        <div className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-on-surface">
          {value}
        </div>
        {subtext && <div className="font-mono text-xs tabular-nums text-muted">{subtext}</div>}
      </div>
    </Card>
  );
}

// --- ListGroup & ListRow ---
export function ListGroup({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-[18px] bg-surface-subtle divide-y divide-border ${className}`}>
      {children}
    </div>
  );
}

export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  className = '',
}: {
  leading?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between gap-4 px-4 py-3 ${className}`}>
      <div className="flex min-w-0 items-center gap-3">
        {leading}
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium text-on-surface">{title}</div>
          {subtitle && <div className="truncate text-xs text-muted">{subtitle}</div>}
        </div>
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </div>
  );
}

// --- SectionHeader ---
export function SectionHeader({
  title,
  subtitle,
  trailing,
  size = 'md',
  className = '',
}: {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 ${className}`}>
      <div>
        <h2
          className={`tracking-tight text-on-surface ${
            size === 'sm' ? 'text-sm font-semibold' : 'text-[18px] font-semibold'
          }`}
        >
          {title}
        </h2>
        {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
      </div>
      {trailing}
    </div>
  );
}

// --- DataTable ---
export interface DataTableColumn<T> {
  key: string;
  header: string;
  mono?: boolean;
  className?: string;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyText = 'No records available.',
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  emptyText?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border bg-surface-subtle text-xs font-semibold text-muted">
            {columns.map((col) => (
              <th key={col.key} scope="col" className={`px-5 py-2.5 whitespace-nowrap ${col.className ?? ''}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border text-xs">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-5 py-6 text-center text-muted">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)} className="transition-colors hover:bg-surface-subtle/60">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-5 py-2.5 ${col.mono ? 'font-mono tabular-nums' : ''} ${col.className ?? ''}`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

// --- TextField ---
export function TextField({
  surface = 'subtle',
  className = '',
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { surface?: 'subtle' | 'surface' }) {
  const bg = surface === 'surface' ? 'bg-surface' : 'bg-surface-subtle';
  return (
    <input
      className={`rounded-full ${bg} px-4 py-2 font-mono text-xs text-on-surface placeholder:text-muted/70 outline-none ring-0 transition focus:ring-2 focus:ring-primary disabled:opacity-55 ${className}`}
      {...rest}
    />
  );
}

// --- Select ---
export function Select({
  surface = 'subtle',
  className = '',
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & { surface?: 'subtle' | 'surface' }) {
  const bg = surface === 'surface' ? 'bg-surface' : 'bg-surface-subtle';
  return (
    <select
      className={`rounded-full ${bg} px-3.5 py-2 font-mono text-xs text-on-surface outline-none ring-0 transition focus:ring-2 focus:ring-primary cursor-pointer disabled:opacity-55 ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
}

// --- Modal ---
export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-sm rounded-[28px] bg-surface p-6 text-on-surface shadow-[var(--ds-shadow-elevated)]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-subtle text-muted hover:text-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
