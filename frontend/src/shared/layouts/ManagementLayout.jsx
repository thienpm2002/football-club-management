import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu } from 'lucide-react'

import ManagementSidebar from '@/shared/components/management/ManagementSidebar'
import UserMenu from '@/shared/components/common/UserMenu'
import NotificationBell from '@/features/notification/components/NotificationBell'
import Drawer from '@/shared/components/common/Drawer'
import { SITE } from '@/shared/lib/constants'

// Layout dùng chung cho Admin và Manager Club.
function ManagementLayout({
  sectionTitle,
  navItems,
  brandSubtitle,
  homeLabel = 'Về trang chủ CLB',
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <div className="min-h-dvh w-full min-w-0 overflow-x-clip bg-surface text-on-surface antialiased">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <ManagementSidebar
          brandName={SITE.name}
          brandSubtitle={brandSubtitle}
          sectionTitle={sectionTitle}
          navItems={navItems}
          homeLabel={homeLabel}
        />
      </aside>

      <div className="w-full min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 w-full min-w-0 items-center justify-between border-b border-surface-dim/50 bg-white/90 px-4 backdrop-blur lg:justify-end lg:px-6">
          {/* Nút mở sidebar trên mobile */}
          <button
            type="button"
            aria-label={`Mở menu ${sectionTitle}`}
            onClick={() => setIsMenuOpen(true)}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface transition-colors hover:bg-muted lg:hidden"
          >
            <Menu size={24} />
          </button>

          {/* Các tiện ích bên phải */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <NotificationBell />

            <UserMenu />
          </div>
        </header>

        <main className="w-full min-w-0 px-4 py-6 lg:px-6">
          <Outlet />
        </main>
      </div>

      <Drawer
        open={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        side="left"
        bare
        title={`Menu ${sectionTitle}`}
        className="max-w-64"
      >
        <ManagementSidebar
          brandName={SITE.name}
          brandSubtitle={brandSubtitle}
          sectionTitle={sectionTitle}
          navItems={navItems}
          homeLabel={homeLabel}
          onNavigate={() => setIsMenuOpen(false)}
        />
      </Drawer>
    </div>
  )
}

export default ManagementLayout