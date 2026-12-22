import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarX, House, Info, RefreshCw } from 'lucide-react'

import EventDetailSkeleton from '@/features/event/components/EventDetailSkeleton'
import EventHero from '@/features/event/components/EventHero'
import EventPhotoCard from '@/features/event/components/EventPhotoCard'
import MatchCard from '@/features/event/components/MatchCard'
import MatchVideoModal from '@/features/event/components/MatchVideoModal'
import Breadcrumb from '@/shared/components/common/Breadcrumb'
import EmptyState from '@/shared/components/common/EmptyState'
import SectionHeader from '@/shared/components/common/SectionHeader'
import { Button } from '@/shared/components/ui/button'
import { buttonVariants } from '@/shared/components/ui/button-variants'
import useEvent from '@/features/event/hooks/useEvent'
import { ROUTES } from '@/routes/paths'

function EventDetailPage() {
  const { id } = useParams()
  const { event, isLoading, error, reload } = useEvent(id)
  const [videoMatch, setVideoMatch] = useState(null)

  const breadcrumb = [
    { label: 'Trang chủ', to: ROUTES.HOME, icon: House },
    { label: 'Sự kiện & Trận đấu', to: ROUTES.EVENTS },
    { label: event?.title ?? 'Chi tiết sự kiện' },
  ]

  function renderBody() {
    if (isLoading) return <EventDetailSkeleton />

    if (error?.apiError?.code === 'EVENT_NOT_FOUND') {
      return (
        <EmptyState
          icon={CalendarX}
          title="Không tìm thấy sự kiện"
          description="Sự kiện này không tồn tại hoặc đã bị gỡ. Bạn có thể quay lại danh sách để xem các hoạt động khác."
          action={
            <Link to={ROUTES.EVENTS} className={buttonVariants({ variant: 'soft', size: 'cta' })}>
              Quay lại danh sách sự kiện
            </Link>
          }
        />
      )
    }

    if (error) {
      return (
        <EmptyState
          icon={CalendarX}
          title="Không tải được sự kiện"
          description="Đã có lỗi xảy ra khi tải dữ liệu. Vui lòng kiểm tra kết nối mạng và thử lại."
          action={
            <Button variant="soft" size="cta" onClick={reload}>
              <RefreshCw />
              Thử lại
            </Button>
          }
        />
      )
    }

    const { matches, gallery } = event

    return (
      <div className="space-y-12">
        <EventHero event={event} />

        {event.description && (
          <section className="rounded-xl border border-surface-dim/60 bg-card p-6 shadow-sm sm:p-8">
            <div className="mb-4 flex items-center gap-3 border-b border-surface-dim/50 pb-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Info size={22} />
              </div>
              <h2 className="text-xl font-bold text-on-surface sm:text-2xl">Thông tin sự kiện</h2>
            </div>
            <p className="text-base leading-relaxed text-on-surface-variant sm:text-lg">{event.description}</p>
          </section>
        )}

        {matches.length > 0 && (
          <section>
            <SectionHeader
              badge="Tổng hợp các trận đấu"
              title="Lịch thi đấu & Kết quả"
              description={`Danh sách các trận thuộc sự kiện "${event.title}"`}
              aside={
                <span className="flex shrink-0 items-center gap-1.5 self-start rounded-full bg-surface-container px-3.5 py-1.5 text-xs font-semibold text-on-surface-variant sm:self-auto sm:text-sm">
                  <span className="size-2 rounded-full bg-primary" />
                  Tổng số: {matches.length} trận
                </span>
              }
            />

            <div className="space-y-4">
              {matches.map((match) => (
                <MatchCard key={match.id} match={match} eventStartAt={event.startAt} onWatchVideo={setVideoMatch} />
              ))}
            </div>
          </section>
        )}

        {gallery.length > 0 && (
          <section>
            <SectionHeader
              badge="Khoảnh khắc sân cỏ"
              title="Thư viện ảnh sự kiện"
              action={{ label: 'Xem tất cả album', to: ROUTES.MEDIA, icon: 'photo_library' }}
            />

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {gallery.map((photo) => (
                <EventPhotoCard key={photo.id} photo={photo} />
              ))}
            </div>
          </section>
        )}

        <MatchVideoModal match={videoMatch} event={event} onClose={() => setVideoMatch(null)} />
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

export default EventDetailPage
