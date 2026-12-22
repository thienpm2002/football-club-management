import {
  CONTRIBUTION_STATUS,
  PAYMENT_STATUS,
} from '@/features/finance/lib/finance'

function ContributionPaymentStatus({
  status,
  type = 'payment',
}) {
  const config =
    type === 'contribution'
      ? CONTRIBUTION_STATUS[status]
      : PAYMENT_STATUS[status]

  if (!config) {
    return (
      <span className="text-sm text-on-surface-variant">
        {status || 'Chưa cập nhật'}
      </span>
    )
  }

  return (
    <span
      className={[
        'inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold',
        config.className,
      ].join(' ')}
    >
      {config.label}
    </span>
  )
}

export default ContributionPaymentStatus
