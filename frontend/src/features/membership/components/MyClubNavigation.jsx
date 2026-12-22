
import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Menu } from '@base-ui/react/menu'
import {
  ChevronDown,
  LogOut,
  UsersRound,
  Wallet,
  ReceiptText,
} from 'lucide-react'

import { ROUTES } from '@/routes/paths'

const menuItemClass =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium outline-none transition-colors data-highlighted:bg-surface-container-low data-highlighted:text-primary'

const mobileMenuItemClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-primary-soft text-primary'
      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
  }`

function MyClubNavigation({
  mobile = false,
  onLeave,
  onNavigate,
}) {
  const [expanded, setExpanded] = useState(false)
  const location = useLocation()

  const isMembersActive = location.pathname.startsWith(
    ROUTES.MEMBERSHIP_MEMBERS,
  )

  const isFinanceActive = location.pathname.startsWith(
    ROUTES.FINANCE,
  )

  const isActive = isMembersActive || isFinanceActive

  const handleLeave = () => {
    onNavigate?.()
    onLeave?.()
  }

  if (mobile) {
    return (
      <div className="mt-1">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
          className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
            isActive
              ? 'bg-primary-soft text-primary'
              : 'text-on-surface hover:bg-surface-container-low'
          }`}
        >
          <span>CLB của tôi</span>

          <ChevronDown
            size={18}
            className={`transition-transform ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        {expanded && (
          <div className="mt-1 flex flex-col gap-1 pl-3">
            <NavLink
              to={ROUTES.MEMBERSHIP_MEMBERS}
              end
              onClick={onNavigate}
              className={mobileMenuItemClass}
            >
              <UsersRound size={18} />
              Danh sách thành viên
            </NavLink>

            <NavLink
              to={ROUTES.FINANCE}
              end
              onClick={onNavigate}
              className={mobileMenuItemClass}
            >
              <Wallet size={18} />
              <span className="flex-1">Tài chính CLB</span>
            </NavLink>

            <NavLink
              to={ROUTES.FINANCE_CONTRIBUTIONS}
              onClick={onNavigate}
              className={mobileMenuItemClass}
            >
              <ReceiptText size={18} />
              Khoản đóng góp của tôi
            </NavLink>

            <div className="my-1 border-t border-surface-dim/60" />

            <button
              type="button"
              onClick={handleLeave}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-error transition-colors hover:bg-error-container/50"
            >
              <LogOut size={18} />
              Rời khỏi CLB
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Mở menu CLB của tôi"
        className={`group flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold transition-colors hover:bg-surface-container-low data-popup-open:bg-surface-container-low ${
          isActive
            ? 'text-primary'
            : 'text-on-surface-variant hover:text-primary'
        }`}
      >
        CLB của tôi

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
          <Menu.Popup className="w-60 rounded-xl border border-surface-dim/60 bg-card p-1.5 shadow-xl outline-none animate-in fade-in zoom-in-95 duration-150">
            <Menu.LinkItem
              closeOnClick
              render={<NavLink to={ROUTES.MEMBERSHIP_MEMBERS} />}
              className={({ isActive }) =>
                `${menuItemClass} ${
                  isActive
                    ? 'bg-primary-soft text-primary'
                    : 'text-on-surface hover:text-primary'
                }`
              }
            >
              <UsersRound size={18} />
              Danh sách thành viên
            </Menu.LinkItem>

            <Menu.LinkItem
              closeOnClick
              render={<NavLink to={ROUTES.FINANCE} end />}
              className={({ isActive }) =>
                `${menuItemClass} ${
                  isActive
                    ? 'bg-primary-soft text-primary'
                    : 'text-on-surface'
                }`
              }
            >
              <Wallet size={18} />
              <span className="flex-1">Tài chính CLB</span>
            </Menu.LinkItem>

            <Menu.LinkItem
              closeOnClick
              render={<NavLink to={ROUTES.FINANCE_CONTRIBUTIONS} />}
              className={({ isActive }) =>
                `${menuItemClass} ${
                  isActive
                    ? 'bg-primary-soft text-primary'
                    : 'text-on-surface hover:text-primary'
                }`
              }
            >
              <ReceiptText size={18} />
              Khoản đóng góp của tôi
            </Menu.LinkItem>

            <Menu.Separator className="my-1 h-px bg-surface-dim/50" />

            <Menu.Item
              onClick={onLeave}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-error outline-none transition-colors data-highlighted:bg-error-container/50"
            >
              <LogOut size={18} />
              Rời khỏi CLB
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

export default MyClubNavigation
