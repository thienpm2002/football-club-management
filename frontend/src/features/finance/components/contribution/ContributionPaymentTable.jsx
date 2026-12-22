import { useState } from 'react'
import { Popover } from '@base-ui/react/popover'
import {
  CreditCard,
  Eye,
  MoreVertical,
  Receipt,
  XCircle,
  RefreshCw
} from 'lucide-react'

import ContributionPaymentStatus from '@/features/finance/components/contribution/ContributionPaymentStatus'

import {
  PAYMENT_METHOD,
  formatCurrency,
  formatDateTime,
} from '@/features/finance/lib/finance'

function PaymentMethod({ method }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-on-surface">
      <CreditCard
        size={15}
        className="shrink-0 text-on-surface-variant"
      />

      {PAYMENT_METHOD[method] || method || 'Chưa cập nhật'}
    </span>
  )
}

function PaymentActionMenu({
  payment,
  onViewDetail,
  onCancelPayment,
  onRetryPayment
}) {
  const [open, setOpen] = useState(false)

  const canCancel =
    payment.paymentMethod === 'CASH' &&
    payment.status === 'PENDING'

  const RETRYABLE_ONLINE_STATUSES = [
    'PENDING',
    'FAILED',
    'CANCELLED',
    'EXPIRED',
  ]  
   
  const canRetry =
    Boolean(onRetryPayment) &&
    payment.paymentMethod === 'ONLINE_GATEWAY' &&
    RETRYABLE_ONLINE_STATUSES.includes(payment.status)

  function handleRetry() {
    setOpen(false)
    onRetryPayment(payment.id)
  }

  function handleViewDetail() {
    setOpen(false)
    onViewDetail(payment)
  }

  function handleCancel() {
    setOpen(false)
    onCancelPayment(payment)
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        type="button"
        aria-label={`Thao tác giao dịch ${payment.id}`}
        title="Thao tác"
        className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface data-popup-open:bg-surface-container-high"
      >
        <MoreVertical size={19} />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="end"
          sideOffset={6}
          className="z-60"
        >
          <Popover.Popup className="min-w-48 overflow-hidden rounded-xl border border-surface-dim/70 bg-card p-1.5 shadow-xl outline-none animate-in fade-in zoom-in-95 duration-150">
            <button
              type="button"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low"
              onClick={handleViewDetail}
            >
              <Eye
                size={16}
                className="text-on-surface-variant"
              />
              Xem chi tiết
            </button>

            {canRetry && (
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-primary transition-colors hover:bg-primary/5"
                onClick={handleRetry}
              >
                <RefreshCw size={16} />
                Thanh toán lại
              </button>
            )}

            {canCancel && (
              <>
                <div className="my-1 border-t border-surface-dim/50" />

                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-error transition-colors hover:bg-error/5"
                  onClick={handleCancel}
                >
                  <XCircle size={16} />
                  Hủy yêu cầu
                </button>
              </>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

function PaymentCard({
  payment,
  onViewDetail,
  onCancelPayment,
  onRetryPayment
}) {
  return (
    <article className="space-y-3 p-4">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Receipt
            size={17}
            className="shrink-0 text-primary"
          />

          <span className="truncate text-sm font-bold text-on-surface">
            #{payment.id}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <ContributionPaymentStatus status={payment.status} />

          <PaymentActionMenu
            payment={payment}
            onViewDetail={onViewDetail}
            onCancelPayment={onCancelPayment}
            onRetryPayment={onRetryPayment}
          />
        </div>
      </div>

      <div className="grid gap-3 rounded-xl bg-surface-container-low p-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-on-surface-variant">
            Số tiền
          </span>

          <span className="text-sm font-bold text-on-surface">
            {formatCurrency(payment.amount)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-on-surface-variant">
            Phương thức
          </span>

          <PaymentMethod method={payment.paymentMethod} />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-on-surface-variant">
            Mã tham chiếu
          </span>

          <span className="max-w-40 break-all text-right text-xs text-on-surface">
            {payment.paymentReference || '—'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-on-surface-variant">
            Thời gian tạo
          </span>

          <span className="text-right text-xs text-on-surface">
            {formatDateTime(payment.createdAt)}
          </span>
        </div>
      </div>
    </article>
  )
}

function SkeletonRows() {
  return Array.from({ length: 5 }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: 7 }, (_, cell) => (
        <td key={cell} className="px-4 py-4">
          <div className="h-4 w-full max-w-36 animate-pulse rounded bg-surface-container" />
        </td>
      ))}
    </tr>
  ))
}

function PaymentSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-hidden="true">
      <div className="h-5 w-1/2 animate-pulse rounded bg-surface-container" />
      <div className="h-20 animate-pulse rounded-lg bg-surface-container-low" />
    </div>
  )
}

function ContributionPaymentTable({
  items,
  isLoading,
  isFetching,
  onViewDetail,
  onCancelPayment,
  onRetryPayment
}) {
  return (
    <div className="w-full min-w-0">
      {/* Mobile */}
      <div className="divide-y divide-surface-dim/50 lg:hidden">
        {isLoading ? (
          <PaymentSkeleton />
        ) : (
          items.map((payment) => (
            <PaymentCard
              key={payment.id}
              payment={payment}
              onViewDetail={onViewDetail}
              onCancelPayment={onCancelPayment}
              onRetryPayment={onRetryPayment}
            />
          ))
        )}
      </div>

      {/* Desktop */}
      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain lg:block">
        <table className="w-full min-w-240 text-left">
          <caption className="sr-only">
            Lịch sử giao dịch thanh toán của khoản đóng góp
          </caption>

          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {[
                'Mã giao dịch',
                'Phương thức',
                'Số tiền',
                'Trạng thái',
                'Mã tham chiếu',
                'Thời gian tạo',
                'Thao tác',
              ].map((header) => (
                <th
                  key={header}
                  scope="col"
                  className="whitespace-nowrap px-4 py-3 text-label-md font-semibold tracking-wide text-on-surface-variant"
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
              <SkeletonRows />
            ) : (
              items.map((payment) => (
                <tr
                  key={payment.id}
                  className="transition-colors hover:bg-surface-container-low/60"
                >
                  <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-on-surface">
                    #{payment.id}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <PaymentMethod method={payment.paymentMethod} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-on-surface">
                    {formatCurrency(payment.amount)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <ContributionPaymentStatus status={payment.status} />
                  </td>

                  <td className="max-w-48 break-all px-4 py-3 text-xs text-on-surface-variant">
                    {payment.paymentReference || '—'}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-sm text-on-surface-variant">
                    {formatDateTime(payment.createdAt)}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <PaymentActionMenu
                      payment={payment}
                      onViewDetail={onViewDetail}
                      onCancelPayment={onCancelPayment}
                      onRetryPayment={onRetryPayment}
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

export default ContributionPaymentTable
