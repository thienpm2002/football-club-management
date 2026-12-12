import UserAvatar from '@/shared/components/common/UserAvatar'
import Drawer from '@/shared/components/common/Drawer'
import DataLoadError from '@/shared/components/common/DataLoadError'
import { formatShortDate } from '@/shared/lib/utils'

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-label-sm font-semibold tracking-wide text-on-surface-variant uppercase">
        {label}
      </dt>

      <dd className="mt-1 wrap-break-word text-body-md text-on-surface">
        {children || '—'}
      </dd>
    </div>
  )
}

// Tính khoảng thời gian giữa ngày gia nhập và ngày rời CLB.
function formatMembershipDuration(joinedAt, leftAt) {
  if (!joinedAt || !leftAt) return '—'

  const start = new Date(joinedAt)
  const end = new Date(leftAt)

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    return '—'
  }

  let years = end.getFullYear() - start.getFullYear()
  let months = end.getMonth() - start.getMonth()
  let days = end.getDate() - start.getDate()

  if (days < 0) {
    months -= 1

    const daysInPreviousMonth = new Date(
      end.getFullYear(),
      end.getMonth(),
      0,
    ).getDate()

    days += daysInPreviousMonth
  }

  if (months < 0) {
    years -= 1
    months += 12
  }

  const parts = []

  if (years > 0) parts.push(`${years} năm`)
  if (months > 0) parts.push(`${months} tháng`)
  if (days > 0) parts.push(`${days} ngày`)

  return parts.length > 0 ? parts.join(' ') : 'Dưới 1 ngày'
}

function getApprovedByName(approvedBy) {
  if (!approvedBy) return null

  if (typeof approvedBy === 'string') {
    return approvedBy
  }

  return (
    approvedBy.displayName ||
    approvedBy.name ||
    null
  )
}

function ManagerMemberHistoryDetailDrawer({
  open,
  member,
  loading,
  error,
  onRetry,
  onClose,
}) {
  const approvedBy = getApprovedByName(member?.approvedBy)

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Chi tiết lịch sử thành viên"
      description={
        member
          ? `Mã thành viên: ${member.membershipId}`
          : 'Thông tin quá trình tham gia CLB'
      }
      className="max-w-lg"
    >
      {error ? (
        <DataLoadError onRetry={onRetry} />
      ) : loading || !member ? (
        <div className="space-y-5" aria-busy="true">
          <div className="h-20 animate-pulse rounded-lg bg-surface-container" />
          <div className="h-32 animate-pulse rounded-lg bg-surface-container" />
          <div className="h-32 animate-pulse rounded-lg bg-surface-container" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex min-w-0 items-center gap-4">
            <UserAvatar
              src={member.avatarUrl}
              name={member.displayName}
              size="lg"
            />

            <div className="min-w-0">
              <h3 className="wrap-break-word text-title-md font-bold text-on-surface">
                {member.displayName || 'Thành viên'}
              </h3>

              <p className="mt-1 text-body-sm text-on-surface-variant">
                Mã người dùng: {member.userId ?? '—'}
              </p>

              <span className="mt-2 inline-flex rounded-full bg-surface-container px-2.5 py-1 text-xs font-semibold text-on-surface-variant">
                Đã rời CLB
              </span>
            </div>
          </div>

          <section className="space-y-4 rounded-xl border border-surface-dim/60 p-4">
            <h4 className="text-label-md font-bold tracking-wider text-on-surface uppercase">
              Thông tin liên hệ
            </h4>

            <dl className="grid grid-cols-1 gap-4">
              <DetailField label="Email">
                {member.email}
              </DetailField>

              <DetailField label="Số điện thoại">
                {member.phone}
              </DetailField>
            </dl>
          </section>

          <section className="space-y-4 rounded-xl border border-surface-dim/60 p-4">
            <h4 className="text-label-md font-bold tracking-wider text-on-surface uppercase">
              Quá trình tham gia CLB
            </h4>

            <dl className="grid grid-cols-1 gap-4">
              <DetailField label="Ngày gia nhập">
                {formatShortDate(member.joinedAt)}
              </DetailField>

              <DetailField label="Ngày rời CLB">
                {formatShortDate(member.leftAt)}
              </DetailField>

              <DetailField label="Thời gian gắn bó">
                {formatMembershipDuration(
                  member.joinedAt,
                  member.leftAt,
                )}
              </DetailField>

              <DetailField label="Người duyệt tham gia">
                {approvedBy}
              </DetailField>
            </dl>
          </section>
        </div>
      )}
    </Drawer>
  )
}

export default ManagerMemberHistoryDetailDrawer
