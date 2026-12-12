import { Menu } from '@base-ui/react/menu'
import {
  EllipsisVertical,
  Eye,
  UserMinus,
} from 'lucide-react'

import UserAvatar from '@/shared/components/common/UserAvatar'
import { formatShortDate } from '@/shared/lib/utils'

const itemClass =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface outline-none transition-colors data-highlighted:bg-surface-container-low data-highlighted:text-primary'

function MemberActions({ member, isSelf, onView, onRemove }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Thao tác với ${member.displayName}`}
        className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface data-popup-open:bg-surface-container"
      >
        <EllipsisVertical size={20} />
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={6}
          className="z-60"
        >
          <Menu.Popup className="w-52 rounded-xl border border-surface-dim/60 bg-card p-1.5 shadow-xl outline-none animate-in fade-in zoom-in-95 duration-150">
            <Menu.Item
              onClick={() => onView(member)}
              className={itemClass}
            >
              <Eye size={18} className="text-outline" />
              Xem chi tiết
            </Menu.Item>

            {!isSelf && (
              <Menu.Item
                onClick={() => onRemove(member)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-error outline-none transition-colors data-highlighted:bg-error-container/30"
              >
                <UserMinus size={18} />
                Cho rời CLB
              </Menu.Item>
            )}

            {isSelf && (
              <p className="px-3 py-2 text-xs text-on-surface-variant">
                Bạn không thể tự cho mình rời CLB.
              </p>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

function SkeletonRows() {
  return Array.from({ length: 6 }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: 4 }, (_, cell) => (
        <td key={cell} className="px-4 py-4">
          <div className="h-4 w-full max-w-36 animate-pulse rounded bg-surface-container" />
        </td>
      ))}
    </tr>
  ))
}

function MemberCardSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-hidden="true">
      <div className="h-12 w-full animate-pulse rounded-lg bg-surface-container" />
      <div className="h-16 w-full animate-pulse rounded-lg bg-surface-container" />
    </div>
  )
}

function MemberCard({ member, isSelf, onView, onRemove }) {
  return (
    <article className="min-w-0 space-y-3 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar
          src={member.avatarUrl}
          name={member.displayName}
          size="md"
        />

        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-body-md font-semibold text-on-surface">
            {member.displayName || 'Thành viên'}
            {isSelf && (
              <span className="ml-2 inline-block rounded bg-primary-soft px-1.5 py-0.5 text-label-sm font-bold text-primary">
                Bạn
              </span>
            )}
          </p>

          <p className="break-all text-xs text-on-surface-variant">
            {member.email || '—'}
          </p>
        </div>

        <MemberActions
          member={member}
          isSelf={isSelf}
          onView={onView}
          onRemove={onRemove}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-lg bg-surface-container-low p-3">
        <div>
          <p className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Số điện thoại
          </p>
          <p className="text-body-sm text-on-surface">
            {member.phone || '—'}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 text-body-sm">
          <span className="text-on-surface-variant">Ngày gia nhập</span>
          <span className="font-medium text-on-surface">
            {formatShortDate(member.joinedAt)}
          </span>
        </div>
      </div>
    </article>
  )
}

function ManagerMembersTable({
  items,
  isLoading,
  isFetching,
  isSelf,
  onView,
  onRemove,
}) {
  return (
    <div className="w-full min-w-0">
      {/* Mobile */}
      <div className="divide-y divide-surface-dim/50 xl:hidden">
        {isLoading ? (
          <MemberCardSkeleton />
        ) : (
          items.map((member) => (
            <MemberCard
              key={member.membershipId}
              member={member}
              isSelf={isSelf(member)}
              onView={onView}
              onRemove={onRemove}
            />
          ))
        )}
      </div>

      {/* Desktop */}
      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain xl:block">
        <table className="w-full min-w-180 text-left">
          <caption className="sr-only">
            Danh sách thành viên câu lạc bộ
          </caption>

          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {['Thành viên', 'Số điện thoại', 'Ngày gia nhập', ''].map(
                (header, index) => (
                  <th
                    key={index}
                    scope="col"
                    className="px-4 py-3 text-label-md font-semibold tracking-wide text-on-surface-variant uppercase"
                  >
                    {header || <span className="sr-only">Thao tác</span>}
                  </th>
                ),
              )}
            </tr>
          </thead>

          <tbody
            className={[
              'divide-y divide-surface-dim/40 transition-opacity',
              isFetching && !isLoading ? 'opacity-60' : '',
            ].join(' ')}
          >
            {isLoading ? (
              <SkeletonRows />
            ) : (
              items.map((member) => {
                const self = isSelf(member)

                return (
                  <tr
                    key={member.membershipId}
                    className="transition-colors hover:bg-surface-container-low/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          src={member.avatarUrl}
                          name={member.displayName}
                          size="md"
                        />

                        <div className="min-w-0">
                          <p className="max-w-64 truncate text-body-md font-semibold text-on-surface">
                            {member.displayName || 'Thành viên'}
                            {self && (
                              <span className="ml-2 rounded bg-primary-soft px-1.5 py-0.5 text-label-sm font-bold text-primary">
                                Bạn
                              </span>
                            )}
                          </p>

                          <p className="max-w-64 truncate text-xs text-on-surface-variant">
                            {member.email || '—'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-body-sm text-on-surface-variant">
                      {member.phone || '—'}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-body-sm text-on-surface-variant">
                      {formatShortDate(member.joinedAt)}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <MemberActions
                        member={member}
                        isSelf={self}
                        onView={onView}
                        onRemove={onRemove}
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

export default ManagerMembersTable
