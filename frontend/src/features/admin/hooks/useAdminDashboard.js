import { useQuery } from '@tanstack/react-query'

import adminKeys from '@/features/admin/queries/admin.keys'
import adminDashboardService from '@/features/admin/services/admin-dashboard.service'

function useAdminDashboard() {
  const query = useQuery({
    queryKey: adminKeys.dashboardSummary(),
    queryFn: () => adminDashboardService.getSummary(),
  })

  return {
    ...query,
    reload: query.refetch,
  }
}

export default useAdminDashboard
