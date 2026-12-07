import { Link } from 'react-router-dom'
import { ArrowRight, Lock, UserCheck, Users } from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import AuditActionIcon from '@/features/admin/components/audit/AuditActionIcon'
import DataLoadError from '@/shared/components/common/DataLoadError'
import ManagementStatCard from '@/shared/components/management/ManagementStatCard'
import useAsyncData from '@/shared/hooks/useAsyncData'
import adminDashboardService from '@/features/admin/services/admin-dashboard.service'
import auditRecordService from '@/features/admin/services/auditRecord.service'
import { AUDIT_ACTIONS } from '@/features/admin/lib/admin'
import { formatRelativeTime } from '@/shared/lib/utils'
import { ROUTES } from '@/routes/paths'

function DashboardPage() {
  const stats = useAsyncData(
    () => adminDashboardService.getSummary(),
    'dashboard-summary',
  )

  const recent = useAsyncData(
    () => auditRecordService.recent(5),
    'recent-audit-records',
  )

  const data = stats.data

  const activeRate =
    data && data.totalUsers > 0
      ? Math.round((data.activeUsers / data.totalUsers) * 100)
      : 0

  return (
    <>
      <ManagementPageHeader
        title="Tổng quan"
        description="Số liệu nhanh về tài khoản và hoạt động quản trị gần đây."
      />

      {stats.error ? (
        <div className="mb-6">
          <DataLoadError onRetry={stats.reload} />
        </div>
      ) : (
        <section
          aria-label="Số liệu người dùng"
          className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <ManagementStatCard
            icon={Users}
            label="Tổng số người dùng"
            value={data?.totalUsers}
            tone="secondary"
            isLoading={stats.isLoading}
          />

          <ManagementStatCard
            icon={UserCheck}
            label="Đang hoạt động"
            value={data?.activeUsers}
            caption={data ? `Chiếm ${activeRate}% tổng số` : undefined}
            tone="primary"
            isLoading={stats.isLoading}
          />

          <ManagementStatCard
            icon={Lock}
            label="Tài khoản bị hạn chế"
            value={data?.restrictedUsers}
            caption="Bao gồm khóa, vô hiệu hóa và ẩn danh"
            tone="warning"
            isLoading={stats.isLoading}
          />
        </section>
      )}

      <section className="rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-surface-dim/50 px-5 py-4">
          <h2 className="text-title-md font-bold text-on-surface">
            Hoạt động quản trị gần đây
          </h2>

          <Link
            to={ROUTES.ADMIN_AUDIT_LOGS}
            className="flex items-center gap-1 text-body-sm font-semibold text-primary hover:underline"
          >
            Xem toàn bộ nhật ký
            <ArrowRight size={16} />
          </Link>
        </div>

        {recent.error ? (
          <div className="p-6">
            <DataLoadError onRetry={recent.reload} />
          </div>
        ) : recent.isLoading ? (
          <div className="space-y-3 p-5" aria-busy="true">
            {[0, 1, 2].map((key) => (
              <div
                key={key}
                className="h-14 animate-pulse rounded-lg bg-surface-container"
              />
            ))}
          </div>
        ) : !recent.data?.length ? (
          <p className="p-6 text-center text-body-md text-on-surface-variant">
            Chưa có hoạt động quản trị nào.
          </p>
        ) : (
          <ul className="divide-y divide-surface-dim/40">
            {recent.data.map((log) => (
              <li
                key={log.id}
                className="flex min-w-0 items-start gap-3 px-5 py-4"
              >
                <AuditActionIcon action={log.action} />

                <div className="min-w-0 flex-1">
                  <p className="text-body-md text-on-surface">
                    <span className="font-semibold">
                      {AUDIT_ACTIONS[log.action]?.label ?? log.action}
                    </span>
                    {' — '}
                    {log.target?.displayName ??
                      `${log.targetType} #${log.targetId}`}
                  </p>

                  <p className="mt-0.5 text-body-sm text-on-surface-variant">
                    Người thực hiện: {log.actor?.displayName ?? 'Không xác định'}
                    {log.actor?.email ? ` • ${log.actor.email}` : ''}
                  </p>
                </div>

                <span className="shrink-0 text-xs font-medium text-outline">
                  {formatRelativeTime(log.occurredAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

export default DashboardPage
