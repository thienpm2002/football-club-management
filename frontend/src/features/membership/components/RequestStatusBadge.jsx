import { MEMBERSHIP_REQUEST_STYLES } from '@/features/membership/constants/membershipRequestStyles'

function RequestStatusBadge({ status }) {
  const config = MEMBERSHIP_REQUEST_STYLES[status]

  if (!config) {
    return (
      <span className="inline-flex items-center rounded-full bg-surface-container px-3 py-1 text-label-sm text-on-surface-variant">
        {status || 'Không xác định'}
      </span>
    )
  }

  const { label, Icon, badge } = config

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-sm font-medium ${badge}`}>
      <Icon size={14} strokeWidth={2} />
      {label}
    </span>
  )
}

export default RequestStatusBadge