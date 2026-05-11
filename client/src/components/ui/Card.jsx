import { cn } from '@/lib/utils';

export function Card({ children, className, padded = true, ...rest }) {
  return (
    <div className={cn('card', padded && 'p-6', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, eyebrow, action, className }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 mb-5', className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        {title && <h2 className="font-display text-xl text-ink-900 dark:text-parchment-50">{title}</h2>}
        {subtitle && <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

const BADGE_VARIANTS = {
  success: 'badge-success',
  warning: 'badge-warning',
  danger:  'badge-danger',
  neutral: 'badge-neutral',
  gold:    'badge-gold',
};

export function Badge({ children, variant = 'neutral', icon, className }) {
  return (
    <span className={cn('badge', BADGE_VARIANTS[variant], className)}>
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const map = {
    PENDING:    { v: 'warning', t: 'Pending' },
    APPROVED:   { v: 'success', t: 'Approved' },
    REJECTED:   { v: 'danger',  t: 'Rejected' },
    PAID:       { v: 'success', t: 'Paid' },
    FAILED:     { v: 'danger',  t: 'Failed' },
    REFUNDED:   { v: 'neutral', t: 'Refunded' },
    ACTIVE:     { v: 'success', t: 'Active' },
    INACTIVE:   { v: 'neutral', t: 'Inactive' },
    GRADUATED:  { v: 'gold',    t: 'Graduated' },
    TRANSFERRED:{ v: 'neutral', t: 'Transferred' },
    OPEN:       { v: 'success', t: 'Open' },
    CLOSED:     { v: 'warning', t: 'Closed' },
    COMPLETED:  { v: 'gold',    t: 'Completed' },
    CANCELLED:  { v: 'danger',  t: 'Cancelled' },
    PRESENT:    { v: 'success', t: 'Present' },
    ABSENT:     { v: 'danger',  t: 'Absent' },
  };
  const b = map[status] || { v: 'neutral', t: status };
  return <Badge variant={b.v}>{b.t}</Badge>;
}

export function EmptyState({ icon, title, description, action, className }) {
  return (
    <div className={cn('text-center py-16 px-6', className)}>
      {icon && (
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-parchment-200 text-ink-500 dark:bg-ink-700 dark:text-parchment-200">
          {icon}
        </div>
      )}
      {title && <h3 className="font-display text-xl text-ink-900 dark:text-parchment-50 mb-2">{title}</h3>}
      {description && (
        <p className="text-sm text-ink-500 dark:text-ink-300 max-w-md mx-auto text-pretty mb-6">{description}</p>
      )}
      {action}
    </div>
  );
}

export function Skeleton({ className }) {
  return (
    <div
      className={cn(
        'rounded-md bg-gradient-to-r from-parchment-200 via-parchment-100 to-parchment-200',
        'dark:from-ink-700 dark:via-ink-800 dark:to-ink-700',
        'bg-[length:200%_100%] animate-shimmer',
        className
      )}
    />
  );
}

export function StatCard({ icon, label, value, trend, accent = 'gold', className }) {
  const accentClasses = {
    gold:    'before:bg-gold-400',
    success: 'before:bg-success-500',
    danger:  'before:bg-danger-500',
    ink:     'before:bg-ink-700 dark:before:bg-parchment-200',
  };
  return (
    <div className={cn(
      'stat-card relative',
      'before:absolute before:left-0 before:top-0 before:h-full before:w-1 before:rounded-l-xl',
      accentClasses[accent],
      className
    )}>
      <div className="flex items-start justify-between mb-3">
        <span className="eyebrow">{label}</span>
        {icon && (
          <span className="text-ink-400 dark:text-ink-300 shrink-0">{icon}</span>
        )}
      </div>
      <div className="font-display text-3xl text-ink-900 dark:text-parchment-50 tabular leading-none">
        {value}
      </div>
      {trend && <p className="text-xs text-ink-400 mt-3">{trend}</p>}
    </div>
  );
}
