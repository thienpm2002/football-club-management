import { useState } from 'react'
import { Play, ListVideo } from 'lucide-react'

import Modal from '@/shared/components/common/Modal'
import { formatShortDate } from '@/features/event/lib/events'
import { cn } from '@/shared/lib/utils'

// Phần bên trong modal. Tách riêng để đổi trận (key) thì tự reset video đang chọn.
function MatchVideos({ match }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [shouldAutoPlay, setShouldAutoPlay] = useState(false)
  const video = match.videos[activeIndex]

  function select(index) {
    setActiveIndex(index)
    setShouldAutoPlay(true) // chọn tập khác thì phát luôn
  }

  return (
    <>
      <div className="relative aspect-video overflow-hidden rounded-lg bg-black shadow-md">
        <video
          key={video.id}
          src={video.url}
          poster={video.poster}
          controls
          preload="metadata"
          autoPlay={shouldAutoPlay}
          className="size-full object-contain"
        >
          Trình duyệt của bạn không hỗ trợ phát video.
        </video>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-on-surface sm:text-sm">
            <ListVideo size={18} className="text-primary" />
            Danh sách video ghi hình ({match.videos.length})
          </span>
          <span className="text-xs text-on-surface-variant">Chọn tập để phát</span>
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {match.videos.map((item, index) => {
            const active = index === activeIndex

            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={active}
                  onClick={() => select(index)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-3 rounded-lg border-2 p-3.5 text-left transition-colors',
                    active
                      ? 'border-primary bg-surface-container'
                      : 'border-transparent bg-surface-container-low hover:bg-surface-container',
                  )}
                >
                  <div
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-md',
                      active ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface',
                    )}
                  >
                    <Play size={20} fill="currentColor" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className={cn('truncate text-sm', active ? 'font-bold text-primary' : 'font-semibold text-on-surface')}>
                        {item.title}
                      </span>
                      {active && (
                        <span className="shrink-0 rounded bg-primary-fixed px-2 py-0.5 text-[10px] font-bold text-on-primary-fixed">
                          ĐANG CHỌN
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-on-surface-variant">{item.description}</div>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}

// match = null thì đóng.
function MatchVideoModal({ match, event, onClose }) {
  const open = Boolean(match)
  const score = match?.score ? `${match.score.home} - ${match.score.away}` : 'vs'

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={match ? `Video trận đấu: ${match.home.name} ${score} ${match.away.name}` : ''}
      description={match && event ? `${event.title} • ${formatShortDate(match.startAt)}` : ''}
    >
      {match && <MatchVideos key={match.id} match={match} />}
    </Modal>
  )
}

export default MatchVideoModal