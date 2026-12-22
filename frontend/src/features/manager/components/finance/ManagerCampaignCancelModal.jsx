import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import Modal from '@/shared/components/common/Modal'
import TextAreaField from '@/shared/components/common/TextAreaField'
import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'

import {
  cancelContributionCampaignSchema,
} from '@/features/finance/schemas/contributionCampaign.schema'

import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
} from '@/shared/lib/errors/api-error'

function ManagerCampaignCancelModal({
  open,
  campaign,
  onOpenChange,
  onSubmit,
  isSubmitting,
}) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: {
      errors,
      isSubmitting: formSubmitting,
    },
  } = useForm({
    resolver: zodResolver(cancelContributionCampaignSchema),
    mode: 'onTouched',
    defaultValues: {
      reason: '',
    },
  })

  const busy = isSubmitting || formSubmitting

  function handleOpenChange(nextOpen) {
    if (busy) return

    if (!nextOpen) {
      reset({ reason: '' })
    }

    onOpenChange(nextOpen)
  }

  async function submit(values) {
    try {
      await onSubmit(values.reason)
      reset({ reason: '' })
      onOpenChange(false)
    } catch (error) {
      const handled = applyApiValidationErrors(
        error,
        setError,
        {
          allowedFields: ['reason'],
        },
      )

      if (!handled) {
        applyBusinessErrorToForm(error, setError, {
          fallbackMessage:
            'Không thể hủy đợt đóng góp. Vui lòng thử lại.',
        })
      }
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Hủy đợt đóng góp"
      description={campaign?.name}
      className="max-w-lg"
    >
      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="space-y-5"
      >
        <p className="text-sm leading-relaxed text-on-surface-variant">
          Đợt đóng góp sau khi hủy sẽ không thể kích hoạt lại.
          Hãy nhập lý do để lưu lại lịch sử quản lý.
        </p>

        <TextAreaField
          id="campaign-cancel-reason"
          label="Lý do hủy"
          hint="Tối đa 500 ký tự"
          rows={4}
          maxLength={500}
          placeholder="Nhập lý do hủy đợt đóng góp..."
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
            onClick={() => handleOpenChange(false)}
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

export default ManagerCampaignCancelModal