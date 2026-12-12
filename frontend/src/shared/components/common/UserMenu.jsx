import { Link, useLocation } from 'react-router-dom'
import { Menu } from '@base-ui/react/menu'
import {
  ChevronDown,
  History,
  LayoutDashboard,
  LogOut,
  UserRound,
  House,
} from 'lucide-react'

import UserAvatar from '@/shared/components/common/UserAvatar'
import useLogout from '@/features/auth/hooks/useLogout'
import { ROUTES } from '@/routes/paths'
import useAuthStore from '@/features/auth/stores/auth.store'

const itemClass =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface outline-none transition-colors data-highlighted:bg-surface-container-low data-highlighted:text-primary'

const managementItem = {
  ADMIN: {
    label: 'Trang quản trị',
    path: ROUTES.ADMIN_DASHBOARD,
  },
  CLUB_MANAGER: {
    label: 'Quản lý CLB',
    path: ROUTES.MANAGER_DASHBOARD,
  },
}

function UserMenu() {
  const user = useAuthStore((state) => state.user)
  const logout = useLogout()
  const location = useLocation()

  const name = user?.displayName ?? 'Thành viên'
  const avatarSrc = user?.avatarUrl ?? user?.avatar
  const isActiveMember = user?.membershipStatus === 'ACTIVE'

  const isAdminPage =
    location.pathname === ROUTES.ADMIN ||
    location.pathname.startsWith(`${ROUTES.ADMIN}/`)

  const isManagerPage =
    location.pathname === ROUTES.MANAGER ||
    location.pathname.startsWith(`${ROUTES.MANAGER}/`)

  const isManagementPage = isAdminPage || isManagerPage
  const managementLink = managementItem[user?.role]

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Menu tài khoản"
        className="group flex cursor-pointer items-center gap-2 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-surface-container-low data-popup-open:bg-surface-container-low"
      >
        <UserAvatar name={name} src={avatarSrc} size="sm" />

        <span className="hidden max-w-36 truncate text-body-md font-semibold text-on-surface xl:block">
          {name}
        </span>

        <ChevronDown
          size={16}
          className="text-outline transition-transform group-data-popup-open:rotate-180"
        />
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={10}
          className="z-60"
        >
          <Menu.Popup className="w-64 rounded-xl border border-surface-dim/60 bg-card p-1.5 shadow-xl outline-none animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 px-3 py-3">
              <UserAvatar name={name} src={avatarSrc} size="lg" />

              <div className="min-w-0">
                <p className="truncate text-body-md font-bold text-on-surface">
                  {name}
                </p>

                {user?.email && (
                  <p className="truncate text-xs text-on-surface-variant">
                    {user.email}
                  </p>
                )}

                {isActiveMember && (
                  <p className="mt-0.5 text-xs font-medium text-primary">
                    Thành viên CLB
                  </p>
                )}
              </div>
            </div>

            <Menu.Separator className="my-1 h-px bg-surface-dim/50" />

            <Menu.LinkItem
              closeOnClick
              render={<Link to={ROUTES.ACCOUNT} />}
              className={itemClass}
            >
              <UserRound size={18} className="text-outline" />
              Thông tin cá nhân
            </Menu.LinkItem>

            {isActiveMember && (
              <Menu.LinkItem
                closeOnClick
                render={<Link to={ROUTES.MEMBERSHIP_REQUEST_HISTORY} />}
                className={itemClass}
              >
                <History size={18} className="text-outline" />
                Yêu cầu tham gia CLB
              </Menu.LinkItem>
            )}

            {isManagementPage ? (
              <Menu.LinkItem
                closeOnClick
                render={<Link to={ROUTES.HOME} />}
                className={itemClass}
              >
                <House size={18} className="text-outline" />
                Về trang chủ CLB
              </Menu.LinkItem>
            ) : (
              managementLink && (
                <Menu.LinkItem
                  closeOnClick
                  render={<Link to={managementLink.path} />}
                  className={itemClass}
                >
                  <LayoutDashboard size={18} className="text-outline" />
                  {managementLink.label}
                </Menu.LinkItem>
              )
            )}

            <Menu.Separator className="my-1 h-px bg-surface-dim/50" />

            <Menu.Item
              onClick={logout}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-error outline-none transition-colors data-highlighted:bg-error-container/50"
            >
              <LogOut size={18} />
              Đăng xuất
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

export default UserMenu