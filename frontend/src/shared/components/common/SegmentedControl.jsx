import { cn } from '@/shared/lib/utils'

// Nhóm nút chọn một giá trị (tab lọc). options: [{ value, label, icon?, count? }]
function SegmentedControl({ options, value, onChange, label, className }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex items-center gap-1 overflow-x-auto rounded-lg bg-surface-container-low p-1', className)}
    >
      {options.map((option) => {
        const active = option.value === value
        const OptionIcon = option.icon

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-body-sm transition-all',
              active
                ? 'bg-primary font-semibold text-on-primary shadow-sm'
                : 'font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
            )}
          >
            {OptionIcon && <OptionIcon size={16} />}
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-label-sm leading-none',
                  active ? 'bg-primary-container text-on-primary' : 'bg-surface-container text-on-surface-variant',
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default SegmentedControl