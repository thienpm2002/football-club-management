import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'

import { AccountStatusBadge } from '@/features/admin/components/UserBadges'
import { changeAccountStatusSchema } from '@/features/admin/schemas/admin-user.schema'
import Alert from '@/shared/components/common/Alert'
import Modal from '@/shared/components/common/Modal'
import RadioCardGroup from '@/shared/components/common/RadioCardGroup'
import TextAreaField from '@/shared/components/common/TextAreaField'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { Button } from '@/shared/components/ui/button'
import { STATUSES } from '@/features/admin/lib/admin'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

const STATUS_TRANSITIONS = {
  ACTIVE: ['ACTIVE', 'LOCKED', 'DISABLED', 'ANONYMIZED'],
  LOCKED: ['LOCKED', 'ACTIVE', 'DISABLED', 'ANONYMIZED'],
  DISABLED: ['DISABLED', 'ANONYMIZED'],
  ANONYMIZED: ['ANONYMIZED'],
}

function getStatusOptions(currentStatus) {
  const allowedStatuses =
    STATUS_TRANSITIONS[currentStatus] ?? [currentStatus]

  return allowedStatuses.map((value) => ({
    value,
    label: STATUSES[value].label,
    description: STATUSES[value].description,
    danger: value === 'ANONYMIZED',
  }))
}


function StatusForm({ user, onSubmit, onClose }) {

  const [apiError, setApiError] = useState('')
  const options = getStatusOptions(user.accountStatus)

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changeAccountStatusSchema),
    defaultValues: {
      accountStatus: user.accountStatus,
      reason: '',
      understood: false,
    },
  })

  const accountStatus = useWatch({ control, name: 'accountStatus' })
  const understood = useWatch({ control, name: 'understood' })
  const isAnonymize = accountStatus === 'ANONYMIZED'

  const canSubmit =
    accountStatus !== user.accountStatus &&
    (!isAnonymize || understood) &&
    !isSubmitting

  async function handleFormSubmit(values) {
    setApiError('')

    try {
      // Không gửi trường understood lên backend.
      await onSubmit({
        accountStatus: values.accountStatus,
        reason: values.reason,
      })
    } catch (err) {
      setApiError(
        getErrorMessage(
          err,
          'Không thể đổi trạng thái lúc này. Vui lòng thử lại sau.',
        ),
      )
    }
  }

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-5"
    >
      <div className="flex items-center gap-3 rounded-lg bg-surface-container-low p-3">
        <UserAvatar name={user.displayName} size="md" />

        <div className="min-w-0 flex-1">
          <p className="truncate text-body-md font-semibold text-on-surface">
            {user.displayName}
          </p>
          <p className="truncate text-xs text-on-surface-variant">
            {user.email}
          </p>
        </div>

        <AccountStatusBadge accountStatus={user.accountStatus} />
      </div>

      <Controller
        name="accountStatus"
        control={control}
        render={({ field }) => (
          <RadioCardGroup
            legend="Chọn trạng thái mới"
            name={field.name}
            options={options}
            value={field.value}
            onChange={(value) => {
              field.onChange(value)
              setValue('understood', false)
            }}
            disabled={isSubmitting}
          />
        )}
      />

      {errors.accountStatus && (
        <p role="alert" className="text-xs text-destructive">
          {errors.accountStatus.message}
        </p>
      )}

      <TextAreaField
        id="status-reason"
        label="Lý do"
        hint="(Không bắt buộc, được ghi vào nhật ký)"
        rows={2}
        maxLength={500}
        placeholder="Ví dụ: Vi phạm nội quy sinh hoạt..."
        error={errors.reason?.message}
        disabled={isSubmitting}
        {...register('reason')}
      />

      {isAnonymize && (
        <>
          <Alert tone="error" title="Hành động không thể hoàn tác">
            Họ tên, email và số điện thoại sẽ bị xóa vĩnh viễn,
            tài khoản không thể khôi phục.
          </Alert>

          <label className="flex cursor-pointer items-start gap-2.5 text-body-sm font-medium text-on-surface">
            <input
              type="checkbox"
              {...register('understood')}
              disabled={isSubmitting}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            Tôi hiểu rằng hành động này không thể hoàn tác.
          </label>

          {errors.understood && (
            <p role="alert" className="text-xs text-destructive">
              {errors.understood.message}
            </p>
          )}
        </>
      )}

      {apiError && <Alert>{apiError}</Alert>}

      <div className="flex items-center justify-end gap-3 pt-1">
        <Button
          type="button"
          variant="soft"
          size="cta"
          disabled={isSubmitting}
          onClick={onClose}
        >
          Hủy
        </Button>

        <Button
          type="submit"
          size="cta"
          variant={isAnonymize ? 'destructive' : 'default'}
          disabled={!canSubmit}
        >
          {isSubmitting ? (
            <>
              <LoaderCircle className="animate-spin" />
              Đang lưu...
            </>
          ) : isAnonymize ? (
            'Ẩn danh vĩnh viễn'
          ) : (
            'Cập nhật trạng thái'
          )}
        </Button>
      </div>
    </form>
  )
}

// user = null thì đóng. onSubmit({ accountStatus, reason }) trả Promise.
function ChangeStatusDialog({ user, onSubmit, onClose }) {
  return (
    <Modal
      open={Boolean(user)}
      onOpenChange={(open) => !open && onClose()}
      title="Thay đổi trạng thái tài khoản"
      description="Khóa, vô hiệu hóa hoặc ẩn danh tài khoản người dùng"
      className="max-w-lg"
    >
      {user && <StatusForm key={user.id} user={user} onSubmit={onSubmit} onClose={onClose} />}
    </Modal>
  )
}

export default ChangeStatusDialog
