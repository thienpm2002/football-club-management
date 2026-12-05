import { EVENT_STATUS } from '@/features/event/lib/events'
import { cn } from '@/shared/lib/utils'

// Dùng trên nền ảnh (thẻ sự kiện, banner chi tiết).
const STYLES = {
  upcoming: { box: 'bg-white/95 text-primary', dot: 'bg-primary animate-pulse' },
  ongoing: { box: 'bg-primary text-on-primary', dot: 'bg-primary-fixed animate-pulse' },
  completed: { box: 'bg-white/90 text-on-surface-variant' },
  cancelled: { box: 'bg-white/90 text-error' },
}

function EventStatusBadge({ status, className }) {
  const meta = EVENT_STATUS[status]
  if (!meta) return null

  const style = STYLES[status]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm',
        style.box,
        className,
      )}
    >
      {style.dot && <span className={cn('size-1.5 rounded-full', style.dot)} />}
      {meta.label}
    </span>
  )
}

export default EventStatusBadge