import { Menu } from '@base-ui/react/menu'
import {
  Ban,
  CalendarDays,
  CheckCircle,
  Edit,
  EllipsisVertical,
  Eye,
  MapPin,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import EventStatusBadge from '@/features/event/components/EventStatusBadge'
import { getEventDisplayStatus } from '@/features/event/lib/events'
import { formatEventDateTime } from '@/features/event/lib/events'
import { ROUTES } from '@/routes/paths'

const MENU_ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface outline-none transition-colors data-highlighted:bg-surface-container-low data-highlighted:text-primary'

function EventActions({
  event,
  onEdit,
  onComplete,
  onCancel,
  onView,
}) {
  const status = getEventDisplayStatus(event)
  const canManage = ['upcoming', 'ongoing'].includes(status)
  const canComplete = String(event.status ?? '').toLowerCase() === 'ongoing'

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Thao tác với ${event.name}`}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface data-popup-open:bg-surface-container"
      >
        <EllipsisVertical size={20} />
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={6}
          className="z-60"
        >
          <Menu.Popup className="w-52 rounded-xl border border-surface-dim/60 bg-card p-1.5 shadow-xl outline-none">
            <Menu.Item
              onClick={onView}
              className={MENU_ITEM_CLASS}
            >
              <Eye size={17} className="text-outline" />
              Xem chi tiết
            </Menu.Item>

            {canManage && (
              <>
                <Menu.Item
                  onClick={onEdit}
                  className={MENU_ITEM_CLASS}
                >
                  <Edit size={17} className="text-outline" />
                  Chỉnh sửa
                </Menu.Item>

                {canComplete && (
                  <Menu.Item
                    onClick={onComplete}
                    className={MENU_ITEM_CLASS}
                  >
                    <CheckCircle size={17} className="text-primary" />
                    Hoàn thành
                  </Menu.Item>
                )}

                <Menu.Item
                  onClick={onCancel}
                  className={`${MENU_ITEM_CLASS} text-error data-highlighted:text-error`}
                >
                  <Ban size={17} />
                  Hủy sự kiện
                </Menu.Item>
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

function EventCardSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-hidden="true">
      <div className="h-5 w-2/3 animate-pulse rounded bg-surface-container" />
      <div className="h-4 w-full animate-pulse rounded bg-surface-container" />
      <div className="h-20 animate-pulse rounded-lg bg-surface-container-low" />
    </div>
  )
}

function EventCard({
  event,
  actions,
}) {
  return (
    <article className="min-w-0 space-y-3 p-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-body-md font-semibold text-on-surface">
            {event.name}
          </p>

          {event.description && (
            <p className="mt-1 line-clamp-2 wrap-break-word text-xs text-on-surface-variant">
              {event.description}
            </p>
          )}
        </div>

        <EventActions event={event} {...actions} />
      </div>

      <div className="space-y-3 rounded-lg bg-surface-container-low p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <EventStatusBadge event={event} />
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-surface-dim/50 pt-3">
          <div className="flex items-start gap-2 text-sm">
            <CalendarDays
              size={16}
              className="mt-0.5 shrink-0 text-primary"
            />
            <div className="min-w-0">
              <p className="text-xs text-on-surface-variant">
                Thời gian
              </p>
              <p className="font-medium text-on-surface">
                Bắt đầu:{' '}
                {formatEventDateTime(event.startAt)}
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Kết thúc:{' '}
                {formatEventDateTime(event.endAt)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 text-sm">
            <MapPin
              size={16}
              className="mt-0.5 shrink-0 text-primary"
            />
            <div className="min-w-0">
              <p className="text-xs text-on-surface-variant">
                Địa điểm
              </p>
              <p className="wrap-break-word font-medium text-on-surface">
                {event.location}
              </p>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

function EventCardSkeletonList() {
  return (
    <div className="divide-y divide-surface-dim/50">
      <EventCardSkeleton />
      <EventCardSkeleton />
    </div>
  )
}

function ManagerEventTable({
  items,
  isLoading,
  isFetching,
  onEdit,
  onComplete,
  onCancel,
}) {
  const navigate = useNavigate()

  function getActions(event) {
    return {
      onView: () =>
        navigate(ROUTES.MANAGER_EVENT_DETAIL(event.id)),
      onEdit: () => onEdit(event),
      onComplete: () => onComplete(event),
      onCancel: () => onCancel(event),
    }
  }

  if (isLoading) {
    return (
      <>
        <div className="xl:hidden">
          <EventCardSkeletonList />
        </div>

        <div className="hidden space-y-3 p-5 xl:block">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="h-16 animate-pulse rounded-lg bg-surface-container-low"
            />
          ))}
        </div>
      </>
    )
  }

  return (
    <div
      className={[
        'w-full min-w-0 transition-opacity',
        isFetching ? 'opacity-60' : '',
      ].join(' ')}
    >
      {/* Mobile và tablet */}
      <div className="divide-y divide-surface-dim/50 xl:hidden">
        {items.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            actions={getActions(event)}
          />
        ))}
      </div>

      {/* Desktop */}
      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain xl:block">
        <table className="w-full min-w-220 border-collapse text-left text-sm">
          <caption className="sr-only">
            Danh sách sự kiện của câu lạc bộ
          </caption>

          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {['Sự kiện', 'Thời gian', 'Địa điểm', 'Trạng thái', ''].map(
                (header, index) => (
                  <th
                    key={index}
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-label-md font-semibold tracking-wide text-on-surface-variant"
                  >
                    {header || (
                      <span className="sr-only">Thao tác</span>
                    )}
                  </th>
                ),
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-surface-dim/40">
            {items.map((event) => (
              <tr
                key={event.id}
                className="transition-colors hover:bg-surface-container-low/60"
              >
                <td className="max-w-96 px-4 py-4">
                  <p className="font-semibold text-on-surface">
                    {event.name}
                  </p>

                  <p className="mt-1 line-clamp-2 text-xs text-on-surface-variant">
                    {event.description || 'Không có mô tả'}
                  </p>
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-xs text-on-surface-variant">
                  <div>Bắt đầu:{' '}{formatEventDateTime(event.startAt)}</div>
                  <p className="mt-1">
                    Kết thúc:{' '}
                    {formatEventDateTime(event.endAt)}
                  </p>
                </td>

                <td className="max-w-56 px-4 py-4 text-sm text-on-surface-variant">
                  <span className="line-clamp-2">
                    {event.location}
                  </span>
                </td>

                <td className="px-4 py-4">
                  <EventStatusBadge event={event} />
                </td>

                <td className="px-4 py-4 text-right">
                  <EventActions
                    event={event}
                    {...getActions(event)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ManagerEventTable
