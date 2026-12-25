import React from 'react';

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
