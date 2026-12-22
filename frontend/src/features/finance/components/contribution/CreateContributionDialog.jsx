import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { HandCoins, LoaderCircle } from 'lucide-react'

import {
  createContributionSchema,
} from '@/features/finance/schemas/contribution.schema'

import Modal from '@/shared/components/common/Modal'
import TextAreaField from '@/shared/components/common/TextAreaField'
import Alert from '@/shared/components/common/Alert'

import { Button } from '@/shared/components/ui/button'

import { formatCurrency } from '@/features/finance/lib/finance'

function CreateContributionDialog({
  campaign,
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createContributionSchema),

    defaultValues: {
      amount: 10000,
      note: '',
    },
  })

  async function submit(values) {
    const success = await onSubmit(values)

    if (success) {
      reset()
      onOpenChange(false)
    }
  }

  function handleOpenChange(nextOpen) {
    if (isSubmitting) return

    if (!nextOpen) {
      reset()
    }

    onOpenChange(nextOpen)
  }

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Tạo khoản đóng góp"
      description="Nhập thông tin khoản đóng góp của bạn."
      className="max-w-lg"
    >
      <form
        onSubmit={handleSubmit(submit)}
        className="space-y-5"
        noValidate
      >
        <div className="flex items-center gap-3 rounded-xl bg-surface-container-low p-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <HandCoins size={23} />
          </div>

          <div className="min-w-0">
            <p className="text-xs text-on-surface-variant">
              Đợt đóng góp
            </p>

            <p className="font-semibold text-on-surface">
              {campaign.name}
            </p>
          </div>
        </div>

        <section>
          <label
            htmlFor="contribution-amount"
            className="mb-1.5 block text-body-sm font-semibold text-on-surface"
          >
            Số tiền đóng góp (VND)
          </label>

          <input
            id="contribution-amount"
            type="number"
            min="10000"
            step="1"
            disabled={isSubmitting}
            {...register('amount', {
              valueAsNumber: true,
            })}
            aria-invalid={!!errors.amount}
            className="block w-full rounded-lg border border-surface-dim bg-white px-3.5 py-3 text-lg font-semibold text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            placeholder="Nhập số tiền"
          />

          {errors.amount && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">
              {errors.amount.message}
            </p>
          )}

          <p className="mt-1.5 text-xs text-on-surface-variant">
            Số tiền tối thiểu là {formatCurrency(10000)}.
          </p>
        </section>

        <TextAreaField
          id="contribution-note"
          label="Ghi chú"
          hint="Không bắt buộc"
          rows={4}
          maxLength={500}
          disabled={isSubmitting}
          placeholder="Nhập ghi chú cho khoản đóng góp..."
          error={errors.note?.message}
          {...register('note')}
        />

        <Alert tone="info" showIcon>
          Sau khi tạo thành công, khoản đóng góp sẽ được ghi nhận
          với trạng thái chờ xác nhận.
        </Alert>

        <div className="flex flex-col-reverse justify-end gap-2 border-t border-outline-variant pt-4 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            size="cta"
            disabled={isSubmitting}
            onClick={() => handleOpenChange(false)}
          >
            Hủy
          </Button>

          <Button
            type="submit"
            size="cta"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" />
                Đang tạo...
              </>
            ) : (
              'Xác nhận đóng góp'
            )}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default CreateContributionDialog
