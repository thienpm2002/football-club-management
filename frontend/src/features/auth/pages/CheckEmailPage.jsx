import { useState } from 'react'
import { useLocation, Navigate } from 'react-router-dom'
import {
  AtSign,
  Forward,
  MailCheck,
  RefreshCw,
} from 'lucide-react'

import useCooldown from '@/features/auth/hooks/useCooldown'
import { ROUTES } from '@/routes/paths'

import { Button } from '@/shared/components/ui/button'
import Alert from '@/shared/components/common/Alert'
import AuthBackLink from '@/features/auth/components/AuthBackLink'
import AuthCard from '@/features/auth/components/AuthCard'
import AuthStatus from '@/features/auth/components/AuthStatus'

import useAuthActions from '@/features/auth/hooks/useAuthActions'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function CheckEmailPage() {
  const authActions = useAuthActions()

  const location = useLocation()
  const email = location.state?.email || ''
  const verificationTokenExpiresIn = location.state?.verificationTokenExpiresIn ?? 1800
  const verificationExpiresInMinutes = Math.ceil(verificationTokenExpiresIn / 60)
  const resendCooldownSeconds = location.state?.resendCooldownSeconds ?? 60

  const [feedback, setFeedback] = useState(null)
  const [isResending, setIsResending] = useState(false)
  const [feedbackMessage, setFeedbackMessage] = useState('')

  const {
    remainingSeconds: cooldownSeconds,
    isCoolingDown,
    startCooldown,
  } = useCooldown('check-email-cooldown', resendCooldownSeconds)

  async function handleResendEmail() {
    if (!email || cooldownSeconds > 0 || isResending) return

    setIsResending(true)
    setFeedback(null)
    setFeedbackMessage('')
    
    try {
      await authActions.resendVerificationEmail(email)

      setFeedback({ type: 'success' })
      startCooldown()
    } catch (error) {
      setFeedback({ type: 'error' })
      setFeedbackMessage(
        getErrorMessage(
          error,
          'Vui lòng thử lại sau.',
        ),
      )
    } finally {
      setIsResending(false)
    }
  }

  function closeFeedback() {
    setFeedback(null)
  }

  if (!email) {
    return <Navigate to={ROUTES.REGISTER} replace />
  }

  return (
    <AuthCard>
      {/* Success feedback */}
      {feedback?.type === 'success' && (
        <Alert
          tone="success"
          title="Đã gửi lại email xác thực thành công!"
          onClose={closeFeedback}
          className="mb-6"
        >
          Vui lòng kiểm tra cả thư mục{' '}
          <span className="font-semibold text-on-surface">Spam / Rác</span>{' '}
          nếu bạn không tìm thấy email trong hộp thư đến.
        </Alert>
      )}

      {/* Error feedback */}
      {feedback?.type === 'error' && (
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
        description="Chúng tôi đã gửi liên kết kích hoạt tài khoản hội viên tới địa chỉ email đăng ký:"
        footer={<AuthBackLink>Quay lại trang Đăng nhập</AuthBackLink>}
      >
        {/* Registered email */}
        <div className="flex justify-center">
          <div className="flex max-w-full items-center gap-2 rounded-lg bg-surface-container-low px-4 py-2.5 shadow-sm">
            <AtSign size={20} className="shrink-0 text-primary" />
            <span className="truncate text-[15px] font-bold text-primary">{email}</span>
          </div>
        </div>

        {/* Instruction */}
        <Alert tone="info" showIcon className="bg-surface-container">
          <p className="text-on-surface">
            Vui lòng mở hộp thư và nhấn vào liên kết xác nhận để kích hoạt tài khoản của bạn.
          </p>

          {verificationExpiresInMinutes > 0 && (
            <p className="mt-1 font-medium text-primary">
              Liên kết xác thực sẽ hết hạn sau {verificationExpiresInMinutes} phút.
            </p>
          )}
        </Alert>

        {/* Resend action */}
        {isCoolingDown ? (
          <Button variant="soft" size="cta" className="w-full" disabled>
            <RefreshCw className="animate-spin" />
            Gửi lại sau {cooldownSeconds} giây
          </Button>
        ) : (
          <Button
            type="button"
            size="cta"
            className="w-full"
            onClick={handleResendEmail}
            disabled={!email || isResending}
          >
            {isResending ? (
              <>
                <RefreshCw className="animate-spin" />
                Đang gửi...
              </>
            ) : (
              <>
                <Forward />
                Gửi lại email xác thực
              </>
            )}
          </Button>
        )}
      </AuthStatus>
    </AuthCard>
  )
}

export default CheckEmailPage