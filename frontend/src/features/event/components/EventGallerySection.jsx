import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Images } from 'lucide-react'

import MediaViewerModal from '@/features/media/components/MediaViewerModal'
import useMediaList from '@/features/media/hooks/useMediaList'
import { ROUTES } from '@/routes/paths'

const GALLERY_SIZE = 8

// Ảnh của sự kiện. Chưa có ảnh nào thì không hiển thị mục này.
function EventGallerySection({ event }) {
  const [activeId, setActiveId] = useState(null)

  const { items, totalElements, isLoading } = useMediaList({
    eventId: event.id,
    mediaType: 'IMAGE',
    size: GALLERY_SIZE,
  })

  if (isLoading || items.length === 0) return null

  const activeIndex = items.findIndex((item) => item.id === activeId)
  const position = {
    index: activeIndex,
    total: items.length,
    hasPrev: activeIndex > 0,
    hasNext: activeIndex >= 0 && activeIndex < items.length - 1,
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-surface-dim/60 pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-primary">
            <Images size={20} />
            <span className="text-xs font-bold uppercase tracking-wider">Thư viện ảnh</span>
          </div>

          <h2 className="text-xl font-bold text-on-surface sm:text-2xl">Hình ảnh sự kiện</h2>
        </div>

        {totalElements > items.length && (
          <Link
            to={`${ROUTES.MEDIA}?event=${event.id}`}
            className="inline-flex items-center gap-1 text-body-md font-semibold text-primary hover:underline"
          >
            Xem tất cả {totalElements} ảnh
            <ArrowRight size={16} />
          </Link>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Xem ảnh ${item.title}`}
              onClick={() => setActiveId(item.id)}
              className="group block aspect-4/3 w-full cursor-pointer overflow-hidden rounded-xl bg-surface-container"
            >
              <img
                src={item.thumbnail ?? item.image}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>

      <MediaViewerModal
        item={activeIndex >= 0 ? items[activeIndex] : null}
        eventTitle={event.name}
        position={position}
        onPrev={() => setActiveId(items[activeIndex - 1].id)}
        onNext={() => setActiveId(items[activeIndex + 1].id)}
        onClose={() => setActiveId(null)}
      />
    </section>
  )
}

export default EventGallerySection