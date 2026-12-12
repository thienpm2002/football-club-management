import { Eye } from 'lucide-react'

import RequestStatusBadge from '@/features/membership/components/RequestStatusBadge'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { formatEventTime, formatShortDate } from '@/shared/lib/utils'
import { cn } from '@/shared/lib/utils'

const HEADERS = [
  'Người gửi yêu cầu',
  'Lời nhắn',
  'Ngày gửi',
  'Trạng thái',
  '',
]

function SkeletonRows() {
  return Array.from({ length: 5 }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {HEADERS.map((_, cell) => (
        <td key={cell} className="px-4 py-4">
          <div className="h-4 w-full max-w-36 animate-pulse rounded bg-surface-container" />
        </td>
      ))}
    </tr>
  ))
}

function RequestCardSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-hidden="true">
      <div className="h-12 animate-pulse rounded-lg bg-surface-container" />
      <div className="h-20 animate-pulse rounded-lg bg-surface-container" />
    </div>
  )
}

function RequestCard({ request, onView }) {
  const sender = request.sender

  return (
    <article className="min-w-0 space-y-3 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar
          src={sender?.avatarUrl}
          name={sender?.displayName}
          size="md"
        />

        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-body-md font-semibold text-on-surface">
            {sender?.displayName ?? 'Người dùng'}
          </p>
          <p className="break-all text-xs text-on-surface-variant">
            {sender?.email ?? '—'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onView(request)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
        >
          <Eye size={20} />
        </button>
      </div>

      <div className="space-y-3 rounded-lg bg-surface-container-low p-3">
        <div>
          <p className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Lời nhắn
          </p>
          <p className="line-clamp-3 wrap-break-word text-body-sm text-on-surface">
            {request.message || 'Không có lời nhắn.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-label-sm font-semibold text-on-surface-variant">
              Ngày gửi
            </p>
            <p className="text-body-sm text-on-surface">
              {formatShortDate(request.createdAt)}
            </p>
          </div>

          <RequestStatusBadge status={request.status} />
        </div>
      </div>
    </article>
  )
}

function MembershipRequestsTable({
  items,
  isLoading,
  isFetching,
  onView,
}) {
  return (
    <div className="w-full min-w-0">
      {/* Card trên màn hình nhỏ */}
      <div className="divide-y divide-surface-dim/50 xl:hidden">
        {isLoading ? (
          <RequestCardSkeleton />
        ) : (
          items.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              onView={onView}
            />
          ))
        )}
      </div>

      {/* Bảng trên màn hình lớn */}
      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain xl:block">
        <table className="w-full min-w-215 text-left">
          <caption className="sr-only">
            Danh sách yêu cầu tham gia câu lạc bộ
          </caption>

          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {HEADERS.map((header, index) => (
                <th
                  key={index}
                  scope="col"
                  className="px-4 py-3 text-label-md font-semibold tracking-wide text-on-surface-variant uppercase"
                >
                  {header || <span className="sr-only">Thao tác</span>}
                </th>
              ))}
            </tr>
          </thead>

          <tbody
            className={cn(
              'divide-y divide-surface-dim/40 transition-opacity',
              isFetching && !isLoading && 'opacity-60',
            )}
          >
            {isLoading ? (
              <SkeletonRows />
            ) : (
              items.map((request) => {
                const sender = request.sender

                return (
                  <tr
                    key={request.id}
                    className="transition-colors hover:bg-surface-container-low/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          src={sender?.avatarUrl}
                          name={sender?.displayName}
                          size="md"
                        />

                        <div className="min-w-0">
                          <p className="max-w-52 truncate text-body-md font-semibold text-on-surface">
                            {sender?.displayName ?? 'Người dùng'}
                          </p>
                          <p className="max-w-52 truncate text-xs text-on-surface-variant">
                            {sender?.email ?? '—'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="max-w-64 px-4 py-3">
                      <p className="line-clamp-2 wrap-break-word text-body-sm text-on-surface-variant">
                        {request.message || 'Không có lời nhắn.'}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-body-sm text-on-surface-variant">
                      <p>{formatShortDate(request.createdAt)} {formatEventTime(request.createdAt)} </p>
                    </td>

                    <td className="px-4 py-3">
                      <RequestStatusBadge status={request.status} />
                    </td>

                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onView(request)}
                        className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
                      >
                        <Eye size={20} />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default MembershipRequestsTable