import ManagementLayout from '@/shared/layouts/ManagementLayout'
import { MANAGER_NAV_ITEMS } from '@/routes/navigation'

function ManagerLayout() {
  return (
    <ManagementLayout
      sectionTitle="Quản lý câu lạc bộ"
      brandSubtitle="Hệ thống quản trị"
      navItems={MANAGER_NAV_ITEMS}
      homeLabel="Về trang chủ CLB"
    />
  )
}

export default ManagerLayout