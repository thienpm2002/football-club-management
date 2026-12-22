import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import Modal from '@/shared/components/common/Modal'
import TextField from '@/shared/components/common/TextField'
import TextAreaField from '@/shared/components/common/TextAreaField'
import SelectField from '@/shared/components/common/SelectField'
import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'

import { expenseSchema } from '@/features/finance/schemas/expense.schema'

import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
} from '@/shared/lib/errors/api-error'

const EMPTY_VALUES = {
  name: '',
  description: '',
  amount: '',
  expenseDate: new Date().toLocaleDateString('en-CA'),
  paidById: '',
}

const TODAY = EMPTY_VALUES.expenseDate

function ManagerExpenseFormModal({
  open,
  onOpenChange,
  expense,
  members = [],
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
    resolver: zodResolver(expenseSchema),
    mode: 'onTouched',
    defaultValues: EMPTY_VALUES,
  })

  const busy = isSubmitting || formSubmitting

  useEffect(() => {
    if (!open) return

    reset(
      expense
        ? {
            name: expense.name ?? '',
            description: expense.description ?? '',
            amount: String(expense.amount ?? ''),
            expenseDate: String(expense.expenseDate ?? ''),
            paidById: String(expense.paidBy?.id ?? ''),
          }
        : EMPTY_VALUES,
    )
  }, [open, expense, reset])

  async function submit(values) {
    try {
      await onSubmit(values)
      reset(EMPTY_VALUES)
      onOpenChange(false)
    } catch (error) {
      const handled = applyApiValidationErrors(
        error,
        setError,
        {
          allowedFields: [
            'name',
            'description',
            'amount',
            'expenseDate',
            'paidById',
          ],
          fallbackMessage: 'Thông tin khoản chi không hợp lệ.',
        },
      )

      if (!handled) {
        applyBusinessErrorToForm(error, setError, {
          fieldMap: {
            EXPENSE_PAYER_INVALID: 'paidById',
          },
          fallbackMessage: 'Không thể lưu khoản chi.',
        })
      }
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(nextOpen) => {
        if (busy) return
        if (!nextOpen) reset(EMPTY_VALUES)
        onOpenChange(nextOpen)
      }}
      title={expense ? 'Chỉnh sửa khoản chi' : 'Tạo khoản chi'}
      description={
        expense
          ? 'Cập nhật thông tin khoản chi của câu lạc bộ.'
          : 'Ghi nhận một khoản chi mới từ quỹ câu lạc bộ.'
      }
      className="max-w-2xl"
    >
      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="space-y-5"
      >
        <TextField
          id="expense-name"
          label="Tên khoản chi"
          required
          maxLength={150}
          placeholder="Ví dụ: Mua nước uống tập luyện"
          error={errors.name?.message}
          disabled={busy}
          {...register('name')}
        />

        <TextAreaField
          id="expense-description"
          label="Mô tả"
          required
          rows={4}
          placeholder="Mô tả mục đích và nội dung khoản chi..."
          error={errors.description?.message}
          disabled={busy}
          {...register('description')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="expense-amount"
            label="Số tiền (VND)"
            required
            type="number"
            min="1"
            step="1"
            placeholder="100000"
            error={errors.amount?.message}
            disabled={busy}
            {...register('amount')}
          />

          <TextField
            id="expense-date"
            label="Ngày chi"
            required
            type="date"
            max={TODAY}
            error={errors.expenseDate?.message}
            disabled={busy}
            {...register('expenseDate')}
          />
        </div>

        <SelectField
          id="expense-paid-by"
          label="Người thực hiện chi"
          required
          disabled={busy}
          error={errors.paidById?.message}
          options={[
            { value: '', label: 'Chọn thành viên' },
            ...members.map((member) => ({
              value: String(member.userId),
              label: member.displayName,
            })),
          ]}
          {...register('paidById')}
        />

        {errors.root?.server && (
          <Alert>{errors.root.server.message}</Alert>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-surface-dim/60 pt-4">
          <Button
            type="button"
            variant="soft"
            size="cta"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>

          <Button
            type="submit"
            size="cta"
            disabled={busy}
          >
            {busy
              ? 'Đang lưu...'
              : expense
                ? 'Lưu thay đổi'
                : 'Tạo khoản chi'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default ManagerExpenseFormModal
