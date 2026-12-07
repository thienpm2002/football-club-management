import { Menu } from '@base-ui/react/menu'
import { EllipsisVertical, Eye, ShieldAlert, UserCog } from 'lucide-react'

const itemClass =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface outline-none transition-colors data-highlighted:bg-surface-container-low data-highlighted:text-primary'

// Menu thao tác của một dòng. Tài khoản của chính mình / đã ẩn danh chỉ được xem.
function UserRowActions({ user, isSelf, onView, onChangeRole, onChangeStatus }) {
  
  const canModify = !isSelf && user.accountStatus !== 'ANONYMIZED'

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Thao tác với ${user.displayName}`}
        className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface data-popup-open:bg-surface-container"
      >
        <EllipsisVertical size={20} />
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6} className="z-60">
          <Menu.Popup className="w-56 rounded-xl border border-surface-dim/60 bg-card p-1.5 shadow-xl outline-none animate-in fade-in zoom-in-95 duration-150">
            <Menu.Item onClick={() => onView(user)} className={itemClass}>
              <Eye size={18} className="text-outline" />
              Xem chi tiết
            </Menu.Item>

            {canModify ? (
              <>
                <Menu.Item onClick={() => onChangeRole(user)} className={itemClass}>
                  <UserCog size={18} className="text-outline" />
                  Đổi vai trò
                </Menu.Item>
                <Menu.Item onClick={() => onChangeStatus(user)} className={itemClass}>
                  <ShieldAlert size={18} className="text-outline" />
                  Đổi trạng thái
                </Menu.Item>
              </>
            ) : (
              <p className="px-3 py-2 text-xs text-on-surface-variant">
                {isSelf ? 'Bạn không thể tự thay đổi tài khoản của mình.' : 'Tài khoản đã ẩn danh nên không thể thay đổi.'}
              </p>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

export default UserRowActions