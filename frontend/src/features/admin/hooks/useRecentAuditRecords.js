import { useQuery } from '@tanstack/react-query'

import auditKeys from '@/features/admin/queries/audit.keys'
import auditRecordService from '@/features/admin/services/auditRecord.service'

function useRecentAuditRecords(limit = 5) {
  const query = useQuery({
    queryKey: auditKeys.recent(limit),
    queryFn: () => auditRecordService.recent(limit),
  })

  return {
    ...query,
    reload: query.refetch,
  }
}

export default useRecentAuditRecords
