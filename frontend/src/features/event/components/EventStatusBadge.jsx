import { EVENT_STATUS } from '@/features/event/lib/events'
import useEventDisplayStatus from '@/features/event/hooks/useEventDisplayStatus'
import { cn } from '@/shared/lib/utils'

const STYLES = {
  upcoming: { box: 'bg-blue-100 text-blue-700' },
  ongoing: { box: 'bg-amber-100 text-amber-800', dot: 'bg-amber-600 animate-pulse' },
  completed: { box: 'bg-green-100 text-green-700' },
  cancelled: { box: 'bg-red-100 text-red-700' },
}

function EventStatusBadge({ event, className }) {
  const status = useEventDisplayStatus(event)
  const meta = EVENT_STATUS[status]

  if (!meta) return null

  const style = STYLES[status]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold',
        style.box,
        className,
      )}
    >
      {style.dot && (
        <span className={cn('size-1.5 rounded-full', style.dot)} />
      )}

      {meta.label}
    </span>
  )
}

export default EventStatusBadge
