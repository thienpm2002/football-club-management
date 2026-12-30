import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Image as ImageIcon, Play, Star, Upload } from 'lucide-react'

import MediaViewerModal from '@/features/media/components/MediaViewerModal'
import UploadMediaModal from '@/features/media/components/UploadMediaModal'
import useManagerEventActions from '@/features/manager/hooks/useManagerEventActions'
import useMediaActions from '@/features/media/hooks/useMediaActions'
import useMediaList from '@/features/media/hooks/useMediaList'
import { Button } from '@/shared/components/ui/button'
import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { DEFAULT_VIDEO_POSTER } from '@/shared/lib/defaultImages'
import { toast } from '@/shared/stores/toast.store'
import { ROUTES } from '@/routes/paths'

const PREVIEW_SIZE = 8

// Ảnh/video gắn với sự kiện: bấm để xem lớn, chọn ảnh bìa và tải lên ngay tại trang chi tiết.
// Sửa, ẩn, xóa ở "Thư viện ảnh".
function ManagerEventMedia({ event }) {
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [activeId, setActiveId] = useState(null)
  const mediaActions = useMediaActions()
  const eventActions = useManagerEventActions()

  const { items, totalElements, isLoading } = useMediaList(
    { eventId: event.id, size: PREVIEW_SIZE, uploadStatus: 'READY' },
    { managed: true },
  )

  const activeIndex = items.findIndex((item) => item.id === activeId)
  const position = {
    index: activeIndex,
    total: items.length,
    hasPrev: activeIndex > 0,
    hasNext: activeIndex >= 0 && activeIndex < items.length - 1,
  }

  async function handleToggleCover(item) {
    const isCover = item.id === event.coverMediaId

    try {
      if (isCover) {
        await eventActions.clearEventCover(event.id)
        toast.success('Đã bỏ ảnh bìa', 'Sự kiện dùng ảnh mặc định.')
      } else {
        await eventActions.setEventCover({ eventId: event.id, mediaId: item.id })
        toast.success('Đã đặt ảnh bìa', 'Ảnh này hiển thị ở danh sách và trang chi tiết sự kiện.')
      }
    } catch (error) {
      toast.error('Không thể đổi ảnh bìa', getErrorMessage(error))
    }
  }

  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-on-surface">Ảnh & video của sự kiện</h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            {totalElements > 0 ? `${totalElements} tệp. ` : 'Chưa có ảnh hoặc video nào. '}
            Chọn một ảnh làm ảnh bìa; chưa chọn thì sự kiện dùng ảnh mặc định.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`${ROUTES.MANAGER_MEDIA}?event=${event.id}`}
            className="inline-flex items-center gap-1 text-body-md font-semibold text-primary hover:underline"
          >
            Quản lý trong thư viện
            <ArrowRight size={16} />
          </Link>

          <Button type="button" size="cta" onClick={() => setIsUploadOpen(true)}>
            <Upload /> Tải lên
          </Button>
        </div>
      </div>

      {!isLoading && items.length > 0 && (
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8">
          {items.map((item) => {
            const isVideo = item.type === 'video'
            const isCover = item.id === event.coverMediaId
            const canBeCover = !isVideo && !item.isPrivate && !item.isHidden
            const src = item.thumbnail ?? (isVideo ? DEFAULT_VIDEO_POSTER : null)

            return (
              <li key={item.id} className="space-y-1">
                <button
                  type="button"
                  aria-label={`Xem ${item.title}`}
                  onClick={() => setActiveId(item.id)}
                  className="relative flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-surface-container text-outline"
                >
                  {src ? (
                    <img src={src} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <ImageIcon size={22} />
                  )}

                  {isVideo && (
                    <span className="absolute inset-0 flex items-center justify-center bg-on-background/25 text-white">
                      <Play size={22} fill="currentColor" />
                    </span>
                  )}

                  {isCover && (
                    <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-on-primary">
                      <Star size={11} /> BÌA
                    </span>
                  )}
                </button>

                {(canBeCover || isCover) && (
                  <button
                    type="button"
                    disabled={eventActions.isSettingCover}
                    onClick={() => handleToggleCover(item)}
                    className="w-full cursor-pointer rounded-md py-1 text-xs font-semibold text-primary hover:bg-surface-container disabled:opacity-50"
                  >
                    {isCover ? 'Bỏ ảnh bìa' : 'Đặt làm bìa'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <MediaViewerModal
        item={activeIndex >= 0 ? items[activeIndex] : null}
        eventTitle={event.name}
        position={position}
        onPrev={() => setActiveId(items[activeIndex - 1].id)}
        onNext={() => setActiveId(items[activeIndex + 1].id)}
        onClose={() => setActiveId(null)}
      />

      <UploadMediaModal
        open={isUploadOpen}
        context={{ eventId: event.id, label: `Sự kiện ${event.name}` }}
        onUpload={mediaActions.upload}
        onClose={() => setIsUploadOpen(false)}
      />
    </section>
  )
}

export default ManagerEventMedia