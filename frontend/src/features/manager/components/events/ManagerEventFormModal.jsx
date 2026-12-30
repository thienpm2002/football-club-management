import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import Modal from '@/shared/components/common/Modal'
import TextField from '@/shared/components/common/TextField'
import TextAreaField from '@/shared/components/common/TextAreaField'
import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'

import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
} from '@/shared/lib/errors/api-error'

import {
  managerEventSchema,
  managerEventDefaults,
} from '@/features/manager/schemas/managerEvent.schema'


function toDateTimeInput(value) {
  return value ? String(value).slice(0, 16) : ''
}

function ManagerEventFormModal({
  open,
  onOpenChange,
  event,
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
    resolver: zodResolver(managerEventSchema),
    mode: 'onTouched',
    defaultValues: managerEventDefaults,
  })

  const busy = isSubmitting || formSubmitting

  useEffect(() => {
    if (!open) return

    reset(event ? {
        name: event.name ?? '',
        description: event.description ?? '',
        location:
        event.location === 'Chưa cập nhật địa điểm'
            ? ''
            : event.location ?? '',
        startAt: toDateTimeInput(event.startAt),
        endAt: toDateTimeInput(event.endAt),
    } : managerEventDefaults)
  }, [open, event, reset])

  async function submit(values) {
    const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        location: values.location.trim(),
        startAt: values.startAt,
        endAt: values.endAt || null,
    }

    try {
        await onSubmit(payload)
        onOpenChange(false)
    } catch (error) {
        const handled = applyApiValidationErrors(
            error,
            setError,
            {
                allowedFields: [
                'name',
                'description',
                'location',
                'startAt',
                'endAt',
                ],
            },
        )

        if (!handled) {
            applyBusinessErrorToForm(error, setError, {
                fieldMap: {
                INVALID_END_AT: 'endAt',
                },
                fallbackMessage: 'Không thể lưu sự kiện. Vui lòng thử lại.',
            })
        }
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !busy && onOpenChange(next)}
      title={event ? 'Chỉnh sửa sự kiện' : 'Tạo sự kiện mới'}
      description={
        event
          ? 'Cập nhật thông tin sự kiện của câu lạc bộ.'
          : 'Tạo một sự kiện mới cho câu lạc bộ.'
      }
      className="max-w-2xl"
    >
      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="space-y-5"
      >
        <TextField
          id="manager-event-name"
          label="Tên sự kiện"
          required
          maxLength={150}
          placeholder="Ví dụ: Giao hữu cuối năm"
          disabled={busy}
          error={errors.name?.message}
          {...register('name')}
        />

        <TextAreaField
          id="manager-event-description"
          label="Mô tả"
          rows={4}
          maxLength={5000}
          placeholder="Mô tả nội dung sự kiện..."
          disabled={busy}
          error={errors.description?.message}
          {...register('description')}
        />

        <TextField
          id="manager-event-location"
          label="Địa điểm"
          maxLength={255}
          placeholder="Nhập địa điểm tổ chức"
          disabled={busy}
          error={errors.location?.message}
          {...register('location')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="manager-event-start"
            label="Thời gian bắt đầu"
            type="datetime-local"
            required
            disabled={busy}
            error={errors.startAt?.message}
            {...register('startAt')}
          />

          <TextField
            id="manager-event-end"
            label="Thời gian kết thúc"
            type="datetime-local"
            disabled={busy}
            error={errors.endAt?.message}
            {...register('endAt')}
          />
        </div>

        {errors.root?.server && (
          <Alert>{errors.root.server.message}</Alert>
        )}

        <div className="flex justify-end gap-3 border-t border-surface-dim/60 pt-4">
          <Button
            type="button"
            variant="soft"
            size="cta"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>

          <Button type="submit" size="cta" disabled={busy}>
            {busy
              ? 'Đang lưu...'
              : event
                ? 'Lưu thay đổi'
                : 'Tạo sự kiện'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default ManagerEventFormModal
