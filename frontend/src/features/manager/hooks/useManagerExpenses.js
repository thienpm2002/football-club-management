
import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import expenseService from '@/features/finance/services/expense.service'
import { financeKeys } from '@/features/finance/queries/finance.keys'

import { uploadByTicket } from '@/features/user/lib/storageUpload'

function useManagerExpenses() {
  const queryClient = useQueryClient()

  const invalidateExpenses = async (expenseId = null) => {
    const tasks = [
      queryClient.invalidateQueries({
        queryKey: financeKeys.expenses(),
      }),
    ]

    if (expenseId != null) {
      tasks.push(
        queryClient.invalidateQueries({
          queryKey: financeKeys.expenseDetail(expenseId),
        }),
      )
    }

    await Promise.all(tasks)
  }

  const createMutation = useMutation({
    mutationFn: expenseService.create,
    onSuccess: () => invalidateExpenses(),
  })

  const updateMutation = useMutation({
    mutationFn: ({ expenseId, payload }) =>
      expenseService.update(expenseId, payload),
    onSuccess: (_, variables) =>
      invalidateExpenses(variables.expenseId),
  })

  const addEvidenceMutation = useMutation({
    mutationFn: async ({ expenseId, file }) => {
      const ticket =
        await expenseService.createEvidenceUploadTicket(
          expenseId,
          file,
        )

      // Upload trực tiếp lên storage, không gửi file qua API backend.
      await uploadByTicket(ticket, file)

      // Chỉ xác nhận khi upload thành công.
      return expenseService.addEvidence(
        expenseId,
        ticket.key,
      )
    },
    onSuccess: (_, variables) =>
      invalidateExpenses(variables.expenseId),
  })

  const removeEvidenceMutation = useMutation({
    mutationFn: ({ expenseId, evidenceId }) =>
      expenseService.removeEvidence(expenseId, evidenceId),

    onSuccess: (_, variables) =>
      invalidateExpenses(variables.expenseId),
  })

  return {
    create: createMutation.mutateAsync,
    update: updateMutation.mutateAsync,
    addEvidence: addEvidenceMutation.mutateAsync,
    removeEvidence: removeEvidenceMutation.mutateAsync,

    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isUploadingEvidence: addEvidenceMutation.isPending,
    isRemovingEvidence: removeEvidenceMutation.isPending,
  }
}

export default useManagerExpenses
