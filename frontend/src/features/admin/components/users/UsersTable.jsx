import UserRowActions from '@/features/admin/components/users/UserRowActions'
import {
  RoleBadge,
  AccountStatusBadge,
  VerifiedBadge,
} from '@/features/admin/components/UserBadges'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { formatShortDate } from '@/shared/lib/utils'
import { cn } from '@/shared/lib/utils'

const HEADERS = ['Người dùng', 'Email', 'Vai trò', 'Trạng thái', 'Ngày tạo', '']

function SkeletonRows() {
  return Array.from({ length: 6 }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {HEADERS.map((_, cell) => (
        <td key={cell} className="px-4 py-4">
          <div className="h-4 w-full max-w-32 animate-pulse rounded bg-surface-container" />
        </td>
      ))}
    </tr>
  ))
}

function UserCardSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-hidden="true">
      <div className="h-12 w-full animate-pulse rounded-lg bg-surface-container" />
      <div className="h-16 w-full animate-pulse rounded-lg bg-surface-container" />
    </div>
  )
}

function UserCard({ user, self, onView, onChangeRole, onChangeStatus }) {
  const anonymized = user.accountStatus === 'ANONYMIZED'

  return (
    <article className="min-w-0 space-y-3 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar
          src={user.avatarUrl}
          name={anonymized ? '' : user.displayName}
          size="md"
        />

        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-body-md font-semibold text-on-surface">
            {user.displayName}
            {self && (
              <span className="ml-2 inline-block rounded bg-primary-soft px-1.5 py-0.5 text-label-sm font-bold text-primary">
                Bạn
              </span>
            )}
          </p>
          <p className="text-xs text-on-surface-variant">
            Mã người dùng: {user.id}
          </p>
        </div>

        <div className="shrink-0">
          <UserRowActions
            user={user}
            isSelf={self}
            onView={onView}
            onChangeRole={onChangeRole}
            onChangeStatus={onChangeStatus}
          />
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-3 rounded-lg bg-surface-container-low p-3">
        <div className="min-w-0">
          <p className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Email
          </p>
          <p className="break-all text-body-sm text-on-surface">
            {user.email}
          </p>
          {!anonymized && (
            <div className="mt-1">
              <VerifiedBadge verified={user.emailVerified} />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RoleBadge role={user.role} />
          <AccountStatusBadge accountStatus={user.accountStatus} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm">
          <span className="text-on-surface-variant">Ngày tạo</span>
          <span className="font-medium text-on-surface">
            {formatShortDate(user.createdAt)}
          </span>
        </div>
      </div>
    </article>
  )
}

// Mobile dùng card; từ md trở lên dùng table.
function UsersTable({
  items,
  isLoading,
  isFetching,
  isSelf,
  onView,
  onChangeRole,
  onChangeStatus,
}) {
  return (
    <div className="w-full min-w-0">
      <div className="divide-y divide-surface-dim/50 xl:hidden">
        {isLoading ? (
          <UserCardSkeleton />
        ) : (
          items.map((user) => (
            <UserCard
              key={user.id}
              user={user}
              self={isSelf(user)}
              onView={onView}
              onChangeRole={onChangeRole}
              onChangeStatus={onChangeStatus}
            />
          ))
        )}
      </div>

      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain xl:block">
        <table className="w-full min-w-215 text-left">
          <caption className="sr-only">Danh sách người dùng</caption>
          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {HEADERS.map((header, index) => (
                <th
                  key={index}
                  scope="col"
                  className="px-4 py-3 text-label-md font-semibold tracking-wide text-on-surface-variant uppercase"
                >
                  {header || <span className="sr-only">Thao tác</span>}
                </th>
              ))}
            </tr>
          </thead>

          <tbody
            className={cn(
              'divide-y divide-surface-dim/40 transition-opacity',
              isFetching && !isLoading && 'opacity-60',
            )}
          >
            {isLoading ? (
              <SkeletonRows />
            ) : (
              items.map((user) => {
                const self = isSelf(user)
                const anonymized = user.accountStatus === 'ANONYMIZED'

                return (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-surface-container-low/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          src={user.avatarUrl}
                          name={anonymized ? '' : user.displayName}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-body-md font-semibold text-on-surface">
                            {user.displayName}
                            {self && (
                              <span className="ml-2 rounded bg-primary-soft px-1.5 py-0.5 text-label-sm font-bold text-primary">
                                Bạn
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-on-surface-variant">
                            {user.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <p className="max-w-64 truncate text-body-md text-on-surface">
                        {user.email}
                      </p>
                      {!anonymized && (
                        <VerifiedBadge verified={user.emailVerified} />
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <RoleBadge role={user.role} />
                    </td>

                    <td className="px-4 py-3">
                      <AccountStatusBadge accountStatus={user.accountStatus} />
                    </td>

                    <td className="px-4 py-3 text-body-md text-on-surface-variant">
                      {formatShortDate(user.createdAt)}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <UserRowActions
                        user={user}
                        isSelf={self}
                        onView={onView}
                        onChangeRole={onChangeRole}
                        onChangeStatus={onChangeStatus}
                      />
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default UsersTable
