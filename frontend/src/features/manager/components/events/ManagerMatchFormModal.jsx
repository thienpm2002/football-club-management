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
  managerMatchSchema,
  managerMatchDefaults,
} from '@/features/manager/schemas/managerMatch.schema'

function ManagerMatchFormModal({ open, onOpenChange, event, match, onSubmit, isSubmitting }) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting: formSubmitting },
  } = useForm({
    resolver: zodResolver(managerMatchSchema),
    mode: 'onTouched',
    defaultValues: managerMatchDefaults,
  })

  const busy = isSubmitting || formSubmitting

  const eventLocation = event?.location === 'Chưa cập nhật địa điểm' ? '' : event?.location ?? ''

  useEffect(() => {
    if (!open) return
    reset(match ? {
      teamAName: match.teamAName ?? '',
      teamBName: match.teamBName ?? '',
      startAt: match.startAt ? String(match.startAt).slice(0, 16) : '',
      location: match.location === 'Chưa cập nhật địa điểm' ? '' : match.location ?? '',
    } : { ...managerMatchDefaults, location: eventLocation })
  }, [open, match, eventLocation, reset])

  async function submit(values) {
    try {
      await onSubmit({
        teamAName: values.teamAName.trim(),
        teamBName: values.teamBName.trim(),
        startAt: values.startAt,
        location: values.location.trim(),
      })
      onOpenChange(false)
    } catch (error) {
      const handled = applyApiValidationErrors(error, setError, {
        allowedFields: ['teamAName', 'teamBName', 'startAt', 'location'],
      })
      if (!handled) {
        applyBusinessErrorToForm(error, setError, {
          fieldMap: {
            MATCH_TIME_OUT_OF_EVENT: 'startAt',
            MATCH_TEAMS_MUST_DIFFER: 'teamBName',
          },
          fallbackMessage: 'Không thể lưu trận đấu. Vui lòng thử lại.',
        })
      }
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !busy && onOpenChange(next)}
      title={match ? 'Chỉnh sửa trận đấu' : 'Thêm trận đấu'}
      description="Nhập tên cả hai đội, thời gian và địa điểm thi đấu."
      className="max-w-xl"
    >
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="manager-match-team-a"
            label="Đội A"
            required
            maxLength={70}
            placeholder="Nhập tên đội A"
            disabled={busy}
            error={errors.teamAName?.message}
            {...register('teamAName')}
          />
          <TextField
            id="manager-match-team-b"
            label="Đội B"
            required
            maxLength={70}
            placeholder="Nhập tên đội B"
            disabled={busy}
            error={errors.teamBName?.message}
            {...register('teamBName')}
          />
        </div>
        <TextField
          id="manager-match-start"
          label="Thời gian thi đấu"
          type="datetime-local"
          required
          disabled={busy}
          error={errors.startAt?.message}
          min={event?.startAt?.slice(0, 16)}
          max={event?.endAt?.slice(0, 16)}
          {...register('startAt')}
        />
        <TextField
          id="manager-match-location"
          label="Địa điểm"
          maxLength={255}
          placeholder="Nhập địa điểm thi đấu"
          disabled={busy}
          error={errors.location?.message}
          {...register('location')}
        />
        {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}
        <div className="flex justify-end gap-3 border-t border-surface-dim/60 pt-4">
          <Button type="button" variant="soft" size="cta" disabled={busy} onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button type="submit" size="cta" disabled={busy}>
            {busy ? 'Đang lưu...' : match ? 'Lưu thay đổi' : 'Thêm trận đấu'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default ManagerMatchFormModal
