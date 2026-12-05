import { Clock, MapPin, PlayCircle, VideoOff } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import { MATCH_STATUS, formatMatchTime } from '@/features/event/lib/events'
import { cn } from '@/shared/lib/utils'

function TeamBadge({ team, muted }) {
  return (
    <div
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-sm sm:size-11',
        muted
          ? 'bg-outline-variant text-on-surface'
          : team.isClub
            ? 'bg-primary text-on-primary'
            : 'bg-secondary text-on-secondary',
      )}
    >
      {team.shortName}
    </div>
  )
}

// Ô giữa: tỉ số / VS / "Đã hủy"
function ScoreBox({ match }) {
  if (match.status === 'cancelled') {
    return (
      <div className="shrink-0 rounded-md bg-surface-container px-3 py-1 text-sm font-medium text-outline">Đã hủy</div>
    )
  }

  if (match.score) {
    return (
      <div
        aria-label={`Tỉ số ${match.score.home} - ${match.score.away}`}
        className="shrink-0 rounded-lg bg-surface-container px-4 py-1.5 text-xl font-bold tracking-tight text-on-surface shadow-inner sm:text-2xl"
      >
        {match.score.home} - {match.score.away}
      </div>
    )
  }

  return <div className="shrink-0 rounded-md bg-surface-container px-4 py-1 text-lg font-bold text-outline">VS</div>
}

function VideoSlot({ match, onWatch }) {
  const count = match.videos?.length ?? 0

  if (count > 0) {
    return (
      <Button type="button" size="cta" className="w-full" onClick={() => onWatch(match)}>
        <PlayCircle />
        Xem video trận đấu ({count} video)
      </Button>
    )
  }

  if (match.status === 'cancelled') {
    return <span className="text-sm text-outline">Không thi đấu</span>
  }

  return (
    <span className="flex items-center gap-1.5 text-sm text-outline">
      <VideoOff size={18} />
      Chưa có video
    </span>
  )
}

// match: { id, order, status, startAt, court, home, away, score, videos }
function MatchCard({ match, eventStartAt, onWatchVideo }) {
  const status = MATCH_STATUS[match.status] ?? MATCH_STATUS.scheduled
  const cancelled = match.status === 'cancelled'

  return (
    <article
      className={cn(
        'rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm transition-shadow sm:p-5',
        cancelled ? 'opacity-90' : 'hover:shadow-md',
      )}
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        {/* Thông tin trận */}
        <div className="flex shrink-0 items-center gap-3">
          <span
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-container text-base font-bold',
              cancelled ? 'text-on-surface-variant' : 'text-on-surface',
            )}
          >
            {match.order}
          </span>

          <div>
            <div className="flex items-center gap-2">
              <span className={cn('text-base font-bold', cancelled ? 'text-on-surface-variant' : 'text-on-surface')}>
                Trận {match.order}
              </span>
              <span className={cn('rounded px-2.5 py-0.5 text-xs font-semibold', status.badgeClass)}>{status.label}</span>
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-on-surface-variant sm:text-sm">
              <Clock size={15} className="text-outline" />
              <span>{formatMatchTime(match.startAt, eventStartAt)}</span>
              {match.court && (
                <>
                  <span className="text-outline">•</span>
                  <MapPin size={15} className="text-outline" />
                  <span>{match.court}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Hai đội + tỉ số */}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-3 rounded-lg bg-surface-container-low/60 px-4 py-3 sm:gap-6">
          <div className={cn('flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3', cancelled && 'opacity-70')}>
            <span className="line-clamp-2 text-right text-sm font-semibold text-on-surface sm:text-base">
              {match.home.name}
            </span>
            <TeamBadge team={match.home} muted={cancelled} />
          </div>

          <ScoreBox match={match} />

          <div className={cn('flex min-w-0 flex-1 items-center justify-start gap-2 sm:gap-3', cancelled && 'opacity-70')}>
            <TeamBadge team={match.away} muted={cancelled} />
            <span className="line-clamp-2 text-left text-sm font-semibold text-on-surface sm:text-base">
              {match.away.name}
            </span>
          </div>
        </div>

        {/* Video */}
        <div className="flex shrink-0 items-center justify-start lg:w-64 lg:justify-end">
          <VideoSlot match={match} onWatch={onWatchVideo} />
        </div>
      </div>
    </article>
  )
}

export default MatchCard