import React from 'react';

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
