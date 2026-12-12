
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

function StatusLabel({ status }) {
  const active = status === 'ACTIVE'

  return (
    <span
      className={[
        'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold',
        active
          ? 'bg-primary-soft text-primary'
          : 'bg-surface-container text-on-surface-variant',
      ].join(' ')}
    >
      {active ? 'Đang là thành viên' : 'Đã rời CLB'}
    </span>
  )
}

function ManagerMemberDetailDrawer({
  open,
  member,
  loading,
  error,
  onRetry,
  onClose,
}) {
  const approvedBy =
    typeof member?.approvedBy === 'object'
      ? member.approvedBy?.displayName
      : member?.approvedBy

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Chi tiết thành viên"
      description={
        member
          ? `Mã thành viên: ${member.membershipId}`
          : 'Thông tin thành viên câu lạc bộ'
      }
      className="max-w-lg"
    >
      {error ? (
        <DataLoadError onRetry={onRetry} />
      ) : loading || !member ? (
        <div className="space-y-5" aria-busy="true">
          <div className="h-20 animate-pulse rounded-lg bg-surface-container" />
          <div className="h-32 animate-pulse rounded-lg bg-surface-container" />
          <div className="h-28 animate-pulse rounded-lg bg-surface-container" />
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
                Mã người dùng: {member.userId}
              </p>

              <div className="mt-2">
                <StatusLabel status={member.status} />
              </div>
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
              Thông tin thành viên
            </h4>

            <dl className="grid grid-cols-1 gap-4">
              <DetailField label="Ngày gia nhập">
                {formatShortDate(member.joinedAt)}
              </DetailField>

              <DetailField label="Người duyệt">
                {approvedBy}
              </DetailField>

              {member.leftAt && (
                <DetailField label="Ngày rời CLB">
                  {formatShortDate(member.leftAt)}
                </DetailField>
              )}
            </dl>
          </section>
        </div>
      )}
    </Drawer>
  )
}

export default ManagerMemberDetailDrawer
