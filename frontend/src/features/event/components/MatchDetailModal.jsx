import {
  CalendarDays,
  MapPin,
  Trophy,
  RefreshCw,
  CircleDot,
} from 'lucide-react'

import Modal from '@/shared/components/common/Modal'
import EmptyState from '@/shared/components/common/EmptyState'

import { Button } from '@/shared/components/ui/button'

import useMatch from '@/features/event/hooks/useMatch'
import { formatEventDateTime } from '@/features/event/lib/events'
import MatchStatusBadge from './MatchStatusBadge'
import TeamLogo from '@/shared/components/common/TeamLogo'

function DetailItem({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary">
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-on-surface-variant">
          {label}
        </p>

        <div className="mt-0.5 text-sm font-semibold text-on-surface">
          {children}
        </div>
      </div>
    </div>
  )
}

function MatchDetailModal({
  matchId,
  event,
  onClose,
}) {
  const open = Boolean(matchId)

  const {
    match,
    isLoading,
    error,
    reload,
  } = useMatch(matchId)

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Chi tiết trận đấu"
      description={event?.name ?? event?.title}
    >
      {isLoading && (
        <div
          aria-busy="true"
          className="space-y-5"
        >
          <div className="h-32 animate-pulse rounded-xl bg-surface-container" />

          <div className="h-5 w-2/3 animate-pulse rounded bg-surface-container" />

          <div className="h-5 w-1/2 animate-pulse rounded bg-surface-container" />
        </div>
      )}

      {!isLoading && error && (
        <EmptyState
          icon={CircleDot}
          title="Không tải được thông tin trận đấu"
          description="Vui lòng thử lại để tải thông tin mới nhất."
          action={
            <Button
              variant="soft"
              size="cta"
              onClick={reload}
            >
              <RefreshCw size={16} />
              Thử lại
            </Button>
          }
        />
      )}

      {!isLoading && !error && match && (
        <div className="space-y-6">
          <div className="rounded-xl bg-surface-container-low p-5">
            <div className="mb-5 flex justify-center">
              <MatchStatusBadge status={match.status} />
            </div>

            <div className="flex items-center justify-center gap-4 sm:gap-8">
              <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                <TeamLogo name={match.teamAName} side="a" className="size-14 sm:size-18" />

                <span className="text-sm font-bold text-on-surface">
                  {match.teamAName}
                </span>
              </div>

              <div className="shrink-0 text-center">
                {match.teamAScore != null &&
                match.teamBScore != null ? (
                  <div className="text-3xl font-extrabold tracking-tight text-on-surface sm:text-4xl">
                    <span className="text-primary">
                      {match.teamAScore}
                    </span>
                    {' - '}
                    {match.teamBScore}
                  </div>
                ) : (
                  <span className="text-2xl font-bold text-outline">
                    VS
                  </span>
                )}

                <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
                  Tỷ số
                </p>
              </div>

              <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                <TeamLogo name={match.teamBName} side="b" className="size-14 sm:size-18" />

                <span className="line-clamp-2 text-sm font-bold text-on-surface">
                  {match.teamBName}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <DetailItem
              icon={CalendarDays}
              label="Thời gian thi đấu"
            >
              {formatEventDateTime(match.startAt)}
            </DetailItem>

            <DetailItem
              icon={MapPin}
              label="Địa điểm"
            >
              {match.location || 'Chưa cập nhật địa điểm'}
            </DetailItem>

            <DetailItem
              icon={Trophy}
              label="Sự kiện"
            >
              {event?.name ?? event?.title ?? `Sự kiện #${match.eventId}`}
            </DetailItem>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default MatchDetailModal
