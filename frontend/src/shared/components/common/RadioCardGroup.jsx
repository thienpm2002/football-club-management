import { cn } from '@/shared/lib/utils'

// Nhóm lựa chọn dạng thẻ (radio gốc, dùng được bàn phím). options: [{ value, label, description?, danger? }]
function RadioCardGroup({ legend, name, options, value, onChange, disabled }) {
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="mb-2 text-body-sm font-semibold text-on-surface">{legend}</legend>

      {options.map((option) => {
        const checked = option.value === value

        return (
          <label
            key={option.value}
            className={cn(
              'flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary/30',
              checked
                ? option.danger
                  ? 'border-error bg-error-container/30'
                  : 'border-primary bg-primary-soft/60'
                : 'border-surface-dim hover:bg-surface-container-low',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            <span className="min-w-0">
              <span className={cn('block text-body-md font-semibold', option.danger ? 'text-error' : 'text-on-surface')}>
                {option.label}
              </span>
              {option.description && (
                <span className="mt-0.5 block text-body-sm text-on-surface-variant">{option.description}</span>
              )}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}

export default RadioCardGroup