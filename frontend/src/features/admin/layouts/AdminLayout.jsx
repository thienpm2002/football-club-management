import ManagementLayout from '@/shared/layouts/ManagementLayout'
import { ADMIN_NAV_ITEMS } from '@/routes/navigation'

function AdminLayout() {
  return (
    <ManagementLayout
      sectionTitle="Quản lý điều hành"
      brandSubtitle="Hệ thống quản trị"
      navItems={ADMIN_NAV_ITEMS}
      homeLabel="Về trang chủ CLB"
    />
  )
}

export default AdminLayout
