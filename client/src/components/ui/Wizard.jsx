import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export function WizardSteps({ steps, current }) {
  return (
    <ol className="flex items-center justify-between gap-2 mb-8">
      {steps.map((step, idx) => {
        const isDone = idx < current;
        const isActive = idx === current;
        return (
          <li key={step.label} className="flex-1 flex items-center gap-3">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div className={cn(
                'h-9 w-9 rounded-full border-2 flex items-center justify-center font-display text-sm transition-colors',
                isDone && 'bg-gold-400 border-gold-400 text-ink-900',
                isActive && 'bg-ink-900 border-ink-900 text-parchment-50 dark:bg-gold-400 dark:border-gold-400 dark:text-ink-900',
                !isDone && !isActive && 'bg-transparent border-ink-200 dark:border-ink-700 text-ink-400'
              )}>
                {isDone ? <Check size={16} strokeWidth={3} /> : idx + 1}
              </div>
              <span className={cn(
                'text-[11px] font-medium uppercase tracking-eyebrow whitespace-nowrap text-center',
                isActive ? 'text-ink-900 dark:text-parchment-50' : 'text-ink-400'
              )}>
                {step.label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div className={cn(
                'flex-1 h-[2px] -mt-6 transition-colors',
                isDone ? 'bg-gold-400' : 'bg-ink-100 dark:bg-ink-700'
              )} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
