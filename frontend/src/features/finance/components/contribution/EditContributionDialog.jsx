import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import Modal from '@/shared/components/common/Modal'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import TextAreaField from '@/shared/components/common/TextAreaField'
import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'

import { formatCurrency } from '@/features/finance/lib/finance'

import {
  updateContributionSchema,
} from '@/features/finance/schemas/contribution.schema'

import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
  getApiErrorCode,
} from '@/shared/lib/errors/api-error'

import { toast } from '@/shared/stores/toast.store'

function EditContributionDialog({
  open,
  contribution,
  onOpenChange,
  onSubmit,
  getPendingPayment,
  onCancelPayment,
  isSubmitting,
  isCancellingPayment,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [paymentIssue, setPaymentIssue] = useState(null)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(updateContributionSchema),
    mode: 'onTouched',
    defaultValues: {
      amount: contribution?.amount ?? 10000,
      note: contribution?.note ?? '',
    },
  })

  const amount = useWatch({
    control,
    name: 'amount',
  })

  const note = useWatch({
    control,
    name: 'note',
  })

  const currentPaymentIssue =
    open && paymentIssue?.contributionId === contribution?.id
      ? paymentIssue
      : null

  const pendingPayment = currentPaymentIssue?.payment ?? null
  const paymentError = currentPaymentIssue?.error ?? ''

  useEffect(() => {
    if (open && contribution) {
      reset({
        amount: contribution.amount,
        note: contribution.note ?? '',
      })
    }
  }, [open, contribution, reset])

  function handleOpenChange(nextOpen) {
    if (isSubmitting || isCancellingPayment) return

    if (!nextOpen) {
      reset()
      setPaymentIssue(null)
      setConfirmOpen(false)
    }

    onOpenChange(nextOpen)
  }

  function submit() {
    clearErrors()
    setPaymentError('')
    setConfirmOpen(true)
  }

  async function confirmUpdate() {
    if (!contribution) return

    setConfirmOpen(false)

    try {
      await onSubmit({
        id: contribution.id,
        payload: {
          amount: Number(amount),
          note: note?.trim() || null,
        },
      })

      reset()
      onOpenChange(false)
    } catch (error) {
      const code = getApiErrorCode(error)

      if (code === 'CONTRIBUTION_HAS_PENDING_PAYMENT') {
        try {
          const payment = await getPendingPayment(contribution.id)

          let errorMessage

          if (payment?.paymentMethod === 'CASH') {
            errorMessage =
              'Bạn đang có yêu cầu thanh toán tiền mặt chờ xử lý. Hãy hủy yêu cầu thanh toán này trước khi thay đổi số tiền.'
          } else if (payment?.paymentMethod === 'ONLINE_GATEWAY') {
            errorMessage =
              'Bạn đang có giao dịch thanh toán online chờ xử lý. Bạn không thể tự hủy giao dịch này. Vui lòng chờ giao dịch hết hạn theo thời gian cấu hình của hệ thống rồi thử sửa lại.'
          } else {
            errorMessage =
              'Khoản đóng góp đang có thanh toán chờ xử lý. Vui lòng kiểm tra giao dịch trước khi sửa số tiền.'
          }

          setPaymentIssue({
            contributionId: contribution.id,
            payment,
            error: errorMessage,
          })
        } catch {
          setPaymentIssue({
            contributionId: contribution.id,
            payment: null,
            error:
              'Khoản đóng góp đang có thanh toán chờ xử lý. Không thể lấy thông tin giao dịch, vui lòng tải lại và thử lại sau.',
          })
        }

        return
      }

      const handled = applyApiValidationErrors(
        error,
        setError,
        {
          allowedFields: ['amount', 'note'],
        },
      )

      if (!handled) {
        applyBusinessErrorToForm(error, setError, {
          fallbackMessage:
            'Không thể cập nhật khoản đóng góp. Vui lòng thử lại.',
        })
      }
    }
  }

  async function cancelCashPayment() {
    if (!pendingPayment || pendingPayment.paymentMethod !== 'CASH') {
      return
    }

    try {
      await onCancelPayment(pendingPayment.id)

      setPaymentIssue(null)

      toast.success(
        'Đã hủy yêu cầu thanh toán tiền mặt',
        'Bạn có thể tiếp tục cập nhật khoản đóng góp.',
      )
    } catch {
      setPaymentIssue((current) =>
        current
          ? {
              ...current,
              error:
                'Không thể hủy yêu cầu thanh toán. Vui lòng tải lại và thử lại.',
            }
          : current,
      )
    }
  }

  return (
    <>
      <Modal
        open={open}
        onOpenChange={handleOpenChange}
        title="Sửa khoản đóng góp"
        description={contribution?.campaignName}
        className="max-w-lg"
      >
        <form
          onSubmit={handleSubmit(submit)}
          noValidate
          className="space-y-5"
        >
          <div>
            <label
              htmlFor="edit-contribution-amount"
              className="mb-1.5 block text-sm font-semibold text-on-surface"
            >
              Số tiền đóng góp (VND)
            </label>

            <input
              id="edit-contribution-amount"
              type="number"
              min="10000"
              step="1"
              disabled={isSubmitting}
              {...register('amount', {
                valueAsNumber: true,
              })}
              className="w-full rounded-lg border border-surface-dim bg-white px-3.5 py-3 text-base font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />

            {errors.amount && (
              <p className="mt-1 text-xs text-error">
                {errors.amount.message}
              </p>
            )}

            <p className="mt-1 text-xs text-on-surface-variant">
              Giá trị hiện tại: {formatCurrency(contribution?.amount)}
            </p>
          </div>

          <TextAreaField
            id="edit-contribution-note"
            label="Ghi chú"
            hint="Tối đa 500 ký tự"
            rows={4}
            maxLength={500}
            disabled={isSubmitting}
            placeholder="Nhập ghi chú..."
            error={errors.note?.message}
            {...register('note')}
          />

          {errors.root?.server && (
            <Alert>{errors.root.server.message}</Alert>
          )}

          {paymentError && (
            <Alert tone="warning" title="Không thể sửa số tiền">
              <p>{paymentError}</p>

              {pendingPayment?.paymentMethod === 'CASH' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  disabled={isCancellingPayment}
                  onClick={cancelCashPayment}
                >
                  {isCancellingPayment
                    ? 'Đang hủy payment...'
                    : 'Hủy yêu cầu thanh toán tiền mặt'}
                </Button>
              )}
            </Alert>
          )}

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="soft"
              size="cta"
              disabled={isSubmitting}
              onClick={() => handleOpenChange(false)}
            >
              Đóng
            </Button>

            <Button
              type="submit"
              size="cta"
              disabled={isSubmitting}
            >
              Xác nhận cập nhật
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Xác nhận cập nhật"
        description={
          <>
            Bạn có chắc chắn muốn cập nhật số tiền thành{' '}
            <strong>{formatCurrency(Number(amount))}</strong>?
            Ghi chú cũng sẽ được lưu theo thông tin mới.
          </>
        }
        confirmLabel="Cập nhật"
        isLoading={isSubmitting}
        onConfirm={confirmUpdate}
      />
    </>
  )
}

export default EditContributionDialog