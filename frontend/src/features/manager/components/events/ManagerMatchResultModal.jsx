import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import Modal from '@/shared/components/common/Modal'
import TextField from '@/shared/components/common/TextField'
import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'
import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
} from '@/shared/lib/errors/api-error'
import {
  managerMatchResultSchema,
  managerMatchResultDefaults,
} from '@/features/manager/schemas/managerMatch.schema'

function ManagerMatchResultModal({ open, onOpenChange, match, onSubmit, isSubmitting }) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting: formSubmitting },
  } = useForm({
    resolver: zodResolver(managerMatchResultSchema),
    mode: 'onTouched',
    defaultValues: managerMatchResultDefaults,
  })
  const busy = isSubmitting || formSubmitting

  useEffect(() => {
    if (!open) return
    reset({
      teamAScore: String(match?.teamAScore ?? ''),
      teamBScore: String(match?.teamBScore ?? ''),
    })
  }, [open, match, reset])

  async function submit(values) {
    try {
      await onSubmit({
        teamAScore: values.teamAScore,
        teamBScore: values.teamBScore,
      })
      onOpenChange(false)
    } catch (error) {
      const handled = applyApiValidationErrors(error, setError, {
        allowedFields: ['teamAScore', 'teamBScore'],
      })
      if (!handled) {
        applyBusinessErrorToForm(error, setError, {
          fallbackMessage: 'Không thể cập nhật tỷ số.',
        })
      }
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !busy && onOpenChange(next)}
      title="Cập nhật tỷ số"
      description={`${match?.teamAName ?? 'Đội A'} vs ${match?.teamBName ?? 'Đội B'}`}
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <TextField
            id="manager-team-a-score"
            label={`Tỷ số ${match?.teamAName ?? 'đội A'}`}
            type="number" min="0" max="99" required disabled={busy}
            error={errors.teamAScore?.message}
            {...register('teamAScore')}
          />
          <TextField
            id="manager-team-b-score"
            label={`Tỷ số ${match?.teamBName ?? 'đội B'}`}
            type="number" min="0" max="99" required disabled={busy}
            error={errors.teamBScore?.message}
            {...register('teamBScore')}
          />
        </div>
        <p className="text-xs leading-relaxed text-on-surface-variant">
          Lưu tỷ số sẽ tự chuyển trận đấu sang trạng thái đã kết thúc. Bạn vẫn có thể điều chỉnh lại tỷ số sau đó.
        </p>
        {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}
        <div className="flex justify-end gap-3 border-t border-surface-dim/60 pt-4">
          <Button type="button" variant="soft" size="cta" disabled={busy} onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button type="submit" size="cta" disabled={busy}>{busy ? 'Đang lưu...' : 'Lưu tỷ số'}</Button>
        </div>
      </form>
    </Modal>
  )
}

export default ManagerMatchResultModal
