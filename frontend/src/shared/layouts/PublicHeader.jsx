import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  X,
} from 'lucide-react'

import NotificationBell from '@/features/notification/components/NotificationBell'
import MyClubNavigation from '@/features/membership/components/MyClubNavigation'
import useLeaveMembership from '@/features/membership/hooks/useLeaveMembership'

import UserMenu from '@/shared/components/common/UserMenu'
import Logo from '@/shared/components/common/Logo'
import UserAvatar from '@/shared/components/common/UserAvatar'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'

import { buttonVariants } from '@/shared/components/ui/button-variants'
import useLogout from '@/features/auth/hooks/useLogout'
import { cn } from '@/shared/lib/utils'
import { PUBLIC_NAV_ITEMS } from '@/routes/navigation'
import { ROUTES } from '@/routes/paths'
import useAuthStore from '@/features/auth/stores/auth.store'

function GuestActions({ onNavigate, className }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <Link
        to={ROUTES.LOGIN}
        onClick={onNavigate}
        className={buttonVariants({ variant: 'ghost', size: 'lg' })}
      >
        Đăng nhập
      </Link>

      <Link
        to={ROUTES.REGISTER}
        onClick={onNavigate}
        className={buttonVariants({ size: 'lg' })}
      >
        Đăng ký
      </Link>
    </div>
  )
}

const mobileLinkClass =
  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low hover:text-primary'

function MobileAccount({ onNavigate }) {
  const user = useAuthStore((state) => state.user)
  const logout = useLogout()

  const name = user?.displayName ?? 'Thành viên'
  const avatarSrc = user?.avatarUrl ?? user?.avatar
  const isActiveMember = user?.membershipStatus === 'ACTIVE'

  return (
    <div className="space-y-1 border-t border-border pt-3">
      <div className="flex items-center gap-3 px-3 pb-2">
        <UserAvatar name={name} src={avatarSrc} size="md" />

        <div className="min-w-0">
          <p className="truncate text-body-md font-bold text-on-surface">
            {name}
          </p>

          {user?.email && (
            <p className="truncate text-xs text-on-surface-variant">
              {user.email}
            </p>
          )}
        </div>
      </div>

      <Link
        to={ROUTES.ACCOUNT}
        onClick={onNavigate}
        className={mobileLinkClass}
      >
        <UserRound size={18} className="text-outline" />
        Thông tin cá nhân
      </Link>

      {isActiveMember && (
        <Link
          to={ROUTES.MEMBERSHIP_REQUEST_HISTORY}
          onClick={onNavigate}
          className={mobileLinkClass}
        >
          <History size={18} className="text-outline" />
          Lịch sử yêu cầu tham gia CLB
        </Link>
      )}

      {user?.role === 'ADMIN' && (
        <Link
          to={ROUTES.ADMIN_DASHBOARD}
          onClick={onNavigate}
          className={mobileLinkClass}
        >
          <LayoutDashboard size={18} className="text-outline" />
          Trang quản trị
        </Link>
      )}

      {user?.role === 'CLUB_MANAGER' && (
        <Link
          to={ROUTES.MANAGER_DASHBOARD}
          onClick={onNavigate}
          className={mobileLinkClass}
        >
          <LayoutDashboard size={18} className="text-outline" />
          Quản lý CLB
        </Link>
      )}

      <button
        type="button"
        onClick={() => {
          onNavigate()
          logout()
        }}
        className={cn(
          mobileLinkClass,
          'w-full cursor-pointer text-error hover:bg-error-container/50 hover:text-error',
        )}
      >
        <LogOut size={18} />
        Đăng xuất
      </button>
    </div>
  )
}

function PublicHeader() {
  const [open, setOpen] = useState(false)
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false)

  const close = () => setOpen(false)

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated,
  )
  const user = useAuthStore((state) => state.user)

  const isActiveMember = user?.membershipStatus === 'ACTIVE'

  const { leaveMembership, isLeaving } = useLeaveMembership()

  // Người chưa ACTIVE: Tham gia CLB.
  // Người ACTIVE: thay mục đó bằng CLB của tôi.
  const navItems =
    isAuthenticated && !isActiveMember
      ? [
          ...PUBLIC_NAV_ITEMS,
          {
            label: 'Yêu cầu tham gia CLB',
            to: ROUTES.MEMBERSHIP_REQUEST_HISTORY,
          },
        ]
      : PUBLIC_NAV_ITEMS

  const navClass = ({ isActive }) =>
    cn(
      'transition-colors',
      isActive
        ? 'border-b-2 border-primary pb-1 font-semibold text-primary'
        : 'font-medium text-on-surface-variant hover:text-primary',
    )

  async function handleLeaveMembership() {
    const succeeded = await leaveMembership()

    if (succeeded) {
      setLeaveDialogOpen(false)
    }
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 h-20 w-full border-b border-surface-dim/50 bg-white shadow-sm">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />

          {/* Desktop navigation */}
          <nav className="hidden shrink-0 items-center gap-6 text-[15px] lg:flex xl:gap-8">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navClass}
              >
                {item.label}
              </NavLink>
            ))}

            {isActiveMember && (
              <MyClubNavigation
                onLeave={() => setLeaveDialogOpen(true)}
              />
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {isAuthenticated ? (
              <>
                <NotificationBell />

                <div className="hidden lg:block">
                  <UserMenu />
                </div>
              </>
            ) : (
              <GuestActions className="hidden lg:flex" />
            )}

            <button
              type="button"
              aria-label={
                open
                  ? 'Đóng menu điều hướng'
                  : 'Mở menu điều hướng'
              }
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
              className="flex size-10 cursor-pointer items-center justify-center rounded-full text-on-surface transition-colors hover:bg-muted lg:hidden"
            >
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile navigation */}
        {open && (
          <div className="space-y-3 border-b border-surface-dim/50 bg-white p-4 shadow-lg lg:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={close}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center rounded-lg px-3 py-2 text-sm transition-colors',
                      isActive
                        ? 'bg-primary-soft font-semibold text-primary'
                        : 'font-medium text-on-surface hover:text-primary',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              {isActiveMember && (
                <MyClubNavigation
                  mobile
                  onNavigate={close}
                  onLeave={() => setLeaveDialogOpen(true)}
                />
              )}
            </div>

            {isAuthenticated ? (
              <MobileAccount onNavigate={close} />
            ) : (
              <GuestActions
                onNavigate={close}
                className="justify-between border-t border-border pt-3"
              />
            )}
          </div>
        )}
      </header>

      {/* Xác nhận rời CLB */}
      <ConfirmDialog
        open={leaveDialogOpen}
        onOpenChange={setLeaveDialogOpen}
        title="Rời khỏi câu lạc bộ?"
        description="Bạn sẽ không còn được xem các chức năng dành riêng cho thành viên CLB. Bạn vẫn có thể xem lại lịch sử yêu cầu tham gia và gửi yêu cầu mới sau này."
        confirmLabel="Rời khỏi CLB"
        destructive
        isLoading={isLeaving}
        onConfirm={handleLeaveMembership}
      />
    </>
  )
}

export default PublicHeader