import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const VARIANTS = {
  primary:   'btn-primary',
  gold:      'btn-gold',
  secondary: 'btn-secondary',
  ghost:     'btn-ghost',
  danger:    'btn-danger',
  outline:   'btn-outline',
};

const SIZES = {
  sm: 'text-xs px-3 py-2 min-h-[36px]',
  md: '',
  lg: 'text-base px-6 py-3.5 min-h-[52px]',
};

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, leftIcon, rightIcon, children, className, disabled, ...rest },
  ref
) {
  const styles = cn(
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size],
    className
  );
  return (
    <button ref={ref} className={styles} disabled={loading || disabled} {...rest}>
      {loading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : leftIcon ? (
        <span className="shrink-0">{leftIcon}</span>
      ) : null}
      <span>{children}</span>
      {rightIcon && !loading ? <span className="shrink-0">{rightIcon}</span> : null}
    </button>
  );
});
