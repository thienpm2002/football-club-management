import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, LoaderCircle, RotateCcw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import PasswordStrength from '@/features/auth/components/PasswordStrength'
import Alert from '@/shared/components/common/Alert'
import PasswordField from '@/shared/components/common/PasswordField'
import { Button } from '@/shared/components/ui/button'
import { changePasswordSchema } from '@/features/user/schemas/user.schema'
import useChangePassword from '@/features/user/hooks/useChangePassword'
import { toast } from '@/shared/stores/toast.store'

import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
  getApiErrorCode,
} from '@/shared/lib/errors/api-error'

const EMPTY_VALUES = { currentPassword: '', newPassword: '', confirmPassword: '' }

function PasswordForm() {

  const { changePassword } = useChangePassword()

  const {
    register,
    handleSubmit,
    control,
    getValues,
    trigger,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onTouched',
    defaultValues: EMPTY_VALUES,
  })

  const newPassword = useWatch({ control, name: 'newPassword' })
  const confirmPassword = useWatch({ control, name: 'confirmPassword' })
  const isMatching = Boolean(confirmPassword) && confirmPassword === newPassword

  const navigate = useNavigate()

  async function onSubmit(data) {

    const payload = {
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    }
    
    try {
      await changePassword(payload)

      reset(EMPTY_VALUES)

      navigate('/login')

      toast.success(
        'Đổi mật khẩu thành công',
        'Vui lòng đăng nhập lại với mật khẩu mới.',
      )
    } catch (error) {
      const code = getApiErrorCode(error)

      if (code === 'VALIDATION_ERROR') {
        applyApiValidationErrors(error, setError, {
          allowedFields: ['currentPassword', 'newPassword'],
        })

        return
      }

      applyBusinessErrorToForm(error, setError, {
        fieldMap: {
          INVALID_CURRENT_PASSWORD: 'currentPassword',
          PASSWORD_UNCHANGED: 'newPassword',
        },
        fallbackMessage: 'Không thể đổi mật khẩu lúc này. Vui lòng thử lại sau.',
      })
    }
  }

  return (
    <section className="rounded-xl border border-outline-variant bg-card p-6 shadow-sm sm:p-8">
      <header className="mb-6 border-b border-outline-variant pb-6">
        <h2 className="text-headline-md font-semibold tracking-tight text-on-surface">Đổi mật khẩu</h2>
        <p className="mt-1 text-body-md text-on-surface-variant">
          Cập nhật mật khẩu định kỳ để bảo vệ tài khoản thành viên của bạn.
        </p>
      </header>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <PasswordField
          id="current-password"
          label="Mật khẩu hiện tại"
          required
          autoComplete="current-password"
          placeholder="Nhập mật khẩu đang sử dụng"
          disabled={isSubmitting}
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />

        <div>
          <PasswordField
            id="new-password"
            label="Mật khẩu mới"
            required
            autoComplete="new-password"
            placeholder="Nhập mật khẩu mới (tối thiểu 8 ký tự)"
            disabled={isSubmitting}
            helper="Nên kết hợp chữ hoa, chữ số và ký tự đặc biệt."
            error={errors.newPassword?.message}
            {...register('newPassword', {
              // Chỉ kiểm tra lại ô xác nhận khi người dùng đã gõ vào đó (tránh báo lỗi "chưa nhập" quá sớm).
              onChange: () => {
                if (getValues('confirmPassword')) trigger('confirmPassword')
              },
            })}
          />
          <PasswordStrength password={newPassword} />
        </div>

        <PasswordField
          id="confirm-new-password"
          label="Xác nhận mật khẩu mới"
          required
          showLabel="Hiện mật khẩu xác nhận"
          hideLabel="Ẩn mật khẩu xác nhận"
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu mới"
          disabled={isSubmitting}
          helper={isMatching ? 'Mật khẩu xác nhận trùng khớp.' : undefined}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Alert tone="info" showIcon className="font-normal text-on-surface-variant">
          Hãy dùng mật khẩu riêng cho tài khoản này, không trùng với email hoặc mạng xã hội của bạn.
        </Alert>

        {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}

        <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-4">
          <Button type="button" variant="soft" size="cta" disabled={!isDirty || isSubmitting} onClick={() => reset(EMPTY_VALUES)}>
            <RotateCcw />
            Đặt lại
          </Button>

          <Button type="submit" size="cta" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <KeyRound />
                Đổi mật khẩu
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  )
}

export default PasswordForm