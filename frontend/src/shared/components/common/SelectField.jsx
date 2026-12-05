import { ChevronDown } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

// Ô chọn (select gốc, có style theo design system).
// options: [{ value, label }] | hideLabel: ẩn label nhưng vẫn giữ cho trình đọc màn hình.
function SelectField({ id, label, hideLabel = false, options, error, className, ref, ...props }) {
  const errorId = `${id}-error`

  return (
    <div>
      {label && (
        <label htmlFor={id} className={cn('mb-1.5 block text-body-sm font-semibold text-on-surface', hideLabel && 'sr-only')}>
          {label}
        </label>
      )}

      <div className="relative">
        <select
          id={id}
          ref={ref}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'block w-full cursor-pointer appearance-none rounded-lg border bg-white py-2.5 pr-9 pl-3.5 text-body-md text-on-surface outline-none transition-all focus:ring-2 focus:ring-primary/20 disabled:opacity-60',
            error ? 'border-destructive focus:border-destructive' : 'border-surface-dim focus:border-primary',
            className,
          )}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-outline" />
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export default SelectField