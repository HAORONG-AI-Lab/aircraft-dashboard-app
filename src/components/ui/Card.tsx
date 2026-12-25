import React from 'react';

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
