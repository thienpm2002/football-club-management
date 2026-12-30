import { MATCH_STATUS } from '@/features/event/lib/matches'
import { cn } from '@/shared/lib/utils'

function MatchStatusBadge({ status }) {
  const meta = MATCH_STATUS[status]
  if (!meta) return null

  return (
    <span className={cn('inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold', meta.className)}>
      {meta.label}
    </span>
  )
}

export default MatchStatusBadge