import { Dialog } from '@base-ui/react/dialog'
import { Link } from 'react-router-dom'
import { CalendarDays, ChevronLeft, ChevronRight, CircleUserRound, X } from 'lucide-react'

import CommentForm from '@/features/media/components/CommentForm'
import { formatShortDate } from '@/features/event/lib/events'
import { formatRelativeTime } from '@/features/media/lib/media'
import { ROUTES } from '@/routes/paths'

function ViewerBody({ item, eventTitle, position, canComment, onAddComment, onPrev, onNext }) {
  const isVideo = item.type === 'video'

  return (
    <>
      {/* Khung ảnh / video */}
      <div className="relative flex min-h-70 w-full items-center justify-center bg-on-background lg:min-h-115 lg:w-3/5">
        {isVideo ? (
          <video
            key={item.id}
            src={item.videoUrl}
            poster={item.image ?? undefined}
            controls
            preload="metadata"
            className="max-h-[70vh] w-full object-contain"
          >
            Trình duyệt của bạn không hỗ trợ phát video.
          </video>
        ) : (
          <img key={item.id} src={item.image} alt={item.title} className="max-h-[70vh] w-full object-contain" />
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
      <div className="flex w-full flex-col gap-5 overflow-y-auto p-5 lg:w-2/5 lg:p-6">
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

          <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
            <span className="flex items-center gap-1">
              <CircleUserRound size={16} className="text-primary" />
              {item.author.name}
            </span>
            <span>•</span>
            <span>{formatShortDate(item.createdAt)}</span>
          </div>

          {item.description && (
            <Dialog.Description className="text-body-sm leading-relaxed text-on-surface-variant">
              {item.description}
            </Dialog.Description>
          )}
        </div>

        <section className="flex flex-col gap-2">
          <h3 className="text-label-md font-bold tracking-wider text-on-surface uppercase">
            Bình luận cộng đồng ({item.comments.length})
          </h3>

          {item.comments.length === 0 ? (
            <p className="rounded-lg bg-surface-container-low p-3 text-body-sm text-on-surface-variant">
              Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ cảm nhận!
            </p>
          ) : (
            <ul className="space-y-2">
              {item.comments.map((comment) => (
                <li key={comment.id} className="flex flex-col gap-0.5 rounded-lg bg-surface-container-low p-3">
                  <div className="flex items-center justify-between gap-2 text-label-sm font-bold text-on-surface">
                    <span>{comment.author.name}</span>
                    <span className="text-[11px] font-normal text-on-surface-variant">
                      {formatRelativeTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="text-body-sm text-on-surface">{comment.content}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-auto border-t border-surface-dim/50 pt-4">
          <CommentForm key={item.id} canComment={canComment} onSubmit={(content) => onAddComment(item.id, content)} />
        </div>
      </div>
    </>
  )
}

// item = null thì đóng. position: { index, total, hasPrev, hasNext }.
// Phím ← → chuyển ảnh (bỏ qua khi đang gõ bình luận hoặc đang tua video).
function MediaViewerModal({ item, eventTitle, position, canComment, onAddComment, onPrev, onNext, onClose }) {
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
          className="fixed top-1/2 left-1/2 z-60 flex max-h-[92vh] w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl bg-card shadow-2xl outline-none animate-in fade-in zoom-in-95 duration-200 lg:flex-row"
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
              canComment={canComment}
              onAddComment={onAddComment}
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