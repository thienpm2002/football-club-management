import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LogIn, Mail } from 'lucide-react'

import { loginSchema } from '@/features/auth/schemas/auth.schema'
import authService from '@/features/auth/services/auth.service'
import useAuthStore from '@/features/auth/stores/auth.store'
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

function LoginPage() {

  const navigate = useNavigate()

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

  function handleValidationError(details) {
    if (!Array.isArray(details) || details.length === 0) {
      setError('root.server', {
        type: 'server',
        message: 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.',
      })
      return
    }

    const allowedFields = [
      'email',
      'password',
    ]

    let hasFieldError = false

    for (const detail of details) {
      const { field, message } = detail

      if (allowedFields.includes(field) && message) {
        setError(field, {
          type: 'server',
          message,
        })

        hasFieldError = true
      }
    }

    if (!hasFieldError) {
      setError('root.server', {
        type: 'server',
        message: 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.',
      })
    }
  }

  async function onSubmit(data) {
    // TODO: Integrate login API later.
    try {
      const payload = {
        email: data.email,
        password: data.password,
      }

      const res = await authService.login(payload)

      useAuthStore.getState().setAuth(
        res.data.user,
        res.data.accessToken,
      )

      setUnverifiedEmail('')
      setResendError('')

      navigate(ROUTES.HOME)

    } catch (error) {
      const apiError = error.apiError

      switch (apiError?.code) {
        case 'INVALID_CREDENTIALS':
          setError('root.server', {
            type: 'server',
            message: 'Email hoặc mật khẩu không chính xác.',
        })
        break

        case 'VALIDATION_ERROR':
          handleValidationError(apiError.details)
        break

        case 'TOO_MANY_REQUESTS':
          setError('root.server', {
            type: 'server',
            message:
              apiError.message ||
              'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.',
        })
        break

        case 'EMAIL_NOT_VERIFIED':
          setUnverifiedEmail(data.email)
          setError('root.server', {
            type: 'server',
            message: 'Tài khoản chưa được xác thực email.',
          })
        break

        case 'ACCOUNT_DISABLED':
          setError('root.server', {
            type: 'server',
            message: apiError.message || 'Tài khoản của bạn hiện không thể đăng nhập.',
          })
        break

        default:
          setError('root.server', {
            type: 'server',
            message:
              apiError?.message ||
              'Đăng nhập thất bại. Vui lòng thử lại sau.',
        })
      }
    }
  }

  async function handleResendVerification() {
    if (!unverifiedEmail || isResendingVerification) return

    setIsResendingVerification(true)
    setResendError('')

    try {
      await authService.resendVerificationEmail(unverifiedEmail)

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
        error.apiError?.message ||
          'Không thể gửi email xác thực. Vui lòng thử lại sau.',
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