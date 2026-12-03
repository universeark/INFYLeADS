import React, { createContext, useContext, useEffect } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Loader2, X } from 'lucide-react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type BentoVariant = 'glass' | 'blue' | 'graphite' | 'pink' | 'copper' | 'green' | 'lime';

const BENTO_GRADIENTS: Record<
  Exclude<BentoVariant, 'glass'>,
  { top: string; base: string; bottom: string; core: string; darkText?: boolean }
> = {
  blue: { top: '#b9a6ff', base: '#2e43ff', bottom: '#6d7dff', core: '#05082a' },
  graphite: { top: '#9a9aa8', base: '#3a3a44', bottom: '#55555f', core: '#060608' },
  pink: { top: '#ffb3d6', base: '#ff2a85', bottom: '#ff6aa8', core: '#3a031c' },
  copper: { top: '#f6bf96', base: '#c2683a', bottom: '#dc8a5c', core: '#1d0b05' },
  green: { top: '#a6e8c8', base: '#36956f', bottom: '#58b58c', core: '#061d15' },
  lime: { top: '#f4ffb8', base: '#a3c400', bottom: '#c9e03a', core: '#121700', darkText: true },
};

export const BentoCard: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { variant?: BentoVariant }
> = ({ variant = 'glass', className, children, ...props }) => {
  if (variant === 'glass') {
    return (
      <div
        className={cn(
          'relative rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-xl transition-all hover:border-[var(--border-strong)]',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }

  const g = BENTO_GRADIENTS[variant];
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[28px] transition-all',
        g.darkText
          ? 'text-[#0b0b0c] [--text-primary:#0b0b0c] [--text-secondary:rgba(11,11,12,0.72)] [--text-muted:rgba(11,11,12,0.58)]'
          : 'text-white [--text-primary:#ffffff] [--text-secondary:rgba(255,255,255,0.82)] [--text-muted:rgba(255,255,255,0.68)] [--border-subtle:rgba(255,255,255,0.18)] [--bg-elevated:rgba(255,255,255,0.1)] [--bg-surface:rgba(255,255,255,0.08)] [--bg-hover:rgba(255,255,255,0.15)]',
        className
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(180deg, ${g.top} 0%, ${g.base} 36%, ${g.base} 74%, ${g.bottom} 100%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[10%] right-[10%] top-[16%] -bottom-[6%] rounded-[90px] blur-[60px]"
        style={{ background: g.core }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit]"
        style={{
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 0 0 1px rgba(255,255,255,0.08)',
        }}
      />
      <div className="relative z-[2] h-full">{children}</div>
    </div>
  );
};

export const Card: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { variant?: BentoVariant }
> = ({ variant = 'glass', className, children, ...props }) => (
  <BentoCard variant={variant} className={className} {...props}>
    {children}
  </BentoCard>
);

type BadgeVariant = 'default' | 'accent' | 'success' | 'warning' | 'danger';

export const Badge: React.FC<{
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}> = ({ variant = 'default', className, children }) => {
  const styles: Record<BadgeVariant, string> = {
    default:
      'bg-slate-900/5 text-slate-800 border-slate-300/70 dark:bg-black/45 dark:text-white/90 dark:border-white/15',
    accent: 'bg-[#E8FF1F] text-[#0b0b0c] border-transparent font-semibold',
    success:
      'bg-emerald-500/15 text-emerald-800 border-emerald-600/30 dark:bg-emerald-500/20 dark:text-[#E8FF1F] dark:border-emerald-400/30',
    warning:
      'bg-amber-500/15 text-amber-800 border-amber-600/30 dark:bg-amber-500/20 dark:text-[#FFB37A] dark:border-amber-400/30',
    danger:
      'bg-rose-500/15 text-rose-800 border-rose-600/30 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-400/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold leading-tight',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  ...props
}) => {
  const variants = {
    primary:
      'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-fg)] font-semibold shadow-sm',
    secondary:
      'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)]',
    ghost:
      'hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white',
  };
  const sizes = {
    sm: 'min-h-11 sm:min-h-0 sm:h-8 px-3.5 text-xs rounded-[14px]',
    md: 'min-h-11 sm:min-h-0 sm:h-9 px-4 text-xs font-semibold rounded-[14px]',
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-app)]',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
};

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className,
  ...props
}) => (
  <input
    className={cn(
      'w-full min-h-11 sm:min-h-9 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40',
      className
    )}
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className,
  children,
  ...props
}) => (
  <select
    className={cn(
      'min-h-11 sm:min-h-9 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors focus:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40',
      className
    )}
    {...props}
  >
    {children}
  </select>
);

export const StatCard: React.FC<{
  index?: string;
  label: string;
  value: React.ReactNode;
  sublabel?: string;
  icon: React.ReactNode;
  variant?: BentoVariant;
}> = ({ index, label, value, sublabel, icon, variant = 'glass' }) => (
  <BentoCard variant={variant} className="p-5">
    <div className="flex items-start justify-between">
      <div>
        <div className="flex items-center gap-2">
          {index && <span className="mono-eyebrow">{index}</span>}
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            {label}
          </p>
        </div>
        <p className="mt-2 text-3xl font-extralight tracking-[-0.04em] text-[var(--text-primary)] tabular-nums">
          {value}
        </p>
        {sublabel && <p className="mt-1 text-xs text-[var(--text-muted)]">{sublabel}</p>}
      </div>
      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-black/30 text-[var(--accent-primary)]">
        {icon}
      </div>
    </div>
  </BentoCard>
);

export const PageTitle: React.FC<{
  title: string;
  accent?: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, accent, subtitle, badge, actions }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="text-[28px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
          {title}{' '}
          {accent && (
            <span className="font-medium text-[var(--text-muted)] text-[18px] tracking-[-0.01em] ml-1">
              {accent}
            </span>
          )}
        </h1>
        {badge}
      </div>
      {subtitle && <p className="mt-1 text-xs text-[var(--text-secondary)]">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </div>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-10 text-center">
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
      {icon}
    </div>
    <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
    <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div
    className={cn('animate-pulse rounded-xl bg-[var(--bg-elevated)]', className)}
    aria-hidden="true"
  />
);

/* Segmented Pill Control (.seg from FinanceBento) */
interface TabsContextValue {
  value: string;
  onChange: (val: string) => void;
}
const TabsCtx = createContext<TabsContextValue | null>(null);

export const Tabs: React.FC<{
  value: string;
  onChange: (val: string) => void;
  className?: string;
  children: React.ReactNode;
}> = ({ value, onChange, className, children }) => (
  <TabsCtx.Provider value={{ value, onChange }}>
    <div
      role="tablist"
      className={cn(
        'inline-flex rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-[3px] gap-[2px]',
        className
      )}
    >
      {children}
    </div>
  </TabsCtx.Provider>
);

export const Tab: React.FC<{
  value: string;
  className?: string;
  children: React.ReactNode;
}> = ({ value, className, children }) => {
  const ctx = useContext(TabsCtx);
  if (!ctx) throw new Error('Tab must be used within Tabs');
  const active = ctx.value === value;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={() => ctx.onChange(value)}
      className={cn(
        'flex items-center justify-center gap-1.5 rounded-[11px] px-3 py-1 text-xs font-semibold transition-all cursor-pointer min-h-9 sm:min-h-7',
        active
          ? 'bg-white text-[#0b0b0c] shadow-sm'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
        className
      )}
    >
      {children}
    </button>
  );
};

/* Accessible Modal & Drawer */
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  className?: string;
  children: React.ReactNode;
}> = ({ open, onClose, ariaLabel, className, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm pt-24 px-4 animate-[var(--animate-fade-in)]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div
        className={cn(
          'w-full max-w-lg overflow-hidden rounded-[24px] border border-[var(--border-strong)] bg-[#0e0e12] text-white shadow-2xl animate-[var(--animate-slide-up)]',
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm animate-[var(--animate-fade-in)]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[#0a0a0d] text-white p-6 shadow-2xl overflow-y-auto animate-[var(--animate-slide-in-right)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 className="text-base font-semibold text-white">{title}</h2>
            {subtitle && <p className="text-xs text-white/60">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 items-center justify-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
};
