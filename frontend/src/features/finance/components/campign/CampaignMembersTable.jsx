import {
  CheckCircle2,
  LoaderCircle,
} from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import UserAvatar from '@/shared/components/common/UserAvatar'

import {
  formatCurrency,
  formatDate,
} from '@/features/finance/lib/finance'

const CONTRIBUTION_STATUS = {
  NOT_CREATED: {
    label: 'Chưa tạo khoản đóng góp',
    className: 'bg-surface-container text-on-surface-variant',
  },
  UNPAID: {
    label: 'Chưa thanh toán',
    className: 'bg-amber-100 text-amber-800',
  },
  AWAITING_CONFIRMATION: {
    label: 'Chờ xác nhận',
    className: 'bg-blue-100 text-blue-800',
  },
  PAID: {
    label: 'Đã đóng góp',
    className: 'bg-green-100 text-green-800',
  },
}

const PAYMENT_METHOD = {
  CASH: 'Tiền mặt',
  ONLINE_GATEWAY: 'Thanh toán trực tuyến',
}

function MemberStatus({ status }) {
  const config = CONTRIBUTION_STATUS[status]

  if (!config) return <span>—</span>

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

function MemberInfo({ member, self }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <UserAvatar
        src={member.avatarUrl}
        name={member.displayName}
        size="md"
      />

      <p className="max-w-64 truncate text-body-md font-semibold text-on-surface">
        {member.displayName || 'Thành viên'}

        {self && (
          <span className="ml-2 rounded bg-primary-soft px-1.5 py-0.5 text-label-sm font-bold text-primary">
            Bạn
          </span>
        )}
      </p>
    </div>
  )
}

function ConfirmCashButton({
  member,
  onConfirmCash,
  isConfirming,
}) {
  const canConfirm =
    member.status === 'AWAITING_CONFIRMATION' &&
    member.paymentMethod === 'CASH' &&
    Boolean(member.paymentId)

  if (!canConfirm) {
    return (
      <span className="text-sm text-on-surface-variant">
        —
      </span>
    )
  }

  return (
    <Button
      type="button"
      size="sm"
      disabled={isConfirming}
      onClick={() => onConfirmCash(member)}
    >
      {isConfirming ? (
        <>
          <LoaderCircle className="animate-spin" />
          Đang xử lý
        </>
      ) : (
        <>
          <CheckCircle2 />
          Xác nhận
        </>
      )}
    </Button>
  )
}

function SkeletonRows() {
  return Array.from({ length: 6 }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: 6 }, (_, cell) => (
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
      <div className="h-20 w-full animate-pulse rounded-lg bg-surface-container" />
    </div>
  )
}

function MemberCard({
  member,
  self,
  onConfirmCash,
  isConfirming,
}) {
  return (
    <article className="space-y-3 p-4">
      <MemberInfo member={member} self={self} />

      <div className="grid gap-3 rounded-lg bg-surface-container-low p-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-body-sm text-on-surface-variant">
            Trạng thái
          </span>

          <MemberStatus status={member.status} />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-body-sm text-on-surface-variant">
            Số tiền
          </span>

          <span className="text-body-sm font-semibold text-on-surface">
            {member.amount != null
              ? formatCurrency(member.amount)
              : '—'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-body-sm text-on-surface-variant">
            Phương thức thanh toán
          </span>

          <span className="text-body-sm text-on-surface">
            {PAYMENT_METHOD[member.paymentMethod] || '—'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-body-sm text-on-surface-variant">
            Ngày xác nhận
          </span>

          <span className="text-body-sm text-on-surface">
            {member.confirmedAt
              ? formatDate(member.confirmedAt)
              : '—'}
          </span>
        </div>
      </div>

      {member.status === 'AWAITING_CONFIRMATION' &&
        member.paymentMethod === 'CASH' &&
        member.paymentId && (
          <div className="flex justify-end">
            <ConfirmCashButton
              member={member}
              onConfirmCash={onConfirmCash}
              isConfirming={isConfirming}
            />
          </div>
        )}
    </article>
  )
}

function CampaignMembersTable({
  items,
  isLoading,
  isFetching,
  isSelf,
  onConfirmCash,
  isConfirming,
}) {
  return (
    <div className="w-full min-w-0">
      {/* Mobile */}
      <div className="divide-y divide-surface-dim/50 lg:hidden">
        {isLoading ? (
          <MemberCardSkeleton />
        ) : (
          items.map((member) => (
            <MemberCard
              key={member.memberId}
              member={member}
              self={isSelf(member)}
              onConfirmCash={onConfirmCash}
              isConfirming={isConfirming}
            />
          ))
        )}
      </div>

      {/* Desktop */}
      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain lg:block">
        <table className="w-full min-w-240 text-left">
          <caption className="sr-only">
            Danh sách tình trạng đóng góp của thành viên
          </caption>

          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {[
                'Thành viên',
                'Trạng thái đóng góp',
                'Số tiền',
                'Phương thức thanh toán',
                'Ngày xác nhận',
                '',
              ].map((header) => (
                <th
                  key={header}
                  scope="col"
                  className="whitespace-nowrap px-4 py-3 text-label-md font-semibold tracking-wide text-on-surface-variant"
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
                  key={member.memberId}
                  className="transition-colors hover:bg-surface-container-low/60"
                >
                  <td className="px-4 py-3">
                    <MemberInfo
                      member={member}
                      self={isSelf(member)}
                    />
                  </td>

                  <td className="px-4 py-3">
                    <MemberStatus status={member.status} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-body-sm font-semibold text-on-surface">
                    {member.amount != null
                      ? formatCurrency(member.amount)
                      : '—'}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-body-sm text-on-surface-variant">
                    {PAYMENT_METHOD[member.paymentMethod] || '—'}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-body-sm text-on-surface-variant">
                    {member.confirmedAt
                      ? formatDate(member.confirmedAt)
                      : '—'}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <ConfirmCashButton
                      member={member}
                      onConfirmCash={onConfirmCash}
                      isConfirming={isConfirming}
                    />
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

export default CampaignMembersTable
