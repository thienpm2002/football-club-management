import { Link, NavLink } from 'react-router-dom'
import {
  House,
  LayoutDashboard,
  Users,
  ScrollText,
  Activity,
  UserPlus,
  History,
  WalletCards,
  Calendar,
  Images,
} from 'lucide-react'

import Logo from '@/shared/components/common/Logo'

import { cn } from '@/shared/lib/utils'
import { ROUTES } from '@/routes/paths'

const ICONS = {
  'dashboard': LayoutDashboard,
  users: Users,
  'audit': ScrollText,
  activity: Activity,
  'membership-requests': UserPlus,
  history: History,
  wallet: WalletCards,
  calendar: Calendar,
  media: Images,
}

// Sidebar dùng chung, nhận cấu hình riêng từ từng khu vực.
function ManagementSidebar({
  brandName,
  brandSubtitle,
  sectionTitle,
  navItems,
  homeLabel,
  onNavigate,
}) {
  return (
    <div className="flex h-full flex-col bg-primary text-white">
      <div className="border-b border-white/10 px-5 py-5">
        <Logo
          linked={false}
          name={brandName}
          subtitle={brandSubtitle}
          tone="inverse"
          size="sm"
        />
      </div>

      <nav
        aria-label={sectionTitle}
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <p className="px-3 pb-2 text-label-sm font-semibold tracking-wider text-primary-fixed-dim/80 uppercase">
          {sectionTitle}
        </p>

        {navItems.map((item) => {
            const NavIcon = ICONS[item.icon]

            return (
                <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                    cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-label-md transition-colors',
                    isActive
                        ? 'bg-primary-container font-semibold text-white shadow-sm'
                        : 'font-medium text-primary-fixed-dim hover:bg-white/10 hover:text-white',
                    )
                }
                >
                {NavIcon && <NavIcon size={20} />}
                {item.label}
                </NavLink>
            )
            })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          to={ROUTES.HOME}
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-label-md font-medium text-primary-fixed-dim transition-colors hover:bg-white/10 hover:text-white"
        >
          <House size={20} />
          {homeLabel}
        </Link>
      </div>
    </div>
  )
}

export default ManagementSidebar