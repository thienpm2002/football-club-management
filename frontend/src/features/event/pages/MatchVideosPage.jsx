import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  CalendarDays,
  CircleDot,
  House,
  ListVideo,
  Lock,
  MapPin,
  Video,
} from 'lucide-react'

import Breadcrumb from '@/shared/components/common/Breadcrumb'
import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'
import { buttonVariants } from '@/shared/components/ui/button-variants'
import MediaComments from '@/features/media/components/MediaComments'
import MatchScoreline from '@/features/event/components/MatchScoreline'
import { DEFAULT_VIDEO_POSTER } from '@/shared/lib/defaultImages'
import useEvent from '@/features/event/hooks/useEvent'
import useMatch from '@/features/event/hooks/useMatch'
import useMediaList from '@/features/media/hooks/useMediaList'
import { formatEventDateTime } from '@/features/event/lib/events'
import { getApiErrorCode, getErrorMessage } from '@/shared/lib/errors/api-error'
import { cn, formatShortDate } from '@/shared/lib/utils'
import { ROUTES } from '@/routes/paths'

function PlaylistItem({ item, active, onSelect }) {
  return (
    <li>
      <button
        type="button"
        aria-current={active}
        onClick={() => onSelect(item.id)}
        className={cn(
          'flex w-full cursor-pointer items-center gap-3 rounded-lg border-2 p-2.5 text-left transition-colors',
          active
            ? 'border-primary bg-surface-container'
            : 'border-transparent bg-surface-container-low hover:bg-surface-container',
        )}
      >
        <div className="relative flex aspect-video w-28 shrink-0 items-center justify-center overflow-hidden rounded-md bg-on-background text-white">
          <img src={item.image ?? DEFAULT_VIDEO_POSTER} alt="" loading="lazy" className="size-full object-cover" />
          {item.duration && (
            <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold">
              {item.duration}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className={cn('line-clamp-2 text-sm', active ? 'font-bold text-primary' : 'font-semibold text-on-surface')}>
            {item.title}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">{formatShortDate(item.createdAt)}</p>
        </div>
      </button>
    </li>
  )
}

function MatchVideosPage() {
  const { matchId } = useParams()
  const [params, setParams] = useSearchParams()
  const [shouldAutoPlay, setShouldAutoPlay] = useState(false)

  const { match, isLoading: matchLoading, error: matchError, reload: reloadMatch } = useMatch(matchId)
  const { event } = useEvent(match?.eventId)

  const {
    items: videos,
    isLoading: videosLoading,
    error: videosError,
    reload: reloadVideos,
  } = useMediaList({
    matchId,
    mediaType: 'VIDEO',
    size: 50,
    sortBy: 'createdAt',
    sortDirection: 'ASC',
  })

  const activeId = params.get('v')
  const active = videos.find((video) => String(video.id) === activeId) ?? videos[0] ?? null

  function selectVideo(id) {
    setShouldAutoPlay(true) // chọn video khác thì phát luôn
    setParams({ v: String(id) }, { replace: true })
  }

  const breadcrumb = [
    { label: 'Trang chủ', to: ROUTES.HOME, icon: House },
    { label: 'Sự kiện & Trận đấu', to: ROUTES.EVENTS },
    ...(match ? [{ label: event?.name ?? 'Sự kiện', to: ROUTES.EVENT_DETAIL(match.eventId) }] : []),
    { label: 'Video trận đấu' },
  ]

  function renderBody() {
    if (matchLoading || videosLoading) {
      return (
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]" aria-busy="true">
          <div className="space-y-4">
            <div className="aspect-video animate-pulse rounded-xl bg-surface-container" />
            <div className="h-6 w-2/3 animate-pulse rounded bg-surface-container" />
          </div>
          <div className="h-64 animate-pulse rounded-xl bg-surface-container-low" />
        </div>
      )
    }

    if (getApiErrorCode(matchError) === 'MATCH_NOT_FOUND') {
      return (
        <EmptyState
          icon={CircleDot}
          title="Không tìm thấy trận đấu"
          description="Trận đấu không tồn tại hoặc đã bị gỡ."
          action={
            <Link to={ROUTES.EVENTS} className={buttonVariants({ variant: 'soft', size: 'cta' })}>
              Quay lại danh sách sự kiện
            </Link>
          }
        />
      )
    }

    if (!match) {
      return <DataLoadError onRetry={reloadMatch} message={getErrorMessage(matchError, 'Không thể tải thông tin trận đấu.')} />
    }

    if (videosError && videos.length === 0) {
      return <DataLoadError onRetry={reloadVideos} message={getErrorMessage(videosError, 'Không thể tải video của trận đấu.')} />
    }

    if (!active) {
      return (
        <EmptyState
          icon={Video}
          title="Trận đấu chưa có video"
          description="Video ghi hình của trận này sẽ xuất hiện ở đây khi CLB đăng tải."
          action={
            <Link to={ROUTES.EVENT_DETAIL(match.eventId)} className={buttonVariants({ variant: 'soft', size: 'cta' })}>
              Quay lại sự kiện
            </Link>
          }
        />
      )
    }

    return (
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <div className="aspect-video overflow-hidden rounded-xl bg-black shadow-md">
            <video
              key={active.id}
              src={active.videoUrl}
              poster={active.image ?? DEFAULT_VIDEO_POSTER}
              controls
              preload="metadata"
              autoPlay={shouldAutoPlay}
              className="size-full object-contain"
            >
              Trình duyệt của bạn không hỗ trợ phát video.
            </video>
          </div>

          <div className="space-y-3 border-b border-surface-dim pb-5">
            <h1 className="wrap-break-word text-xl font-bold text-on-surface sm:text-2xl">{active.title}</h1>

            {match && <MatchScoreline match={match} />}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-on-surface-variant">
              <span className="flex items-center gap-1.5">
                <CalendarDays size={15} className="shrink-0 text-outline" />
                {formatEventDateTime(match.startAt)}
              </span>
              {match.location !== 'Chưa cập nhật địa điểm' && (
                <span className="flex items-center gap-1.5">
                  <MapPin size={15} className="shrink-0 text-outline" />
                  {match.location}
                </span>
              )}
              {active.isPrivate && (
                <span className="flex items-center gap-1.5">
                  <Lock size={15} className="shrink-0 text-outline" />
                  Chỉ thành viên
                </span>
              )}
            </div>

            {active.description && (
              <p className="whitespace-pre-line rounded-xl bg-surface-container-low p-4 text-sm leading-relaxed text-on-surface-variant">
                {active.description}
              </p>
            )}
          </div>

          <MediaComments
            key={active.id}
            mediaId={active.id}
            focusCommentId={params.get('c')}
            onFocusDone={() => setParams({ v: String(active.id) }, { replace: true })}
          />
        </div>

        <aside className="min-w-0 space-y-3 lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-on-surface">
            <ListVideo size={18} className="text-primary" />
            Video của trận ({videos.length})
          </h2>

          <ul className="space-y-2">
            {videos.map((video) => (
              <PlaylistItem key={video.id} item={video} active={video.id === active.id} onSelect={selectVideo} />
            ))}
          </ul>
        </aside>
      </div>
    )
  }

  return (
    <>
      <Breadcrumb items={breadcrumb} />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{renderBody()}</div>
    </>
  )
}

export default MatchVideosPage