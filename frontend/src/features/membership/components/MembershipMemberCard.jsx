import UserAvatar from '@/shared/components/common/UserAvatar'
import { formatShortDate } from '@/shared/lib/utils'
import useAuthStore from '@/features/auth/stores/auth.store'
function MembershipMemberCard({ member }) {

   const user = useAuthStore((state) => state.user)

  return (
    <article className="flex min-w-0 items-center gap-4 rounded-xl border border-surface-dim/60 bg-card p-4 transition-colors hover:border-outline hover:bg-surface-container-low/50">
      <UserAvatar
        name={member.displayName}
        src={member.avatarUrl}
        size="lg"
      />

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-body-md font-semibold text-on-surface">
            {member.displayName || 'Thành viên CLB'}

            {user.id === member.userId && (
            <span className="ml-2 rounded bg-primary-soft px-1.5 py-0.5 text-label-sm font-bold text-primary">
                Bạn
            </span>
            )}
        </h2>

        <p className="mt-1 text-body-sm text-on-surface-variant">
            {member.joinedAt
            ? `Tham gia ngày ${formatShortDate(member.joinedAt)}`
            : 'Ngày tham gia chưa cập nhật'}
        </p>
      </div>
    </article>
  )
}

export default MembershipMemberCard