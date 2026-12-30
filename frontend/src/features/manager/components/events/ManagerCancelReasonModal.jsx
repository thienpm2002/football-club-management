import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import Modal from '@/shared/components/common/Modal'
import TextAreaField from '@/shared/components/common/TextAreaField'
import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'

import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
} from '@/shared/lib/errors/api-error'

import {
  managerCancelSchema,
  managerCancelDefaults,
} from '@/features/manager/schemas/managerCancel.schema'

function ManagerCancelReasonModal({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  isSubmitting,
}) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting: formSubmitting },
  } = useForm({
    resolver: zodResolver(managerCancelSchema),
    defaultValues: managerCancelDefaults,
  })

  const busy = isSubmitting || formSubmitting

  useEffect(() => {
    if (open) reset({ reason: '' })
  }, [open, reset])

  async function submit(values) {
    try {
      await onSubmit(values.reason)
      onOpenChange(false)
    } catch (error) {
      const handled = applyApiValidationErrors(
        error,
        setError,
        { allowedFields: ['reason'] },
      )

      if (!handled) {
        applyBusinessErrorToForm(error, setError, {
          fallbackMessage: 'Không thể hủy. Vui lòng thử lại.',
        })
      }
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !busy && onOpenChange(next)}
      title={title}
      description={description}
      className="max-w-lg"
    >
      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="space-y-5"
      >
        <TextAreaField
          id="manager-cancel-reason"
          label="Lý do hủy"
          hint="Tối đa 500 ký tự"
          rows={4}
          maxLength={500}
          placeholder="Nhập lý do hủy..."
          disabled={busy}
          error={errors.reason?.message}
          {...register('reason')}
        />

        {errors.root?.server && (
          <Alert>{errors.root.server.message}</Alert>
        )}

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="soft"
            size="cta"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Quay lại
          </Button>

          <Button
            type="submit"
            variant="destructive"
            size="cta"
            disabled={busy}
          >
            {busy ? 'Đang hủy...' : 'Xác nhận hủy'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default ManagerCancelReasonModal
