import { Eye } from 'lucide-react'

import { AuditActionBadge } from '@/features/admin/components/audit/AuditActionIcon'
import { formatAuditTargetType, formatDateTime } from '@/features/admin/lib/admin'
import { cn } from '@/shared/lib/utils'

const HEADERS = [
  'Thời gian',
  'Người thực hiện',
  'Hành động',
  'Đối tượng',
  '',
]

function SkeletonRows() {
  return Array.from({ length: 6 }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {HEADERS.map((_, cell) => (
        <td key={cell} className="px-4 py-4">
          <div className="h-4 w-full max-w-32 animate-pulse rounded bg-surface-container" />
        </td>
      ))}
    </tr>
  ))
}

function AuditCard({ log, onView }) {
  return (
    <article className="min-w-0 space-y-3 p-4">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-on-surface-variant">
            {formatDateTime(log.occurredAt)}
          </p>
          <p className="mt-1 wrap-break-word text-body-md font-semibold text-on-surface">
            {log.actor?.displayName ?? 'Không xác định'}
          </p>
          <p className="break-all text-xs text-on-surface-variant">
            {log.actor?.email ?? '—'}
          </p>
        </div>

        <button
          type="button"
          aria-label={`Xem chi tiết nhật ký ${log.id}`}
          onClick={() => onView(log)}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
        >
          <Eye size={20} />
        </button>
      </div>

      <div className="min-w-0 space-y-2 rounded-lg bg-surface-container-low p-3">
        <div>
          <p className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Hành động
          </p>
          <AuditActionBadge action={log.action} />
        </div>

        <div className="min-w-0">
          <p className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Đối tượng
          </p>
          <p className="wrap-break-word text-body-sm text-on-surface">
            {log.target?.displayName ??
              log.target?.email ??
              `${formatAuditTargetType(log.targetType)} #${log.targetId}`}
          </p>

          <p className="text-xs text-on-surface-variant">
            {formatAuditTargetType(log.targetType)} · #{log.targetId}
          </p>
        </div>
      </div>
    </article>
  )
}

function AuditCardSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-hidden="true">
      <div className="h-12 animate-pulse rounded-lg bg-surface-container" />
      <div className="h-20 animate-pulse rounded-lg bg-surface-container" />
    </div>
  )
}

function AuditTable({ items, isLoading, isFetching, onView }) {
  return (
    <div className="w-full min-w-0">
      <div className="divide-y divide-surface-dim/50 xl:hidden">
        {isLoading ? (
          <AuditCardSkeleton />
        ) : (
          items.map((log) => (
            <AuditCard key={log.id} log={log} onView={onView} />
          ))
        )}
      </div>

      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain xl:block">
        <table className="w-full min-w-240 text-left">
          <caption className="sr-only">Nhật ký hoạt động quản trị</caption>
          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {HEADERS.map((header, index) => (
                <th
                  key={index}
                  scope="col"
                  className="px-4 py-3 text-label-md font-semibold tracking-wide text-on-surface-variant uppercase"
                >
                  {header || <span className="sr-only">Chi tiết</span>}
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
              items.map((log) => (
                <tr
                  key={log.id}
                  className="transition-colors hover:bg-surface-container-low/60"
                >
                  <td className="whitespace-nowrap px-4 py-3 text-body-md text-on-surface-variant">
                    {formatDateTime(log.occurredAt)}
                  </td>

                  <td className="px-4 py-3">
                    <p className="text-body-md font-semibold text-on-surface">
                      {log.actor?.displayName ?? 'Không xác định'}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {log.actor?.email ?? '—'}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <AuditActionBadge action={log.action} />
                  </td>

                  <td className="px-4 py-3">
                    <p className="text-body-md text-on-surface">
                      {log.target?.displayName ??
                        log.target?.email ??
                        `${formatAuditTargetType(log.targetType)} #${log.targetId}`}
                    </p>

                    <p className="text-xs text-on-surface-variant">
                      {formatAuditTargetType(log.targetType)} · #{log.targetId}
                    </p>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      aria-label={`Xem chi tiết nhật ký ${log.id}`}
                      onClick={() => onView(log)}
                      className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
                    >
                      <Eye size={20} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AuditTable
