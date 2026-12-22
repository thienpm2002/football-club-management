import { useQuery } from '@tanstack/react-query'

import financeSummaryService from '@/features/finance/services/financeSummary.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

function useFinanceSummary() {
  const query = useQuery({
    queryKey: financeKeys.summary(),
    queryFn: financeSummaryService.getSummary,
  })

  return {
    summary: query.data ?? null,

    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,

    reload: query.refetch,
  }
}

export default useFinanceSummary