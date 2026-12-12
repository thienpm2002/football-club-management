import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu } from '@base-ui/react/menu'
import {
  ChevronDown,
  LogOut,
  UsersRound,
  Wallet,
} from 'lucide-react'

import { ROUTES } from '@/routes/paths'

const menuItemClass =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface outline-none transition-colors data-highlighted:bg-surface-container-low data-highlighted:text-primary'

function MyClubNavigation({
  mobile = false,
  onLeave,
  onNavigate,
}) {
  const [expanded, setExpanded] = useState(false)
  const location = useLocation()

  const isActive = location.pathname.startsWith(
    ROUTES.MEMBERSHIP_MEMBERS,
  )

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
            <Link
              to={ROUTES.MEMBERSHIP_MEMBERS}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-soft text-primary'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
              }`}
            >
              <UsersRound size={18} />
              Danh sách thành viên
            </Link>

            <div
              aria-disabled="true"
              title="Chức năng tài chính CLB sẽ được triển khai sau."
              className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-on-surface-variant/50"
            >
              <Wallet size={18} />
              <span className="flex-1">Tài chính CLB</span>
              <span className="text-xs">Sắp ra mắt</span>
            </div>

            <div className="my-1 border-t border-surface-dim/60" />

            <button
              type="button"
              onClick={() => {
                onNavigate?.()
                onLeave?.()
              }}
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
              render={<Link to={ROUTES.MEMBERSHIP_MEMBERS} />}
              className={menuItemClass}
            >
              <UsersRound size={18} className="text-outline" />
              Danh sách thành viên
            </Menu.LinkItem>

            <Menu.Item
              disabled
              className="flex w-full cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface-variant/50 outline-none"
            >
              <Wallet size={18} />
              <span className="flex-1">Tài chính CLB</span>
              <span className="text-[11px]">Sắp ra mắt</span>
            </Menu.Item>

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