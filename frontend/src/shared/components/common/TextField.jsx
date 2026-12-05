import { cn } from '@/shared/lib/utils'

// Dùng với react-hook-form: <TextField {...register('email')} ... />
// required: hiện dấu * đỏ | hint: chữ nhỏ bên phải label | helper: gợi ý dưới ô nhập (ẩn khi có lỗi)
function TextField({
  id,
  label,
  required,
  hint,
  helper,
  icon: LeadingIcon,
  error,
  endAdornment,
  className,
  ref,
  ...props
}) {
  const errorId = `${id}-error`
  const helperId = `${id}-hint`
  const describedBy = error ? errorId : helper ? helperId : undefined

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-body-sm font-semibold text-on-surface">
          {label}
          {required && <span className="text-error"> *</span>}
        </label>
        {hint && <span className="text-xs text-outline">{hint}</span>}
      </div>

      <div className="relative">
        {LeadingIcon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-outline">
            <LeadingIcon size={18} />
          </div>
        )}

        <input
          id={id}
          ref={ref}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={cn(
            'block w-full rounded-lg border bg-white py-2.5 pr-4 text-body-md text-on-surface outline-none transition-all placeholder:text-outline/70 focus:ring-2 focus:ring-primary/20 disabled:opacity-60',
            LeadingIcon ? 'pl-10' : 'pl-3.5',
            endAdornment && 'pr-11',
            error ? 'border-destructive focus:border-destructive' : 'border-surface-dim focus:border-primary',
            className,
          )}
          {...props}
        />

        {endAdornment && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3.5">{endAdornment}</div>
        )}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      ) : (
        helper && (
          <p id={helperId} className="mt-1.5 text-xs text-outline">
            {helper}
          </p>
        )
      )}
    </div>
  )
}

export default TextField