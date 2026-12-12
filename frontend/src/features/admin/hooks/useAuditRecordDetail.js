
import { useQuery } from '@tanstack/react-query'

import auditKeys from '@/features/admin/queries/audit.keys'
import auditRecordService from '@/features/admin/services/auditRecord.service'

function useAuditRecordDetail(log) {
  const detail = useQuery({
    queryKey: auditKeys.detail(log?.id),
    queryFn: () => auditRecordService.getById(log.id),
    enabled: log?.id != null,
  })

  const hasCurrentDetail =
    log != null &&
    String(detail.data?.id) === String(log.id)

  return {
    record: hasCurrentDetail ? detail.data : log,
    isLoading: Boolean(log) && !hasCurrentDetail && detail.isFetching,
    error: detail.error,
    reload: detail.refetch,
  }
}

export default useAuditRecordDetail
