import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export const Input = forwardRef(function Input(
  { label, error, hint, leftIcon, rightAddon, className, id, ...rest },
  ref
) {
  const inputId = id || `i-${rest.name || Math.random().toString(36).slice(2, 8)}`;
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={inputId} className="label">{label}</label>}
      <div className="relative">
        {leftIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'input',
            leftIcon && 'pl-10',
            rightAddon && 'pr-12',
            error && 'input-error',
            className
          )}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined}
          {...rest}
        />
        {rightAddon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 text-xs">
            {rightAddon}
          </div>
        )}
      </div>
      {error && <p id={`${inputId}-err`} className="text-xs text-danger-600 dark:text-danger-100">{error}</p>}
      {!error && hint && <p id={`${inputId}-hint`} className="text-xs text-ink-400">{hint}</p>}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, id, rows = 4, ...rest },
  ref
) {
  const inputId = id || `t-${rest.name || Math.random().toString(36).slice(2, 8)}`;
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={inputId} className="label">{label}</label>}
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={cn('input min-h-[120px] py-3', error && 'input-error', className)}
        aria-invalid={!!error}
        {...rest}
      />
      {error && <p className="text-xs text-danger-600 dark:text-danger-100">{error}</p>}
      {!error && hint && <p className="text-xs text-ink-400">{hint}</p>}
    </div>
  );
});

export const Select = forwardRef(function Select(
  { label, error, hint, children, className, id, ...rest },
  ref
) {
  const inputId = id || `s-${rest.name || Math.random().toString(36).slice(2, 8)}`;
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={inputId} className="label">{label}</label>}
      <select
        ref={ref}
        id={inputId}
        className={cn('input pr-10 appearance-none bg-no-repeat bg-[right_1rem_center]',
          'bg-[url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23475067%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27><polyline points=%276 9 12 15 18 9%27/></svg>")]',
          error && 'input-error',
          className
        )}
        aria-invalid={!!error}
        {...rest}
      >
        {children}
      </select>
      {error && <p className="text-xs text-danger-600 dark:text-danger-100">{error}</p>}
      {!error && hint && <p className="text-xs text-ink-400">{hint}</p>}
    </div>
  );
});
