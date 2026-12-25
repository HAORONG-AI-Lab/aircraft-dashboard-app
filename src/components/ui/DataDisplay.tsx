import React from 'react';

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
