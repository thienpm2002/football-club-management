import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LogIn, Mail } from 'lucide-react'

import { loginSchema } from '@/features/auth/schemas/auth.schema'
import { SITE } from '@/shared/lib/constants'
import { ROUTES } from '@/routes/paths'

import { Button } from '@/shared/components/ui/button'
import Alert from '@/shared/components/common/Alert'
import TextField from '@/shared/components/common/TextField'
import PasswordField from '@/shared/components/common/PasswordField'
import AuthCard from '@/features/auth/components/AuthCard'
import AuthDivider from '@/features/auth/components/AuthDivider'
import AuthLink from '@/features/auth/components/AuthLink'
import AuthSwitch from '@/features/auth/components/AuthSwitch'
import GoogleButton from '@/features/auth/components/GoogleButton'

import useAuthActions from '@/features/auth/hooks/useAuthActions'
import useAuthStore from '@/features/auth/stores/auth.store'

import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
  getApiErrorCode,
  getErrorMessage,
} from '@/shared/lib/errors/api-error'

function LoginPage() {

  const navigate = useNavigate()

  const authActions = useAuthActions()

  const [unverifiedEmail, setUnverifiedEmail] = useState('')
  const [isResendingVerification, setIsResendingVerification] = useState(false)
  const [resendError, setResendError] = useState('')

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: {
      email: '',
      password: '',
    },
  })

  async function onSubmit(data) {
    try {
      const payload = {
        email: data.email,
        password: data.password,
      }

      const res = await authActions.login(payload)

      useAuthStore.getState().setAuth(
        res.data.user,
        res.data.accessToken,
      )

      setUnverifiedEmail('')
      setResendError('')

      navigate(ROUTES.HOME)

    } catch (error) {
      const code = getApiErrorCode(error)

      if (code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(data.email)

        setError('root.server', {
          type: 'server',
          message: getErrorMessage(error),
        })

        return
      }

      if (code === 'VALIDATION_ERROR') {
        applyApiValidationErrors(error, setError, {
          allowedFields: ['email', 'password'],
        })

        return
      }
      
      applyBusinessErrorToForm(error, setError, {
        fallbackMessage: 'Đăng nhập thất bại. Vui lòng thử lại sau.',
      })
    }
  }

  async function handleResendVerification() {
    if (!unverifiedEmail || isResendingVerification) return

    setIsResendingVerification(true)
    setResendError('')

    try {
      await authActions.resendVerificationEmail(unverifiedEmail)

      const deadline = Date.now() + 60 * 1000

      sessionStorage.setItem(
        'check-email-cooldown',
        String(deadline),
      )

      navigate(ROUTES.CHECK_EMAIL, {
        state: {
          email: unverifiedEmail,
          verificationTokenExpiresIn: 1800,
          resendCooldownSeconds: 60,
        },
      })
    } catch (error) {
      setResendError(
        getErrorMessage(
          error,
          'Không thể gửi email xác thực. Vui lòng thử lại sau.',
        ),
      )
    } finally {
      setIsResendingVerification(false)
    }
  }

  return (
    <AuthCard
      title="Đăng nhập"
      description={`Chào mừng bạn quay trở lại với ${SITE.name}.`}
    >
      {(errors.root?.server || unverifiedEmail) && (
        <div className="mb-5 space-y-3">
          {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}

          {unverifiedEmail && (
            <Alert tone="info" title="Email của bạn chưa được xác thực">
              <p>
                Bạn cần xác thực email trước khi đăng nhập. Chúng tôi có thể gửi lại liên kết
                xác thực đến địa chỉ email của bạn.
              </p>

              {resendError && <p className="mt-2 text-error">{resendError}</p>}

              <AuthLink
                onClick={handleResendVerification}
                disabled={isResendingVerification}
                className="mt-3 inline-flex text-body-md"
              >
                {isResendingVerification ? 'Đang gửi email xác thực...' : 'Gửi email xác thực'}
              </AuthLink>
            </Alert>
          )}
        </div>
      )}

      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <TextField
          id="email"
          type="email"
          label="Email"
          icon={Mail}
          autoComplete="email"
          placeholder="Nhập địa chỉ email"
          error={errors.email?.message}
          {...register('email')}
        />

        <PasswordField
          id="password"
          label="Mật khẩu"
          autoComplete="current-password"
          placeholder="Nhập mật khẩu"
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex justify-end">
          <AuthLink to={ROUTES.FORGOT_PASSWORD} tone="primary" className="text-body-sm font-medium">
            Quên mật khẩu?
          </AuthLink>
        </div>

        <Button type="submit" size="cta" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            'Đang xử lý...'
          ) : (
            <>
              Đăng nhập
              <LogIn />
            </>
          )}
        </Button>
      </form>

      <AuthDivider>Hoặc tiếp tục với</AuthDivider>

      <GoogleButton />

      <AuthSwitch text="Chưa có tài khoản?" linkText="Đăng ký ngay" to={ROUTES.REGISTER} />
    </AuthCard>
  )
}

export default LoginPage