import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

const SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-6xl',
};

export function Modal({ open, onClose, title, subtitle, children, size = 'md', footer, hideClose = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-ink-950/55 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative w-full mx-2 sm:mx-4',
          'bg-white dark:bg-ink-800',
          'border border-ink-100 dark:border-ink-700',
          'rounded-t-2xl sm:rounded-2xl shadow-card-hover',
          'max-h-[92vh] flex flex-col',
          'animate-slide-up sm:animate-scale-in',
          SIZES[size]
        )}
      >
        {(title || !hideClose) && (
          <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-ink-100 dark:border-ink-700">
            <div>
              {title && (
                <h3 className="font-display text-xl text-ink-900 dark:text-parchment-50">{title}</h3>
              )}
              {subtitle && (
                <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">{subtitle}</p>
              )}
            </div>
            {!hideClose && (
              <button
                onClick={onClose}
                className="shrink-0 -m-2 p-2 rounded-md text-ink-400 hover:text-ink-700 dark:hover:text-parchment-100 transition-colors"
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            )}
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="px-6 py-4 border-t border-ink-100 dark:border-ink-700 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pb-safe">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export function BottomSheet({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-ink-950/55 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full bg-white dark:bg-ink-800 rounded-t-3xl shadow-card-hover max-h-[90vh] flex flex-col animate-slide-up pb-safe"
      >
        <div className="flex justify-center pt-3 pb-2">
          <span className="block h-1 w-10 rounded-full bg-ink-200 dark:bg-ink-600" />
        </div>
        {title && (
          <div className="px-6 pt-2 pb-4 border-b border-ink-100 dark:border-ink-700">
            <h3 className="font-display text-xl text-ink-900 dark:text-parchment-50">{title}</h3>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="px-6 py-4 border-t border-ink-100 dark:border-ink-700">{footer}</div>
        )}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({ open, onCancel, onConfirm, title, message, confirmLabel = 'Confirm', confirmVariant = 'primary', loading = false }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button variant={confirmVariant} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <p className="text-sm text-ink-700 dark:text-parchment-200 text-pretty">{message}</p>
    </Modal>
  );
}
