import { useState } from 'react'

import {
  Wallet,
  QrCode,
  Banknote,
  LoaderCircle,
  XCircle,
  RefreshCw,
  Clock3,
} from 'lucide-react'

import { Button } from '@/shared/components/ui/button'

import {
  formatCurrency,
} from '@/features/finance/lib/finance'

const PAYMENT_METHODS = [
  {
    value: 'ONLINE_GATEWAY',
    label: 'Thanh toán trực tuyến qua SePay',
    description:
      'Quét mã VietQR và hệ thống tự động xác nhận giao dịch.',
    icon: QrCode,
  },
  {
    value: 'CASH',
    label: 'Thanh toán tiền mặt',
    description:
      'Đóng trực tiếp cho quản lý CLB và chờ xác nhận.',
    icon: Banknote,
  },
]

function ContributionPaymentExecution({
  contribution,
  onPay,
  onCancel,
  isPaying,
  isCancelling,
  pendingPayment = null,
  onRetryPayment,
  isRetrying = false,
}) {
  const [paymentMethod, setPaymentMethod] = useState(
    'ONLINE_GATEWAY',
  )

  if (contribution.status !== 'PENDING') {
    return null
  }

  const hasPendingOnline =
    pendingPayment?.paymentMethod === 'ONLINE_GATEWAY'
  const hasPendingCash =
    pendingPayment?.paymentMethod === 'CASH'
  const hasPending = hasPendingOnline || hasPendingCash

  const busy = isPaying || isCancelling || isRetrying

  return (
    <section className="rounded-2xl border border-surface-dim/70 bg-card p-5 shadow-sm sm:p-6">
      <div className="border-b border-surface-dim/60 pb-4">
        <h2 className="font-bold text-on-surface">
          Thực hiện thanh toán
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          Khoản đóng góp của bạn đang chờ thanh toán.
          {hasPending
            ? ' Bạn đang có một giao dịch chưa hoàn tất.'
            : ' Vui lòng chọn phương thức thanh toán phù hợp.'}
        </p>
      </div>

      <div className="mt-5">
        <p className="text-sm font-semibold text-on-surface">
          Số tiền cần thanh toán
        </p>

        <p className="mt-2 text-2xl font-bold text-primary">
          {formatCurrency(contribution.amount)}
        </p>
      </div>

      {hasPending ? (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-outline-variant bg-surface-container-low p-4">
          <Clock3
            size={20}
            className="mt-0.5 shrink-0 text-primary"
          />

          <div className="min-w-0 text-sm leading-relaxed text-on-surface-variant">
            {hasPendingOnline ? (
              <>
                <p className="font-semibold text-on-surface">
                  Bạn có giao dịch trực tuyến đang chờ thanh toán.
                </p>
                <p className="mt-1">
                  Nếu bạn đã rời khỏi cổng SePay, hãy bấm
                  {' '}<b>Thanh toán lại</b> để tạo phiên thanh
                  toán mới. Nếu bạn đã chuyển khoản, hệ thống sẽ
                  kiểm tra và ghi nhận giao dịch trước đó.
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold text-on-surface">
                  Bạn có yêu cầu tiền mặt đang chờ quản lý xác nhận.
                </p>
                <p className="mt-1">
                  Muốn đổi phương thức, hãy hủy yêu cầu này trong
                  mục Lịch sử thanh toán bên dưới rồi tạo lại.
                </p>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {PAYMENT_METHODS.map((method) => {
            const Icon = method.icon
            const selected = paymentMethod === method.value

            return (
              <button
                key={method.value}
                type="button"
                disabled={busy}
                onClick={() => setPaymentMethod(method.value)}
                aria-pressed={selected}
                className={[
                  'flex min-w-0 items-start gap-3 rounded-xl border-2 p-4 text-left transition',
                  selected
                    ? 'border-primary bg-primary/5'
                    : 'border-surface-dim hover:border-primary/40',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                ].join(' ')}
              >
                <Icon
                  size={22}
                  className="mt-0.5 shrink-0 text-primary"
                />

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-on-surface">
                    {method.label}
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
                    {method.description}
                  </p>
                </div>

                <span
                  className={[
                    'mt-1 size-4 shrink-0 rounded-full border-2',
                    selected
                      ? 'border-primary bg-primary ring-2 ring-primary/20'
                      : 'border-outline',
                  ].join(' ')}
                />
              </button>
            )
          })}
        </div>
      )}

      <div className="mt-5 flex flex-col-reverse justify-between gap-3 border-t border-surface-dim/60 pt-5 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="outline"
          size="cta"
          disabled={busy || hasPending}
          onClick={onCancel}
          title={
            hasPending
              ? 'Hãy xử lý giao dịch đang chờ trước khi hủy khoản đóng góp.'
              : undefined
          }
          className="border-error text-error hover:bg-error/5"
        >
          <XCircle size={17} />
          Hủy khoản đóng góp
        </Button>

        {hasPendingOnline ? (
          <Button
            type="button"
            size="cta"
            disabled={busy}
            onClick={() => onRetryPayment?.(pendingPayment.id)}
          >
            {isRetrying ? (
              <>
                <LoaderCircle className="animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <RefreshCw size={17} />
                Thanh toán lại
              </>
            )}
          </Button>
        ) : !hasPendingCash ? (
          <Button
            type="button"
            size="cta"
            disabled={busy}
            onClick={() => onPay(paymentMethod)}
          >
            {isPaying ? (
              <>
                <LoaderCircle className="animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <Wallet size={17} />
                Thanh toán ngay
              </>
            )}
          </Button>
        ) : null}
      </div>
    </section>
  )
}

export default ContributionPaymentExecution