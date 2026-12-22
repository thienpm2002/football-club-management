import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  KeyRound,
  LoaderCircle,
  Mail,
  MailCheck,
  RefreshCw,
  Send,
} from 'lucide-react'

import { forgotPasswordSchema } from '@/features/auth/schemas/auth.schema'

import useCooldown from '@/features/auth/hooks/useCooldown'
import useAuthActions from '@/features/auth/hooks/useAuthActions'

import { Button } from '@/shared/components/ui/button'
import Alert from '@/shared/components/common/Alert'
import TextField from '@/shared/components/common/TextField'
import AuthBackLink from '@/features/auth/components/AuthBackLink'
import AuthCard from '@/features/auth/components/AuthCard'
import AuthLink from '@/features/auth/components/AuthLink'
import AuthStatus from '@/features/auth/components/AuthStatus'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function ForgotPasswordPage() {

  const authActions = useAuthActions()

  const [status, setStatus] = useState(() =>
    sessionStorage.getItem('forgot-password-email') ? 'submitted' : 'form',
  )

  const [submittedEmail, setSubmittedEmail] = useState(
    () => sessionStorage.getItem('forgot-password-email') || '',
  )

  const [feedback, setFeedback] = useState(null)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [isResending, setIsResending] = useState(false)

  const {
    remainingSeconds: cooldownSeconds,
    isCoolingDown,
    startCooldown,
  } = useCooldown('forgot-password-cooldown', 60)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  })

  function handleChangeEmail() {
    sessionStorage.removeItem('forgot-password-email')

    setSubmittedEmail('')
    setFeedback(null)
    setStatus('form')
    setFeedbackMessage('')

    reset({ email: '' })
  }

  async function onSubmit(data) {
    try {
      await authActions.forgotPassword(data.email)

      const email = data.email.trim()

      setSubmittedEmail(email)
      sessionStorage.setItem('forgot-password-email', email)

      startCooldown()
      setFeedback(null)
      setFeedbackMessage('')
      setStatus('submitted')
    } catch (error) {
      setError('root.server', {
        type: 'server',
        message: getErrorMessage(
          error,
          'Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.',
        ),
      })
    }
  }

  async function handleResend() {
    if (isCoolingDown || isResending) return

    setIsResending(true)
    setFeedback(null)
    setFeedbackMessage('')
    try {
      await authActions.forgotPassword(submittedEmail)

      startCooldown()
      setFeedback(null)
      setFeedbackMessage('')
      setStatus('submitted')
    } catch (error) {
      setFeedback('error')
      setFeedbackMessage(
        getErrorMessage(
          error,
          'Không thể gửi email lúc này. Vui lòng thử lại sau.',
        ),
      )
      setStatus('resend-failure')
    } finally {
      setIsResending(false)
    }
  }

  function closeFeedback() {
    setFeedback(null)
    setFeedbackMessage('')
  }

  return (
    <AuthCard>
      {/* FORM */}
      {status === 'form' && (
        <AuthStatus
          icon={KeyRound}
          title="Quên mật khẩu?"
          description="Nhập địa chỉ email tài khoản của bạn để nhận liên kết đặt lại mật khẩu."
          footer={<AuthBackLink />}
        >
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4 text-left"
          >
            <TextField
              id="email"
              type="email"
              label="Email tài khoản"
              required
              icon={Mail}
              autoComplete="email"
              placeholder="Nhập địa chỉ email của bạn"
              error={errors.email?.message}
              {...register('email')}
            />

            {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}

            <Button type="submit" size="cta" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Đang gửi yêu cầu...
                </>
              ) : (
                <>
                  Gửi liên kết đặt lại mật khẩu
                  <Send />
                </>
              )}
            </Button>
          </form>
        </AuthStatus>
      )}

      {/* REQUEST SUBMITTED / RESEND FAILURE */}
      {(status === 'submitted' || status === 'resend-failure') && (
        <>
          {feedback === 'error' && (
            <Alert
              tone="error"
              title="Không thể gửi email lúc này"
              onClose={closeFeedback}
              className="mb-6"
            >
              {feedbackMessage || 'Vui lòng thử lại sau.'}
            </Alert>
          )}

          <AuthStatus
            icon={MailCheck}
            title="Kiểm tra hộp thư của bạn"
            footer={<AuthBackLink />}
          >
            <div className="flex justify-center">
              <div className="inline-flex max-w-full items-center gap-2 rounded-full bg-surface-container px-3 py-1.5">
                <Mail size={16} className="shrink-0 text-on-surface-variant" />
                <span className="truncate text-body-sm font-semibold text-on-surface">
                  {submittedEmail}
                </span>
              </div>
            </div>

            <Alert
              tone="info"
              className="text-center text-body-md font-normal leading-relaxed text-on-surface-variant"
            >
              Nếu email khớp với tài khoản trong hệ thống, hướng dẫn đặt lại mật khẩu sẽ được gửi
              đến hộp thư trong giây lát.
            </Alert>

            {isCoolingDown ? (
              <Button variant="soft" size="cta" className="w-full" disabled>
                <RefreshCw className="animate-spin" />
                Gửi lại sau {cooldownSeconds} giây
              </Button>
            ) : (
              <Button
                variant="soft"
                size="cta"
                className="w-full"
                onClick={handleResend}
                disabled={isResending}
              >
                {isResending ? (
                  <>
                    <LoaderCircle className="animate-spin" />
                    Đang gửi...
                  </>
                ) : (
                  <>
                    <RefreshCw />
                    {status === 'resend-failure' ? 'Thử lại ngay' : 'Gửi lại email'}
                  </>
                )}
              </Button>
            )}

            <p className="text-xs leading-relaxed text-on-surface-variant/80">
              Chưa nhận được thư? Hãy kiểm tra cả thư mục Spam / Rác.
            </p>

            {!isCoolingDown && (
              <AuthLink onClick={handleChangeEmail} className="w-full text-body-sm">
                Dùng email khác
              </AuthLink>
            )}
          </AuthStatus>
        </>
      )}
    </AuthCard>
  )
}

export default ForgotPasswordPage