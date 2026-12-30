import { Link, useParams } from 'react-router-dom'
import {
  CalendarX,
  House,
  Info,
  RefreshCw,
} from 'lucide-react'

import EventDetailSkeleton from '@/features/event/components/EventDetailSkeleton'
import EventHero from '@/features/event/components/EventHero'
import EventMatchesSection from '@/features/event/components/EventMatchesSection'
import EventGallerySection from '@/features/event/components/EventGallerySection'

import Breadcrumb from '@/shared/components/common/Breadcrumb'
import EmptyState from '@/shared/components/common/EmptyState'

import { Button } from '@/shared/components/ui/button'
import { buttonVariants } from '@/shared/components/ui/button-variants'

import useEvent from '@/features/event/hooks/useEvent'
import { getApiErrorCode } from '@/shared/lib/errors/api-error'

import { ROUTES } from '@/routes/paths'

function EventDetailPage() {
  const { id } = useParams()

  const {
    event,
    isLoading,
    error,
    reload,
  } = useEvent(id)

  const breadcrumb = [
    {
      label: 'Trang chủ',
      to: ROUTES.HOME,
      icon: House,
    },
    {
      label: 'Sự kiện & Trận đấu',
      to: ROUTES.EVENTS,
    },
    {
      label: event?.name ?? 'Chi tiết sự kiện',
    },
  ]

  function renderBody() {
    if (isLoading) {
      return <EventDetailSkeleton />
    }

    if (getApiErrorCode(error) === 'EVENT_NOT_FOUND') {
      return (
        <EmptyState
          icon={CalendarX}
          title="Không tìm thấy sự kiện"
          description="Sự kiện này không tồn tại hoặc đã bị gỡ. Bạn có thể quay lại danh sách để xem các hoạt động khác."
          action={
            <Link
              to={ROUTES.EVENTS}
              className={buttonVariants({
                variant: 'soft',
                size: 'cta',
              })}
            >
              Quay lại danh sách sự kiện
            </Link>
          }
        />
      )
    }

    if (error && !event) {
      return (
        <EmptyState
          icon={CalendarX}
          title="Không tải được sự kiện"
          description="Đã có lỗi xảy ra khi tải dữ liệu. Vui lòng kiểm tra kết nối mạng và thử lại."
          action={
            <Button
              variant="soft"
              size="cta"
              onClick={reload}
            >
              <RefreshCw />
              Thử lại
            </Button>
          }
        />
      )
    }

    if (!event) return null

    return (
      <div className="space-y-10">
        <EventHero event={event} />

        {event.description && (
          <section className="rounded-xl border border-surface-dim/60 bg-card p-6 shadow-sm sm:p-8">
            <div className="mb-4 flex items-center gap-3 border-b border-surface-dim/50 pb-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Info size={22} />
              </div>

              <h2 className="text-xl font-bold text-on-surface sm:text-2xl">
                Thông tin sự kiện
              </h2>
            </div>

            <p className="whitespace-pre-line text-base leading-relaxed text-on-surface-variant sm:text-lg">
              {event.description}
            </p>
          </section>
        )}

        <EventMatchesSection event={event} />
        
        <EventGallerySection event={event} />
      </div>
    )
  }

  return (
    <>
      <Breadcrumb items={breadcrumb} />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {renderBody()}
      </div>
    </>
  )
}

export default EventDetailPage
