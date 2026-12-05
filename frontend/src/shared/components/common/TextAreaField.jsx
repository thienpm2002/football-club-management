import { cn } from '@/shared/lib/utils'

// Ô nhập nhiều dòng. Dùng với react-hook-form: <TextAreaField {...register('description')} />
function TextAreaField({ id, label, hint, error, className, ref, ...props }) {
  const errorId = `${id}-error`

  return (
    <div>
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor={id} className="block text-body-sm font-semibold text-on-surface">
            {label}
          </label>
          {hint && <span className="text-xs text-outline">{hint}</span>}
        </div>
      )}

      <textarea
        id={id}
        ref={ref}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'block w-full resize-none rounded-lg border bg-white px-3.5 py-2.5 text-body-md text-on-surface outline-none transition-all placeholder:text-outline/70 focus:ring-2 focus:ring-primary/20 disabled:opacity-60',
          error ? 'border-destructive focus:border-destructive' : 'border-surface-dim focus:border-primary',
          className,
        )}
        {...props}
      />

      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export default TextAreaField