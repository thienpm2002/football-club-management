import { keepPreviousData, useQuery } from '@tanstack/react-query'

import auditKeys from '@/features/admin/queries/audit.keys'
import auditRecordService from '@/features/admin/services/auditRecord.service'

function useAuditRecords(params) {
  const query = useQuery({
    queryKey: auditKeys.list(params),
    queryFn: () => auditRecordService.list(params),
    placeholderData: keepPreviousData,
  })

  return {
    ...query,
    reload: query.refetch,
  }
}

export default useAuditRecords
