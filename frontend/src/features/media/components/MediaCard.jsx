import { CircleUserRound, Image as ImageIcon, MessageCircle, Play, ShieldCheck, Video } from 'lucide-react'

import { formatShortDate } from '@/features/event/lib/events'
import { cn } from '@/shared/lib/utils'

// item: { id, type, title, image, duration, author, createdAt, comments }
// Cả thẻ bấm được: nút ở tiêu đề phủ toàn bộ thẻ (một điểm dừng khi dùng Tab).
function MediaCard({ item, eventTitle, onOpen }) {
  const isVideo = item.type === 'video'
  const AuthorIcon = item.author.isStaff ? ShieldCheck : CircleUserRound

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm transition-shadow hover:shadow-md">
      <div className="relative aspect-16/10 overflow-hidden bg-surface-container">
        {item.image ? (
          <img
            src={item.image}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-outline">
            <Video size={40} />
          </div>
        )}

        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center bg-on-background/20">
            <span className="flex size-12 items-center justify-center rounded-full bg-white/90 text-primary shadow-lg transition-transform group-hover:scale-110">
              <Play size={26} fill="currentColor" className="translate-x-0.5" />
            </span>
          </div>
        )}

        <span
          className={cn(
            'absolute top-3 left-3 flex items-center gap-1.5 rounded px-2 py-0.5 text-label-sm text-white backdrop-blur-sm',
            isVideo ? 'bg-primary/90' : 'bg-on-background/80',
          )}
        >
          {isVideo ? <Video size={14} /> : <ImageIcon size={14} />}
          {isVideo ? 'Video' : 'Hình ảnh'}
        </span>

        <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded bg-on-background/75 px-2 py-0.5 text-label-sm text-white">
          <MessageCircle size={14} />
          <span aria-label={`${item.comments.length} bình luận`}>{item.comments.length}</span>
        </span>

        {isVideo && item.duration && (
          <span className="absolute right-3 bottom-3 rounded bg-on-background/85 px-2 py-0.5 text-label-sm font-bold text-white">
            {item.duration}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-4">
        <div>
          <span className="line-clamp-1 text-label-sm font-semibold uppercase text-primary">
            {eventTitle ?? 'Hoạt động CLB'}
          </span>
          <h3 className="mt-1 line-clamp-1 text-title-md font-bold text-on-surface transition-colors group-hover:text-primary">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => onOpen(item)}
              className="cursor-pointer text-left after:absolute after:inset-0 focus-visible:outline-none"
            >
              {item.title}
            </button>
          </h3>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 text-body-sm text-on-surface-variant">
          <span className="flex min-w-0 items-center gap-1">
            <AuthorIcon size={16} className="shrink-0" />
            <span className="truncate">{item.author.name}</span>
          </span>
          <span className="shrink-0 text-label-sm">{formatShortDate(item.createdAt)}</span>
        </div>
      </div>
    </article>
  )
}

export default MediaCard