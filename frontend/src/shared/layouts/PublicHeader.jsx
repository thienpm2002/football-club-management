import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {LogOut, Menu, UserRound, X, LayoutDashboard } from 'lucide-react'

import NotificationBell from '@/features/notification/components/NotificationBell'
import UserMenu from '@/shared/components/common/UserMenu'
import Logo from '@/shared/components/common/Logo'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { buttonVariants } from '@/shared/components/ui/button'
import useLogout from '@/features/auth/hooks/useLogout'
import { cn } from '@/shared/lib/utils'
import { PUBLIC_NAV_ITEMS } from '@/routes/navigation'
import { ROUTES } from '@/routes/paths'
import useAuthStore from '@/features/auth/stores/auth.store'

function GuestActions({ onNavigate, className }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <Link to={ROUTES.LOGIN} onClick={onNavigate} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
        Đăng nhập
      </Link>
      <Link to={ROUTES.REGISTER} onClick={onNavigate} className={buttonVariants({ size: 'lg' })}>
        Đăng ký
      </Link>
    </div>
  )
}

const mobileLinkClass =
  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low hover:text-primary'

// Phần tài khoản trong menu mobile/tablet (màn hình nhỏ không có UserMenu thả xuống).
function MobileAccount({ onNavigate }) {
  const user = useAuthStore((state) => state.user)
  const logout = useLogout()
  const name = user?.displayName ?? 'Thành viên'
  const avatarSrc = user?.avatarUrl ?? user?.avatar

  return (
    <div className="space-y-1 border-t border-border pt-3">
      <div className="flex items-center gap-3 px-3 pb-2">
        <UserAvatar name={name} src={avatarSrc} size="md" />
        <div className="min-w-0">
          <p className="truncate text-body-md font-bold text-on-surface">{name}</p>
          {user?.email && <p className="truncate text-xs text-on-surface-variant">{user.email}</p>}
        </div>
      </div>

      <Link to={ROUTES.ACCOUNT} onClick={onNavigate} className={mobileLinkClass}>
        <UserRound size={18} className="text-outline" />
        Thông tin cá nhân
      </Link>

      {user?.role === 'ADMIN' && (
        <Link to={ROUTES.ADMIN_DASHBOARD} onClick={onNavigate} className={mobileLinkClass}>
          <LayoutDashboard size={18} className="text-outline" />
          Trang quản trị
        </Link>
      )}
      
      <button
        type="button"
        onClick={() => {
          onNavigate()
          logout()
        }}
        className={cn(mobileLinkClass, 'w-full cursor-pointer text-error hover:bg-error-container/50 hover:text-error')}
      >
        <LogOut size={18} />
        Đăng xuất
      </button>
    </div>
  )
}

// Menu ngang hiện từ màn hình lg; nhỏ hơn dùng nút hamburger.
function PublicHeader() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  const navClass = ({ isActive }) =>
    cn(
      'transition-colors',
      isActive
        ? 'border-b-2 border-primary pb-1 font-semibold text-primary'
        : 'font-medium text-on-surface-variant hover:text-primary',
    )

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-20 w-full border-b border-surface-dim/50 bg-white shadow-sm">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav className="hidden shrink-0 items-center gap-6 text-[15px] lg:flex xl:gap-8">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              {item.label}
            </NavLink>
          ))}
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
            aria-label={open ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="flex size-10 cursor-pointer items-center justify-center rounded-full text-on-surface transition-colors hover:bg-muted lg:hidden"
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-3 border-b border-surface-dim/50 bg-white p-4 shadow-lg lg:hidden">
          <div className="flex flex-col gap-1">
            {PUBLIC_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={close}
                className={({ isActive }) =>
                  cn(
                    'flex items-center rounded-lg px-3 py-2 text-sm transition-colors',
                    isActive ? 'bg-primary-soft font-semibold text-primary' : 'font-medium text-on-surface hover:text-primary',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          {isAuthenticated ? (
            <MobileAccount onNavigate={close} />
          ) : (
            <GuestActions onNavigate={close} className="justify-between border-t border-border pt-3" />
          )}
        </div>
      )}
    </header>
  )
}

export default PublicHeader