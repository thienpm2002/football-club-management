import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, MapPin, Video } from 'lucide-react'
import { buttonVariants } from '@/shared/components/ui/button-variants'
import { ROUTES } from '@/routes/paths'

import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'
import { formatEventDateTime } from '@/features/event/lib/events'
import MatchStatusBadge from './MatchStatusBadge' 
import TeamLogo from '@/shared/components/common/TeamLogo'

function MatchScore({ match }) {
  if (match.status === 'cancelled') {
    return (
      <div className="rounded-lg bg-surface-container px-3 py-2 text-xs font-semibold text-error sm:px-4 sm:text-sm">
        Đã hủy
      </div>
    )
  }

  if (match.teamAScore != null && match.teamBScore != null) {
    return (
      <div
        aria-label={`Tỷ số ${match.teamAName} ${match.teamAScore} - ${match.teamBScore} ${match.teamBName}`}
        className="flex shrink-0 items-center gap-2 rounded-lg bg-surface-container px-3 py-2 text-xl font-bold tracking-tight text-on-surface sm:gap-3 sm:px-5 sm:text-2xl"
      >
        <span className="text-primary">
          {match.teamAScore}
        </span>

        <span className="text-outline">-</span>

        <span>{match.teamBScore}</span>
      </div>
    )
  }

  return (
    <div className="rounded-lg bg-surface-container px-4 py-2 text-lg font-bold text-outline">
      VS
    </div>
  )
}

function MatchCard({
  match,
  onViewDetails,
}) {
  const completed = match.status === 'completed'
  const cancelled = match.status === 'cancelled'

  return (
    <article
      className={cn(
        'rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm transition-shadow sm:p-5',
        cancelled ? 'opacity-85' : 'hover:shadow-md',
      )}
    >
      <div className="flex flex-col gap-4">
        {/* Thời gian và trạng thái */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-on-surface-variant">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={15} className="text-outline" />
              {formatEventDateTime(match.startAt)}
            </span>
          </div>

          <MatchStatusBadge status={match.status} />
        </div>

        {/* Thông tin trận đấu */}
        <div className="flex items-center gap-3 rounded-xl bg-surface-container-low px-3 py-5 sm:gap-5 sm:px-6">
          {/* CLB */}
          <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
            <TeamLogo name={match.teamAName} side="a" className={cn(cancelled && 'opacity-60')} />

            <span className="line-clamp-2 text-xs font-bold text-on-surface sm:text-sm">
              {match.teamAName}
            </span>
          </div>

          {/* Tỷ số */}
          <div className="flex min-w-0 flex-col items-center gap-2">
            <MatchScore match={match} />

            {completed && (
              <span className="text-xs font-medium text-on-surface-variant">Kết quả trận đấu</span>
            )}
          </div>

          {/* Đối thủ */}
          <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
            <TeamLogo name={match.teamBName} side="b" className={cn(cancelled && 'opacity-60')} />

            <span className="line-clamp-2 text-xs font-bold text-on-surface sm:text-sm">
              {match.teamBName}
            </span>
          </div>
        </div>

        {/* Địa điểm và thao tác */}
        <div className="flex flex-col justify-between gap-3 border-t border-surface-dim/50 pt-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-start gap-1.5 text-sm text-on-surface-variant">
            <MapPin size={16} className="mt-0.5 shrink-0 text-outline" />

            <span className="line-clamp-2">
              {match.location}
            </span>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {completed && (
              <Link
                to={ROUTES.MATCH_VIDEOS(match.id)}
                className={buttonVariants({ variant: 'soft', size: 'cta' })}
              >
                <Video size={16} />
                Xem video
              </Link>
            )}

            <Button
              type="button"
              variant="outline"
              size="cta"
              onClick={() => onViewDetails(match.id)}
            >
              Chi tiết trận đấu
              <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}

export default MatchCard
