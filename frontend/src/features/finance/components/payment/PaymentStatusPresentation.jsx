import { Link } from 'react-router-dom'
import { ArrowLeft, Wallet } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import { ROUTES } from '@/routes/paths'

import {
  formatCurrency,
  formatDateTime,
} from '@/features/finance/lib/finance'

export function StatusHeader({
  icon: Icon,
  iconClass,
  badge,
  badgeClass,
  title,
  description,
  spinning = false,
}) {
  return (
    <div className="flex min-w-0 flex-col items-center text-center">
      <div
        className={[
          'mb-4 flex size-16 shrink-0 items-center justify-center rounded-full',
          iconClass,
        ].join(' ')}
      >
        <Icon
          size={36}
          className={spinning ? 'animate-spin' : ''}
        />
      </div>

      <span
        className={[
          'mb-2 inline-flex max-w-full items-center justify-center rounded px-3 py-1 text-center text-xs font-semibold tracking-wide',
          badgeClass,
        ].join(' ')}
      >
        {badge}
      </span>

      <h1 className="mb-2 max-w-full text-xl font-bold leading-tight text-on-surface sm:text-2xl">
        {title}
      </h1>

      <p className="max-w-md text-sm leading-relaxed text-on-surface-variant">
        {description}
      </p>
    </div>
  )
}

function DetailRow({
  label,
  children,
  breakAll = false,
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-1 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:items-center sm:gap-4">
      <dt className="min-w-0 text-sm text-on-surface-variant">
        {label}
      </dt>

      <dd
        className={[
          'min-w-0 text-left text-sm font-semibold text-on-surface sm:text-right',
          breakAll ? 'break-all' : 'wrap-break-word',
        ].join(' ')}
      >
        {children || '—'}
      </dd>
    </div>
  )
}

export function PaymentSummary({
  payment,
  showConfirmation = false,
}) {
  return (
    <div className="mt-6 min-w-0 rounded-xl border border-outline-variant/60 bg-surface-container-low p-4 sm:p-5">
      <div className="mb-4 flex min-w-0 flex-col items-center justify-center border-b border-outline-variant/70 pb-4">
        <span className="mb-1 text-xs text-on-surface-variant">
          Số tiền thanh toán
        </span>

        <span className="max-w-full wrap-break-word text-center text-2xl font-bold text-primary">
          {formatCurrency(payment?.amount)}
        </span>
      </div>

      <dl className="min-w-0 divide-y divide-outline-variant/40">
        <DetailRow label="Mã giao dịch" breakAll>
          {payment?.paymentReference}
        </DetailRow>

        <DetailRow label="Khoản đóng góp">
          {payment?.contribution?.campaignName}
        </DetailRow>

        <DetailRow label="Phương thức">
          <span className="inline-flex min-w-0 items-center gap-2 sm:justify-end">
            <Wallet size={16} className="shrink-0" />
            <span>Trực tuyến (SePay)</span>
          </span>
        </DetailRow>

        <DetailRow label="Thời gian tạo">
          {formatDateTime(payment?.createdAt)}
        </DetailRow>

        {showConfirmation && (
          <DetailRow label="Thời gian xác nhận">
            {formatDateTime(payment?.confirmedAt)}
          </DetailRow>
        )}
      </dl>
    </div>
  )
}

export function PaymentActions({
  contributionId,
  onRetry,
  isRetrying = false,
  showRetry = false,
}) {
  return (
    <div className="mt-6 grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
      {showRetry && (
        <Button
          type="button"
          size="cta"
          disabled={isRetrying}
          onClick={onRetry}
          className="h-auto min-h-11 w-full min-w-0 whitespace-normal px-4 py-3 text-center leading-snug"
        >
          {isRetrying ? (
            <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <span className="shrink-0">↻</span>
          )}

          <span className="min-w-0">
            {isRetrying
              ? 'Đang xử lý...'
              : 'Thanh toán lại'}
          </span>
        </Button>
      )}

      <Link
        to={
          contributionId
            ? ROUTES.FINANCE_CONTRIBUTION_DETAIL(contributionId)
            : ROUTES.FINANCE_CONTRIBUTIONS
        }
        className={[
          'inline-flex min-h-11 w-full min-w-0 items-center justify-center gap-2',
          'rounded-lg border border-outline-variant bg-surface-container-lowest',
          'px-4 py-3 text-center text-sm font-semibold leading-snug text-on-surface',
          'transition-colors hover:bg-surface-container-low',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        ].join(' ')}
      >
        <ArrowLeft size={17} className="shrink-0" />

        <span className="min-w-0">
          Quay lại khoản đóng góp
        </span>
      </Link>
    </div>
  )
}
