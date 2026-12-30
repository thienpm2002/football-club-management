import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, CalendarRange, FileText, MapPin } from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import ManagerEventMedia from '@/features/manager/components/events/ManagerEventMedia'
import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'
import useEvent from '@/features/event/hooks/useEvent'
import { formatEventDateTime } from '@/features/event/lib/events'
import ManagerEventMatches from '@/features/manager/components/events/ManagerEventMatches'
import EventStatusBadge from '@/features/event/components/EventStatusBadge'
import { getApiErrorCode, getErrorMessage } from '@/shared/lib/errors/api-error'
import { ROUTES } from '@/routes/paths'

const backLink = (
  <Link
    to={ROUTES.MANAGER_EVENTS}
    className="inline-flex h-10 items-center gap-2 rounded-lg border border-surface-dim bg-white px-4 text-sm font-semibold text-on-surface hover:bg-surface-container-low"
  >
    <ArrowLeft size={16} /> Quay lại
  </Link>
)

function ManagerEventDetailPage() {
  const { eventId } = useParams()
  const { event, isLoading, error, reload } = useEvent(eventId)

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-8 w-1/2 animate-pulse rounded bg-surface-container" />
        <div className="h-48 animate-pulse rounded-xl bg-surface-container-low" />
      </div>
    )
  }

  if (getApiErrorCode(error) === 'EVENT_NOT_FOUND') {
    return <EmptyState icon={CalendarDays} title="Không tìm thấy sự kiện" description="Sự kiện không tồn tại hoặc đã bị gỡ." action={backLink} />
  }

  // Còn dữ liệu cũ thì vẫn hiển thị khi lần tải lại bị lỗi
  if (!event) {
    return <DataLoadError onRetry={reload} message={getErrorMessage(error, 'Không thể tải thông tin sự kiện.')} />
  }

  const info = [
    { icon: CalendarDays, label: 'Thời gian bắt đầu', value: formatEventDateTime(event.startAt) },
    { icon: CalendarRange, label: 'Thời gian kết thúc', value: formatEventDateTime(event.endAt) },
    { icon: MapPin, label: 'Địa điểm', value: event.location },
  ]

  return (
    <>
      <ManagementPageHeader
        sectionLabel="Quản lý sự kiện"
        title="Chi tiết sự kiện"
        description="Thông tin sự kiện và các trận đấu của câu lạc bộ."
        actions={backLink}
      />

      <article className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        <div className="border-b border-surface-dim/60 bg-surface-container-low p-5 sm:p-7">
          <EventStatusBadge event={event} />
          <h2 className="mt-4 wrap-break-word text-2xl font-bold tracking-tight text-on-surface">{event.name}</h2>
        </div>

        <div className="space-y-7 p-5 sm:p-7">
          <section>
            <h3 className="flex items-center gap-2 font-bold text-on-surface">
              <FileText size={18} className="text-primary" /> Mô tả
            </h3>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-on-surface-variant">
              {event.description || 'Chưa có mô tả.'}
            </p>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            {info.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-lg bg-surface-container-low p-4">
                <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                  <Icon size={17} /> {label}
                </div>
                <p className="mt-2 wrap-break-word font-semibold text-on-surface">{value}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-3 border-t border-surface-dim/60 pt-5 text-sm sm:grid-cols-2">
            <div>
              <p className="text-on-surface-variant">Ngày tạo</p>
              <p className="mt-1 font-semibold text-on-surface">{formatEventDateTime(event.createdAt)}</p>
            </div>
            <div>
              <p className="text-on-surface-variant">Cập nhật lần cuối</p>
              <p className="mt-1 font-semibold text-on-surface">{formatEventDateTime(event.updatedAt)}</p>
            </div>
          </section>

          <ManagerEventMatches key={event.id} event={event} />
          
          <ManagerEventMedia key={`media-${event.id}`} event={event} />
        </div>
      </article>
    </>
  )
}

export default ManagerEventDetailPage
