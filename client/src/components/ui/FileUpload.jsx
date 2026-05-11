import { useState, useRef } from 'react';
import { Upload, FileText, X, Camera, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const ACCEPT_DEFAULT = 'application/pdf,image/png,image/jpeg,image/jpg';
const MAX_BYTES = 5 * 1024 * 1024;

export function FileUpload({
  label,
  hint,
  error,
  value,
  onChange,
  accept = ACCEPT_DEFAULT,
  required,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [localError, setLocalError] = useState(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const validateAndSet = (file) => {
    setLocalError(null);
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setLocalError('File too large (max 5MB).');
      return;
    }
    const okType = accept.split(',').some((t) => {
      t = t.trim();
      if (t.endsWith('*')) return file.type.startsWith(t.slice(0, -1));
      return file.type === t;
    });
    if (!okType) {
      setLocalError('Unsupported file type. Use PDF, PNG, or JPG.');
      return;
    }
    onChange?.(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const f = e.dataTransfer.files?.[0];
    validateAndSet(f);
  };

  const displayedError = error || localError;

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="label">
          {label}
          {required && <span className="text-danger-500 ml-0.5">*</span>}
        </label>
      )}
      {value ? (
        <div className={cn(
          'flex items-center gap-3 px-4 py-3 rounded-lg',
          'bg-success-50 dark:bg-success-700/20 border border-success-100 dark:border-success-700/40'
        )}>
          <CheckCircle2 size={20} className="text-success-500 dark:text-success-100 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-ink-900 dark:text-parchment-50 truncate">{value.name}</p>
            <p className="text-xs text-ink-500 dark:text-ink-300 tabular">
              {(value.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange?.(null)}
            className="p-1 rounded-md text-ink-400 hover:text-danger-500 transition-colors"
            aria-label="Remove file"
          >
            <X size={18} />
          </button>
        </div>
      ) : (
        <div
          onDrop={onDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          className={cn(
            'border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer',
            isDragOver
              ? 'border-gold-400 bg-gold-50 dark:bg-gold-400/10'
              : displayedError
                ? 'border-danger-500 bg-danger-50/50 dark:bg-danger-500/10'
                : 'border-ink-200 dark:border-ink-700 hover:border-gold-400 hover:bg-parchment-50 dark:hover:bg-ink-800/50'
          )}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={28} className="mx-auto text-ink-400 mb-3" />
          <p className="text-sm font-medium text-ink-900 dark:text-parchment-50 mb-1">
            Drop your file here, or <span className="text-gold-500 underline underline-offset-2">browse</span>
          </p>
          <p className="text-xs text-ink-400 mb-3">PDF, PNG, or JPG. Max 5MB.</p>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); cameraInputRef.current?.click(); }}
            className="md:hidden inline-flex items-center gap-1.5 text-xs text-gold-500 hover:text-gold-600"
          >
            <Camera size={14} /> Use camera
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => validateAndSet(e.target.files?.[0])}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => validateAndSet(e.target.files?.[0])}
          />
        </div>
      )}
      {displayedError && <p className="text-xs text-danger-600 dark:text-danger-100">{displayedError}</p>}
      {!displayedError && hint && <p className="text-xs text-ink-400">{hint}</p>}
    </div>
  );
}
