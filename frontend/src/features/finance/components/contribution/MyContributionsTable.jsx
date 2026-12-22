import { CalendarDays, ReceiptText } from 'lucide-react'

import {
  formatCurrency,
  formatDate,
} from '@/features/finance/lib/finance'

import ContributionRowActions from '@/features/finance/components/contribution/ContributionRowActions'

const CONTRIBUTION_STATUS = {
  PENDING: {
    label: 'Chưa thanh toán',
    className: 'bg-amber-100 text-amber-800',
  },
  CONFIRMED: {
    label: 'Đã xác nhận',
    className: 'bg-green-100 text-green-800',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'bg-red-100 text-red-700',
  },
}

const CONTRIBUTION_TYPE = {
  NORMAL: 'Thông thường',
  OPENING_BALANCE: 'Số dư đầu kỳ',
}

function ContributionStatus({ status }) {
  const config = CONTRIBUTION_STATUS[status]

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        config?.className ?? 'bg-surface-container text-on-surface-variant'
      }`}
    >
      {config?.label ?? status ?? 'Chưa cập nhật'}
    </span>
  )
}

function ContributionCardSkeleton() {
  return (
    <div
      className="animate-pulse space-y-4 rounded-xl border border-surface-dim/60 bg-card p-4"
      aria-hidden="true"
    >
      <div className="h-5 w-2/3 rounded bg-surface-container" />
      <div className="h-4 w-1/3 rounded bg-surface-container-low" />
      <div className="h-12 rounded-lg bg-surface-container-low" />
      <div className="h-4 w-1/2 rounded bg-surface-container-low" />
    </div>
  )
}

function ContributionRowsSkeleton() {
  return Array.from({ length: 6 }, (_, index) => (
    <tr key={index} aria-hidden="true">
      {Array.from({ length: 6 }, (_, cell) => (
        <td key={cell} className="px-4 py-4">
          <div className="h-4 w-full max-w-36 animate-pulse rounded bg-surface-container" />
        </td>
      ))}
    </tr>
  ))
}

function ContributionCard({ 
    contribution,
    onView,
    onEdit,
    onReopen,
    onCancel, 
}) {
  return (
    <article className="min-w-0 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <ReceiptText size={19} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="wrap-break-word font-bold text-on-surface">
            {contribution.campaignName || 'Đợt đóng góp'}
          </h3>

          <p className="mt-1 text-xs text-on-surface-variant">
            Mã khoản đóng góp: #{contribution.id}
          </p>
        </div>

        <ContributionRowActions
            contribution={contribution}
            onView={onView}
            onEdit={onEdit}
            onReopen={onReopen}
            onCancel={onCancel}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <ContributionStatus status={contribution.status} />

        <span className="text-xs text-on-surface-variant">
          {CONTRIBUTION_TYPE[contribution.contributionType] ??
            'Đóng góp'}
        </span>
      </div>

      <div className="mt-4 rounded-lg bg-surface-container-low p-3">
        <p className="text-xs font-medium text-on-surface-variant">
          Số tiền đóng góp
        </p>

        <p className="mt-1 text-lg font-bold tabular-nums text-on-surface">
          {formatCurrency(contribution.amount)}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-on-surface-variant">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={14} />
          Ngày tạo: {formatDate(contribution.createdAt)}
        </span>

        {contribution.confirmedAt && (
          <span>
            Xác nhận: {formatDate(contribution.confirmedAt)}
          </span>
        )}
      </div>

      {contribution.note && (
        <p className="mt-3 border-t border-surface-dim/50 pt-3 text-sm leading-relaxed text-on-surface-variant">
          Ghi chú: {contribution.note}
        </p>
      )}

      {contribution.status === 'CANCELLED' &&
        contribution.cancellationReason && (
          <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm leading-relaxed text-red-700">
            Lý do hủy: {contribution.cancellationReason}
          </p>
        )}
    </article>
  )
}

function MyContributionsTable({
  items,
  isLoading,
  isFetching,
  onView,
  onEdit,
  onReopen,
  onCancel,
}) {
  return (
    <div className="w-full min-w-0">
      {/* Mobile và tablet: Card */}
      <div
        className={[
          'grid min-w-0 grid-cols-1 gap-3 transition-opacity xl:hidden',
          isFetching && !isLoading ? 'opacity-60' : '',
        ].join(' ')}
      >
        {isLoading ? (
          Array.from({ length: 3 }, (_, index) => (
            <ContributionCardSkeleton key={index} />
          ))
        ) : (
          items.map((contribution) => (
            <ContributionCard
                key={contribution.id}
                contribution={contribution}
                onView={onView}
                onEdit={onEdit}
                onReopen={onReopen}
                onCancel={onCancel}
            />
          ))
        )}
      </div>

      {/* Desktop: Table */}
      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain xl:block">
        <table className="w-full min-w-180 border-collapse text-left">
          <caption className="sr-only">
            Danh sách khoản đóng góp của tôi
          </caption>

          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {[
                'Đợt đóng góp',
                'Loại đóng góp',
                'Số tiền',
                'Trạng thái',
                'Ngày tạo',
                '',
              ].map((header) => (
                <th
                  key={header}
                  scope="col"
                  className="px-4 py-3 text-xs font-semibold tracking-wide text-on-surface-variant"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody
            className={[
              'divide-y divide-surface-dim/40 transition-opacity',
              isFetching && !isLoading ? 'opacity-60' : '',
            ].join(' ')}
          >
            {isLoading ? (
              <ContributionRowsSkeleton />
            ) : (
              items.map((contribution) => (
                <tr
                  key={contribution.id}
                  className="transition-colors hover:bg-surface-container-low/50"
                >
                  <td className="px-4 py-4">
                    <p className="font-semibold text-on-surface">
                      {contribution.campaignName || 'Đợt đóng góp'}
                    </p>

                    <p className="mt-1 text-xs text-on-surface-variant">
                      Mã khoản đóng góp: #{contribution.id}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 text-sm text-on-surface-variant">
                    {CONTRIBUTION_TYPE[contribution.contributionType] ??
                      'Đóng góp'}
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold tabular-nums text-on-surface">
                    {formatCurrency(contribution.amount)}
                  </td>

                  <td className="px-4 py-4">
                    <ContributionStatus status={contribution.status} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 text-sm text-on-surface-variant">
                    {formatDate(contribution.createdAt)}
                  </td>

                  <td className="px-4 py-4 text-right">
                    <ContributionRowActions
                        contribution={contribution}
                        onView={onView}
                        onEdit={onEdit}
                        onReopen={onReopen}
                        onCancel={onCancel}
                    />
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

export default MyContributionsTable
