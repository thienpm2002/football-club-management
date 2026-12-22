import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react'

import { resetPasswordSchema } from '@/features/auth/schemas/auth.schema'

import useAuthActions from '@/features/auth/hooks/useAuthActions'

import { ROUTES } from '@/routes/paths'

import { Button } from '@/shared/components/ui/button'
import Alert from '@/shared/components/common/Alert'
import PasswordField from '@/shared/components/common/PasswordField'
import AuthCard from '@/features/auth/components/AuthCard'
import AuthLink from '@/features/auth/components/AuthLink'
import AuthLinkButton from '@/features/auth/components/AuthLinkButton'
import AuthStatus from '@/features/auth/components/AuthStatus'
import AuthSwitch from '@/features/auth/components/AuthSwitch'
import PasswordStrength from '@/features/auth/components/PasswordStrength'

import {
  applyApiValidationErrors,
  getApiErrorCode,
  getErrorMessage,
} from '@/shared/lib/errors/api-error'

function ResetPasswordPage() {
  const authActions = useAuthActions()

  const [searchParams, setSearchParams] = useSearchParams()
  const token = searchParams.get('token')

  const [status, setStatus] = useState(token ? 'form' : 'invalid-token')
  const [submitError, setSubmitError] = useState('')

  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  const password = useWatch({
    control,
    name: 'password',
    defaultValue: '',
  })

  async function onSubmit(data) {
    if (!token) {
      setStatus('invalid-token')
      return
    }

    // Clear errors from the previous submission.
    setSubmitError('')
    clearErrors('password')

    try {
      await authActions.resetPassword({
        token,
        password: data.password,
      })

      setStatus('success')

      // Remove token from the URL after successful reset.
      setSearchParams({}, { replace: true })
    } catch (error) {
      const code = getApiErrorCode(error)

      if (code === 'PASSWORD_RESET_TOKEN_EXPIRED') {
        setStatus('expired-token')
        return
      }

      if (code === 'INVALID_PASSWORD_RESET_TOKEN') {
        setStatus('invalid-token')
        return
      }

      if (code === 'VALIDATION_ERROR') {
        applyApiValidationErrors(error, setError, {
          allowedFields: ['password'],
          fieldMap: {
            newPassword: 'password',
          },
          rootField: 'root.server',
        })

        return
      }

      setSubmitError(
        getErrorMessage(
          error,
          'Đã xảy ra lỗi khi đặt lại mật khẩu. Vui lòng thử lại sau.',
        ),
      )
    }
  }

  // ========================
  // Success State
  // ========================

  if (status === 'success') {
    return (
      <AuthCard>
        <AuthStatus
          icon={CheckCircle2}
          tone="success"
          title="Đổi mật khẩu thành công!"
          description="Mật khẩu của bạn đã được cập nhật. Hãy sử dụng mật khẩu mới để đăng nhập vào tài khoản."
        >
          <AuthLinkButton to={ROUTES.LOGIN}>Đăng nhập ngay</AuthLinkButton>
        </AuthStatus>
      </AuthCard>
    )
  }

  // ========================
  // Invalid / Expired Token
  // ========================

  if (status === 'invalid-token' || status === 'expired-token') {
    return (
      <AuthCard>
        <AuthStatus
          icon={AlertCircle}
          tone="warning"
          title={
            status === 'expired-token'
              ? 'Liên kết đã hết hạn'
              : 'Liên kết không hợp lệ'
          }
          description={
            status === 'expired-token'
              ? 'Liên kết đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu một liên kết mới để tiếp tục.'
              : 'Liên kết đặt lại mật khẩu không hợp lệ, đã được sử dụng hoặc không còn hiệu lực. Vui lòng yêu cầu một liên kết mới.'
          }
          footer={
            <p className="text-body-sm text-on-surface-variant">
              Quay lại{' '}
              <AuthLink to={ROUTES.LOGIN}>đăng nhập</AuthLink>
            </p>
          }
        >
          <AuthLinkButton to={ROUTES.FORGOT_PASSWORD}>Yêu cầu liên kết mới</AuthLinkButton>
        </AuthStatus>
      </AuthCard>
    )
  }

  // ========================
  // Reset Password Form
  // ========================

  return (
    <AuthCard>
      <AuthStatus
        icon={LockKeyhole}
        title="Đặt lại mật khẩu"
        description="Tạo mật khẩu mới cho tài khoản của bạn. Hãy chọn mật khẩu mà bạn chưa sử dụng trước đây."
      >
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5 text-left">
          <div>
            <PasswordField
              id="password"
              label="Mật khẩu mới"
              autoComplete="new-password"
              placeholder="Nhập mật khẩu mới"
              disabled={isSubmitting}
              helper="Mật khẩu phải có ít nhất 8 ký tự."
              showLabel="Hiển thị mật khẩu"
              error={errors.password?.message}
              {...register('password')}
            />

            <PasswordStrength password={password} />
          </div>

          <PasswordField
            id="confirmPassword"
            label="Xác nhận mật khẩu mới"
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            disabled={isSubmitting}
            showLabel="Hiển thị mật khẩu xác nhận"
            hideLabel="Ẩn mật khẩu xác nhận"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          {/* API Error */}
          {(submitError || errors.root?.server) && (
            <Alert showIcon>
              {submitError || errors.root.server.message}
            </Alert>
          )}

          {/* Submit */}
          <Button type="submit" size="cta" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" />
                Đang cập nhật...
              </>
            ) : (
              <>
                <ShieldCheck />
                Đặt lại mật khẩu
              </>
            )}
          </Button>
        </form>

        <AuthSwitch text="Bạn nhớ lại mật khẩu rồi?" linkText="Đăng nhập" to={ROUTES.LOGIN} />
      </AuthStatus>
    </AuthCard>
  )
}

export default ResetPasswordPage