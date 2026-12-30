import { Dialog } from '@base-ui/react/dialog'
import { Link } from 'react-router-dom'
import { CalendarDays, ChevronLeft, ChevronRight, EyeOff, Lock, X } from 'lucide-react'

import MediaComments from '@/features/media/components/MediaComments'
import { formatShortDate } from '@/shared/lib/utils'
import { ROUTES } from '@/routes/paths'

function ViewerBody({ item, eventTitle, position, actions, onPrev, onNext }) {
  const isVideo = item.type === 'video'

  return (
    <>
      {/* Khung ảnh / video */}
      <div className="relative flex min-h-70 w-full items-center justify-center bg-on-background lg:min-h-0 lg:w-[68%]">
        {isVideo ? (
          <video
            key={item.id}
            src={item.videoUrl}
            poster={item.image ?? undefined}
            controls
            preload="metadata"
            className="max-h-[70vh] w-full object-contain lg:h-full lg:max-h-none"
          >
            Trình duyệt của bạn không hỗ trợ phát video.
          </video>
        ) : (
          <img key={item.id} src={item.image} alt={item.title} className="max-h-[70vh] w-full object-contain lg:h-full lg:max-h-none" />
        )}

        <button
          type="button"
          aria-label="Khoảnh khắc trước"
          disabled={!position.hasPrev}
          onClick={onPrev}
          className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/75 disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft size={22} />
        </button>

        <button
          type="button"
          aria-label="Khoảnh khắc tiếp theo"
          disabled={!position.hasNext}
          onClick={onNext}
          className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/75 disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRight size={22} />
        </button>

        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white">
          {position.index + 1} / {position.total}
        </span>
      </div>

      {/* Thông tin + bình luận */}
      <div className="flex w-full flex-col gap-5 overflow-y-auto p-5 lg:w-[32%] lg:p-6">
        <div className="flex flex-col gap-2.5 pr-8">
          {eventTitle && item.eventId ? (
            <Link
              to={ROUTES.EVENT_DETAIL(item.eventId)}
              className="inline-flex items-center gap-1.5 text-label-sm font-semibold text-primary hover:underline"
            >
              <CalendarDays size={16} />
              {eventTitle}
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-label-sm font-semibold text-primary">
              <CalendarDays size={16} />
              Hoạt động CLB
            </span>
          )}

          <Dialog.Title className="text-headline-md leading-tight font-bold text-on-surface">{item.title}</Dialog.Title>

          <p className="text-body-sm text-on-surface-variant">{formatShortDate(item.createdAt)}</p>

          {item.description && (
            <Dialog.Description className="text-body-sm leading-relaxed text-on-surface-variant">
              {item.description}
            </Dialog.Description>
          )}

          {(item.isHidden || item.isPrivate) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {item.isHidden && (
                <span className="inline-flex items-center gap-1 rounded bg-surface-container px-2 py-0.5 text-[10px] font-bold text-on-surface-variant">
                  <EyeOff size={11} /> ĐÃ ẨN
                </span>
              )}
              {item.isPrivate && (
                <span className="inline-flex items-center gap-1 rounded bg-surface-container px-2 py-0.5 text-[10px] font-bold text-on-surface-variant">
                  <Lock size={11} /> CHỈ THÀNH VIÊN
                </span>
              )}
            </div>
          )}
        </div>
        {actions}

        {/* Chỉ video của trận đấu mới có bình luận */}
        {item.type === 'video' && item.matchId && <MediaComments key={item.id} mediaId={item.id} />}
      </div>
    </>
  )
}

// item = null thì đóng. position: { index, total, hasPrev, hasNext }.
// Phím ← → chuyển ảnh (bỏ qua khi đang gõ bình luận hoặc đang tua video).
function MediaViewerModal({ item, eventTitle, position, actions, onPrev, onNext, onClose }) {
  function handleKeyDown(event) {
    const tag = event.target.tagName
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'VIDEO') return

    if (event.key === 'ArrowLeft' && position.hasPrev) onPrev()
    if (event.key === 'ArrowRight' && position.hasNext) onNext()
  }

  return (
    <Dialog.Root open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-black/80 backdrop-blur-sm" />

        <Dialog.Popup
          onKeyDown={handleKeyDown}
          className="fixed top-1/2 left-1/2 z-60 flex max-h-[92vh] w-[calc(100%-2rem)] max-w-7xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl bg-card shadow-2xl outline-none animate-in fade-in zoom-in-95 duration-200 lg:h-[88vh] lg:flex-row"
        >
          <Dialog.Close
            aria-label="Đóng xem chi tiết"
            className="absolute top-3 right-3 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
          >
            <X size={20} />
          </Dialog.Close>

          {item && (
            <ViewerBody
              item={item}
              eventTitle={eventTitle}
              position={position}
              actions={actions}
              onPrev={onPrev}
              onNext={onNext}
            />
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default MediaViewerModal