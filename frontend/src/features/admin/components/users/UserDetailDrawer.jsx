import { ShieldAlert, UserCog } from 'lucide-react'

import AuditActionIcon from '@/features/admin/components/audit/AuditActionIcon'
import {
  RoleBadge,
  AccountStatusBadge,
  VerifiedBadge,
} from '@/features/admin/components/UserBadges'
import DataLoadError from '@/shared/components/common/DataLoadError'
import Drawer from '@/shared/components/common/Drawer'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { Button } from '@/shared/components/ui/button'
import useAsyncData from '@/shared/hooks/useAsyncData'
import { AUDIT_ACTIONS, formatDateTime } from '@/features/admin/lib/admin'
import { formatRelativeTime } from '@/shared/lib/utils'
import auditRecordService from '@/features/admin/services/auditRecord.service'

function InfoRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="text-body-sm text-on-surface-variant">{label}</dt>
      <dd className="min-w-0 text-right text-body-md font-medium text-on-surface">{children}</dd>
    </div>
  )
}

function DrawerLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="flex items-center gap-4">
        <div className="size-16 animate-pulse rounded-full bg-surface-container" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-36 animate-pulse rounded bg-surface-container" />
          <div className="h-4 w-20 animate-pulse rounded bg-surface-container" />
          <div className="h-5 w-28 animate-pulse rounded bg-surface-container" />
        </div>
      </div>

      <div className="space-y-4">
        <div className="h-5 w-40 animate-pulse rounded bg-surface-container" />
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-12 animate-pulse rounded-lg bg-surface-container"
          />
        ))}
      </div>
    </div>
  )
}

function DrawerBody({ user }) {
  const anonymized = user.accountStatus === 'ANONYMIZED'
  // Tải lại lịch sử khi vai trò/trạng thái vừa đổi.
  const history = useAsyncData(() => auditRecordService.listByTarget(user.id, 3), `${user.id}:${user.role}:${user.accountStatus}`)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <UserAvatar src={user.avatarUrl} name={anonymized ? '' : user.displayName} size="lg" />
        <div className="min-w-0">
          <h3 className="truncate text-title-md font-bold text-on-surface">{user.displayName}</h3>
          <p className="text-body-sm text-on-surface-variant">{user.id}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <RoleBadge role={user.role} />
            <AccountStatusBadge accountStatus={user.accountStatus} />
          </div>
        </div>
      </div>

      <section>
        <h4 className="mb-1 text-label-md font-bold tracking-wider text-on-surface uppercase">Thông tin tài khoản</h4>
        <dl className="divide-y divide-surface-dim/40">
          <InfoRow label="Email">
            <span className="block break-all">{user.email}</span>
            {!anonymized && <VerifiedBadge verified={user.emailVerified} />}
          </InfoRow>
          <InfoRow label="Số điện thoại">
            {user.phone || 'Chưa cập nhật'}
          </InfoRow>

          <InfoRow label="Trạng thái thành viên">
            {user.membershipStatus || 'Chưa là thành viên'}
          </InfoRow>

          <InfoRow label="Ngày tạo">
            {formatDateTime(user.createdAt)}
          </InfoRow>

          <InfoRow label="Cập nhật lần cuối">
            {formatDateTime(user.updatedAt)}
          </InfoRow>
        </dl>
      </section>

      <section>
        <h4 className="mb-3 text-label-md font-bold tracking-wider text-on-surface uppercase">Hoạt động quản trị gần đây</h4>

        {history.error ? (
          <DataLoadError onRetry={history.reload} />
        ) : history.isLoading ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1].map((key) => (
              <div
                key={key}
                className="h-12 animate-pulse rounded-lg bg-surface-container"
              />
            ))}
          </div>
        ) : history.data?.length ? (
          <ul className="space-y-3">
            {history.data.map((log) => (
              <li
                key={log.id}
                className="flex items-start gap-3 rounded-lg bg-surface-container-low p-3"
              >
                <AuditActionIcon action={log.action} />

                <div className="min-w-0">
                  <p className="text-body-sm font-semibold text-on-surface">
                    {AUDIT_ACTIONS[log.action]?.label ?? log.action}
                  </p>

                  <p className="text-body-sm text-on-surface-variant">
                    {log.summary}
                  </p>

                  <p className="mt-0.5 text-xs text-outline">
                    {log.actor?.displayName ?? 'Không xác định'}
                    {' • '}
                    {formatRelativeTime(log.occurredAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg bg-surface-container-low p-3 text-body-sm text-on-surface-variant">
            Chưa có thao tác quản trị nào với tài khoản này.
          </p>
        )}
      </section>
    </div>
  )
}

// user = null thì đóng. isSelf: tài khoản đang đăng nhập (không cho tự đổi).
function UserDetailDrawer({
  open,
  user,
  isSelf,
  loading,
  error,
  onRetry,
  onClose,
  onChangeRole,
  onChangeStatus,
}) {
  const canModify = user && !isSelf && user.accountStatus !== 'ANONYMIZED'

  return (
    <Drawer
      open={open}
      onOpenChange={(nextOpen) => !nextOpen && onClose()}
      title="Chi tiết người dùng"
      description="Thông tin tài khoản và lịch sử tác động của quản trị viên"
      footer={
        canModify && (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button
              type="button"
              variant="soft"
              size="lg"
              onClick={() => onChangeStatus(user)}
            >
              <ShieldAlert />
              Đổi trạng thái
            </Button>

            <Button
              type="button"
              size="lg"
              onClick={() => onChangeRole(user)}
            >
              <UserCog />
              Đổi vai trò
            </Button>
          </div>
        )
      }
    >
      {loading ? (
        <DrawerLoading />
      ) : error ? (
        <DataLoadError onRetry={onRetry} />
      ) : user ? (
        <DrawerBody user={user} />
      ) : null}
    </Drawer>
  )
}

export default UserDetailDrawer