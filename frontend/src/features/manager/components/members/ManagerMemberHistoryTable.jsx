import { Eye } from 'lucide-react'

import UserAvatar from '@/shared/components/common/UserAvatar'
import { formatShortDate } from '@/shared/lib/utils'


function SkeletonRows() {
  return Array.from({ length: 6 }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: 5 }, (_, cell) => (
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
      <div className="h-14 w-full animate-pulse rounded-lg bg-surface-container" />
      <div className="h-20 w-full animate-pulse rounded-lg bg-surface-container" />
    </div>
  )
}

function MemberHistoryCard({ member, onView }) {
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
          </p>

          <p className="break-all text-xs text-on-surface-variant">
            {member.email || '—'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onView(member)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
        >
          <Eye size={20} />
        </button>
      </div>

      <div className="space-y-3 rounded-lg bg-surface-container-low p-3">
        <div className="flex items-center justify-between gap-3 text-body-sm">
          <span className="text-on-surface-variant">
            Số điện thoại
          </span>
          <span className="text-right font-medium text-on-surface">
            {member.phone || '—'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-body-sm">
          <span className="text-on-surface-variant">
            Ngày gia nhập
          </span>
          <span className="font-medium text-on-surface">
            {formatShortDate(member.joinedAt)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-body-sm">
          <span className="text-on-surface-variant">
            Ngày rời CLB
          </span>
          <span className="font-semibold text-on-surface">
            {formatShortDate(member.leftAt)}
          </span>
        </div>
      </div>
    </article>
  )
}

function ManagerMemberHistoryTable({
  items,
  isLoading,
  isFetching,
  onView,
}) {
  return (
    <div className="w-full min-w-0">
      {/* Mobile */}
      <div className="divide-y divide-surface-dim/50 xl:hidden">
        {isLoading ? (
          <MemberCardSkeleton />
        ) : (
          items.map((member) => (
            <MemberHistoryCard
              key={member.membershipId}
              member={member}
              onView={onView}
            />
          ))
        )}
      </div>

      {/* Desktop */}
      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain xl:block">
        <table className="w-full min-w-220 text-left">
          <caption className="sr-only">
            Lịch sử thành viên đã rời câu lạc bộ
          </caption>

          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {[
                'Thành viên',
                'Số điện thoại',
                'Ngày gia nhập',
                'Ngày rời CLB',
                '',
              ].map((header) => (
                <th
                  key={header}
                  scope="col"
                  className="px-4 py-3 text-label-md font-semibold tracking-wide text-on-surface-variant uppercase"
                >
                  {header}
                </th>
              ))}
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
              items.map((member) => (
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

                  <td className="whitespace-nowrap px-4 py-3 text-body-sm font-medium text-on-surface">
                    {formatShortDate(member.leftAt)}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onView(member)}
                      className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
                    >
                      <Eye size={20} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ManagerMemberHistoryTable
