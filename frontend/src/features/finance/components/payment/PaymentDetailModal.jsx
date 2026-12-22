import {
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Hash,
  Receipt,
  UserRound,
  Wallet,
} from 'lucide-react'

import usePaymentDetail from '@/features/finance/hooks/usePaymentDetail'

import Modal from '@/shared/components/common/Modal'
import DataLoadError from '@/shared/components/common/DataLoadError'

import ContributionPaymentStatus from '@/features/finance/components/contribution/ContributionPaymentStatus'

import {
  PAYMENT_METHOD,
  formatCurrency,
  formatDateTime,
} from '@/features/finance/lib/finance'

function DetailField({ icon: Icon, label, children }) {
  return (
    <div className="flex min-w-0 gap-3 rounded-xl bg-surface-container-low p-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
        <Icon size={17} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-on-surface-variant">
          {label}
        </p>

        <div className="mt-1 wrap-break-word text-sm font-semibold text-on-surface">
          {children ?? '—'}
        </div>
      </div>
    </div>
  )
}

function PaymentDetailSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-24 animate-pulse rounded-xl bg-surface-container-low" />

      <div className="grid gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className="h-16 animate-pulse rounded-xl bg-surface-container-low"
          />
        ))}
      </div>
    </div>
  )
}

function PaymentDetailContent({ payment }) {
  const {
    detail,
    isLoading,
    error,
    reload,
  } = usePaymentDetail(payment)

  if (error) {
    return (
      <DataLoadError
        onRetry={reload}
        message="Không thể tải thông tin chi tiết giao dịch."
      />
    )
  }

  if (isLoading || !detail) {
    return <PaymentDetailSkeleton />
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-primary/15 bg-primary/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-on-surface-variant">
              Tổng số tiền giao dịch
            </p>

            <p className="mt-1 text-2xl font-bold text-on-surface">
              {formatCurrency(detail.amount)}
            </p>
          </div>

          <ContributionPaymentStatus status={detail.status} />
        </div>
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-on-surface">
          Thông tin giao dịch
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          <DetailField
            icon={Hash}
            label="Mã giao dịch"
          >
            #{detail.id}
          </DetailField>

          <DetailField
            icon={Receipt}
            label="Mã khoản đóng góp"
          >
            #{detail.contributionId}
          </DetailField>

          <DetailField
            icon={CreditCard}
            label="Phương thức thanh toán"
          >
            {PAYMENT_METHOD[detail.paymentMethod] ||
              detail.paymentMethod}
          </DetailField>

          <DetailField
            icon={Wallet}
            label="Mã tham chiếu"
          >
            {detail.paymentReference || 'Chưa có'}
          </DetailField>

          <DetailField
            icon={CalendarDays}
            label="Thời gian tạo"
          >
            {formatDateTime(detail.createdAt)}
          </DetailField>

          <DetailField
            icon={CheckCircle2}
            label="Thời gian xác nhận"
          >
            {formatDateTime(detail.confirmedAt)}
          </DetailField>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-on-surface">
          Thông tin khoản đóng góp
        </h3>

        <DetailField
          icon={Receipt}
          label="Đợt đóng góp"
        >
          {detail.contribution?.campaignName || '—'}
        </DetailField>
      </section>

      {detail.confirmer && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-on-surface">
            Người xác nhận
          </h3>

          <DetailField
            icon={UserRound}
            label="Người xác nhận giao dịch"
          >
            {detail.confirmer.displayName || '—'}
          </DetailField>
        </section>
      )}
    </div>
  )
}

function PaymentDetailModal({ payment, onClose }) {
  return (
    <Modal
      open={Boolean(payment)}
      onOpenChange={(open) => !open && onClose()}
      title="Chi tiết giao dịch"
      description={
        payment ? `Thông tin giao dịch #${payment.id}` : ''
      }
      className="max-w-2xl"
    >
      {payment && (
        <PaymentDetailContent payment={payment} />
      )}
    </Modal>
  )
}

export default PaymentDetailModal