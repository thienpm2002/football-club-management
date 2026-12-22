import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, Phone, UserRound } from 'lucide-react'

import { registerSchema } from '@/features/auth/schemas/auth.schema'
import { SITE } from '@/shared/lib/constants'
import { ROUTES } from '@/routes/paths'

import { Button } from '@/shared/components/ui/button'
import Alert from '@/shared/components/common/Alert'
import TextField from '@/shared/components/common/TextField'
import PasswordField from '@/shared/components/common/PasswordField'
import AuthCard from '@/features/auth/components/AuthCard'
import AuthDivider from '@/features/auth/components/AuthDivider'
import AuthSwitch from '@/features/auth/components/AuthSwitch'
import GoogleButton from '@/features/auth/components/GoogleButton'

import useAuthActions from '@/features/auth/hooks/useAuthActions'

import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
  getApiErrorCode,
} from '@/shared/lib/errors/api-error'

function saveResendCooldown(seconds) {
  const deadline = Date.now() + seconds * 1000

  sessionStorage.setItem(
    'check-email-cooldown',
    String(deadline),
  )
}

function RegisterPage() {
  const navigate = useNavigate()
  const authActions = useAuthActions()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: {
      displayName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(data) {
    try {
      const payload = {
        displayName: data.displayName,
        email: data.email,
        phone: data.phone,
        password: data.password,
      }

      const res = await authActions.register(payload)

      const resendAvailableIn = res?.data?.resendAvailableIn

      saveResendCooldown(resendAvailableIn)

      navigate(ROUTES.CHECK_EMAIL, {
        replace: true,
        state: {
          email: res?.data?.email,
          verificationTokenExpiresIn: res?.data?.verificationExpiresIn,
          resendCooldownSeconds: resendAvailableIn
        },
      })
    } catch (error) {
      const code = getApiErrorCode(error)

      if (code === 'EMAIL_ALREADY_EXISTS') {
        applyBusinessErrorToForm(error, setError, {
          fieldMap: {
            EMAIL_ALREADY_EXISTS: 'email',
          },
        })

        return
      }

      if (code === 'VALIDATION_ERROR') {
        applyApiValidationErrors(error, setError, {
          allowedFields: [
            'displayName',
            'email',
            'phone',
            'password',
          ],
        })

        return
      }

      applyBusinessErrorToForm(error, setError, {
        fallbackMessage: 'Đăng ký thất bại. Vui lòng thử lại sau.',
      })
    }
  }

  return (
    <AuthCard
      title="Tạo tài khoản"
      description={`Đăng ký tài khoản để tham gia cộng đồng ${SITE.name}.`}
    >
      {errors.root?.server && (
        <Alert className="mb-5">{errors.root.server.message}</Alert>
      )}

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <TextField
          id="displayName"
          type="text"
          label="Họ và tên"
          required
          icon={UserRound}
          autoComplete="name"
          placeholder="Nhập họ và tên"
          error={errors.displayName?.message}
          {...register('displayName')}
        />

        <TextField
          id="email"
          type="email"
          label="Email"
          required
          icon={Mail}
          autoComplete="email"
          placeholder="Nhập địa chỉ email"
          error={errors.email?.message}
          {...register('email')}
        />

        <PasswordField
          id="password"
          label="Mật khẩu"
          required
          autoComplete="new-password"
          placeholder="Nhập mật khẩu"
          error={errors.password?.message}
          {...register('password', {
            deps: ['confirmPassword'],
          })}
        />

        <PasswordField
          id="confirmPassword"
          label="Nhập lại mật khẩu"
          required
          showLabel="Hiện mật khẩu xác nhận"
          hideLabel="Ẩn mật khẩu xác nhận"
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <TextField
          id="phone"
          type="tel"
          label="Số điện thoại"
          hint="(Không bắt buộc)"
          icon={Phone}
          autoComplete="tel"
          placeholder="Nhập số điện thoại"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <div className="pt-2">
          <Button type="submit" size="cta" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Đang xử lý...' : 'Đăng ký'}
          </Button>
        </div>
      </form>

      <AuthDivider>Hoặc đăng ký với</AuthDivider>

      <GoogleButton />

      <AuthSwitch text="Đã có tài khoản?" linkText="Đăng nhập" to={ROUTES.LOGIN} />
    </AuthCard>
  )
}

export default RegisterPage