import { cn } from '@/lib/utils';

export function LesediMark({ size = 32, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="12" className="fill-ink-900 dark:fill-parchment-50" />
      <g transform="translate(32 32)" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-gold-400 dark:text-gold-400">
        <circle r="9" fill="currentColor" stroke="none" />
        <line x1="0" y1="-18" x2="0" y2="-13" />
        <line x1="0" y1="13" x2="0" y2="18" />
        <line x1="-18" y1="0" x2="-13" y2="0" />
        <line x1="13" y1="0" x2="18" y2="0" />
        <line x1="-13" y1="-13" x2="-9.5" y2="-9.5" />
        <line x1="9.5" y1="9.5" x2="13" y2="13" />
        <line x1="-13" y1="13" x2="-9.5" y2="9.5" />
        <line x1="9.5" y1="-9.5" x2="13" y2="-13" />
      </g>
    </svg>
  );
}

export function Logo({ stacked = false, size = 32, className, showSubtitle = true }) {
  return (
    <div className={cn(
      stacked ? 'flex flex-col items-center text-center' : 'flex items-center gap-3',
      className
    )}>
      <LesediMark size={size} />
      <div className={cn(stacked && 'mt-2')}>
        <p className="font-display text-xl text-ink-900 dark:text-parchment-50 leading-none tracking-display">
          Lesedi
        </p>
        {showSubtitle && (
          <p className="eyebrow mt-1 text-[10px]">Mahlasedi SSS</p>
        )}
      </div>
    </div>
  );
}
