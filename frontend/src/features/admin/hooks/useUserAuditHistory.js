import { useQuery } from '@tanstack/react-query'

import auditKeys from '@/features/admin/queries/audit.keys'
import auditRecordService from '@/features/admin/services/auditRecord.service'

function useUserAuditHistory(user) {
  const query = useQuery({
    queryKey: auditKeys.userHistory(user?.id),

    queryFn: () =>
      auditRecordService.listByTarget(
        user.id,
        3,
        'USER',
      ),

    enabled: user?.id != null,
  })

  return {
    ...query,
    data: query.data ?? [],
    reload: query.refetch,
  }
}

export default useUserAuditHistory
