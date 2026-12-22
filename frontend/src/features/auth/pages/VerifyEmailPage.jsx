import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CircleCheck,
  Link2Off,
  LoaderCircle,
  MailCheck,
  ShieldCheck,
} from 'lucide-react'

import useAuthActions from '@/features/auth/hooks/useAuthActions'
import useAuthStore from '@/features/auth/stores/auth.store'

import { ROUTES } from '@/routes/paths'

import { Button } from '@/shared/components/ui/button'
import Alert from '@/shared/components/common/Alert'
import AuthCard from '@/features/auth/components/AuthCard'
import AuthLink from '@/features/auth/components/AuthLink'
import AuthLinkButton from '@/features/auth/components/AuthLinkButton'
import AuthStatus from '@/features/auth/components/AuthStatus'

const VERIFY_STATUS = {
  CONFIRM: 'confirm',
  LOADING: 'loading',
  SUCCESS: 'success',
  EXPIRED: 'expired',
  INVALID: 'invalid',
  ALREADY_VERIFIED: 'already_verified',
  ACCOUNT_DISABLED: 'account_disabled',
  ERROR: 'error',
}

// Khung ghi chú nhỏ dưới mô tả (căn trái).
function Note({ children }) {
  return (
    <Alert tone="info" className="p-4 text-left text-body-sm font-normal leading-relaxed text-on-surface-variant">
      {children}
    </Alert>
  )
}

function VerifyEmailPage() {
  const authActions = useAuthActions()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const token = searchParams.get('token')

  const [status, setStatus] = useState(VERIFY_STATUS.CONFIRM)

  async function handleVerifyEmail() {
    if (status !== VERIFY_STATUS.CONFIRM) return

    setStatus(VERIFY_STATUS.LOADING)

    try {
      const res = await authActions.verifyEmail(token)

      useAuthStore.getState().setAuth(
        res.data.user,
        res.data.accessToken,
      )

      setStatus(VERIFY_STATUS.SUCCESS)
    } catch (error) {
      const apiError = error.apiError

      switch (apiError?.code) {
        case 'EMAIL_ALREADY_VERIFIED':
          setStatus(VERIFY_STATUS.ALREADY_VERIFIED)
          break

        case 'EMAIL_VERIFICATION_TOKEN_EXPIRED':
          setStatus(VERIFY_STATUS.EXPIRED)
          break

        case 'INVALID_EMAIL_VERIFICATION_TOKEN':
          setStatus(VERIFY_STATUS.INVALID)
          break

        case 'ACCOUNT_DISABLED':
          setStatus(VERIFY_STATUS.ACCOUNT_DISABLED)
          break

        default:
          setStatus(VERIFY_STATUS.ERROR)
      }
    }
  }

  // Tự động chuyển về trang chủ sau khi xác thực thành công.
  useEffect(() => {
    if (status !== VERIFY_STATUS.SUCCESS) return

    const timeoutId = setTimeout(() => {
      navigate(ROUTES.HOME, { replace: true })
    }, 2500)

    return () => clearTimeout(timeoutId)
  }, [status, navigate])

  // Không có token thì không cần hiển thị trang xác thực.
  if (!token) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  return (
    <AuthCard>
      {/* Initial confirmation */}
      {status === VERIFY_STATUS.CONFIRM && (
        <AuthStatus
          icon={MailCheck}
          title="Xác thực email của bạn"
          description="Nhấn nút bên dưới để hoàn tất xác thực địa chỉ email và kích hoạt tài khoản CLB."
        >
          <Alert tone="info" className="flex items-center justify-center gap-2 p-4 text-body-sm font-normal leading-relaxed text-on-surface-variant">
            <ShieldCheck size={17} className="shrink-0 text-primary" />
            Liên kết xác thực được gửi riêng cho tài khoản của bạn.
          </Alert>

          <Button type="button" size="cta" className="w-full" onClick={handleVerifyEmail}>
            <ShieldCheck />
            Xác thực email
          </Button>
        </AuthStatus>
      )}

      {/* Loading */}
      {status === VERIFY_STATUS.LOADING && (
        <AuthStatus
          icon={LoaderCircle}
          spin
          title="Đang xác thực email..."
          description="Vui lòng giữ kết nối trong giây lát, hệ thống đang xử lý và kích hoạt tài khoản của bạn."
        >
          <Button type="button" size="cta" className="w-full" disabled>
            <LoaderCircle className="animate-spin" />
            Đang xác thực email...
          </Button>
        </AuthStatus>
      )}

      {/* Success */}
      {status === VERIFY_STATUS.SUCCESS && (
        <AuthStatus
          icon={CheckCircle2}
          tone="success"
          title="Xác thực email thành công!"
          description="Tài khoản của bạn đã được kích hoạt. Bạn đã được đăng nhập và có thể bắt đầu sử dụng hệ thống."
        >
          <div className="flex items-center justify-center gap-2 text-body-sm font-semibold text-primary">
            <span className="size-2.5 animate-pulse rounded-full bg-primary-container" />
            Đang chuyển đến trang chủ...
          </div>

          <AuthLinkButton to={ROUTES.HOME} replace>
            Vào trang chủ
            <ArrowRight />
          </AuthLinkButton>
        </AuthStatus>
      )}

      {/* Expired token */}
      {status === VERIFY_STATUS.EXPIRED && (
        <AuthStatus
          icon={Link2Off}
          tone="warning"
          title="Liên kết xác thực đã hết hạn"
          description="Liên kết kích hoạt này không còn hiệu lực. Bạn cần yêu cầu gửi một liên kết xác thực mới để kích hoạt tài khoản."
        >
          <Note>
            Vui lòng quay lại trang đăng ký hoặc đăng nhập để tiếp tục.
          </Note>

          <AuthLinkButton to={ROUTES.LOGIN}>Quay lại trang đăng nhập</AuthLinkButton>

          <AuthLink to={ROUTES.REGISTER} className="inline-block pt-1 text-body-md">
            Quay lại trang đăng ký
          </AuthLink>
        </AuthStatus>
      )}

      {/* Invalid token */}
      {status === VERIFY_STATUS.INVALID && (
        <AuthStatus
          icon={Link2Off}
          tone="warning"
          title="Liên kết không hợp lệ"
          description="Không thể xác thực tài khoản bằng liên kết này. Vui lòng kiểm tra lại đường dẫn trong email hoặc yêu cầu hỗ trợ."
        >
          <AuthLinkButton to={ROUTES.LOGIN}>Quay lại trang đăng nhập</AuthLinkButton>
        </AuthStatus>
      )}

      {/* Already verified */}
      {status === VERIFY_STATUS.ALREADY_VERIFIED && (
        <AuthStatus
          icon={CircleCheck}
          tone="info"
          title="Tài khoản đã được xác thực"
          description="Email này đã hoàn tất bước kích hoạt trước đó. Bạn không cần xác thực lại và có thể tiến hành đăng nhập."
        >
          <AuthLinkButton to={ROUTES.LOGIN}>
            Đến trang đăng nhập
            <ArrowRight />
          </AuthLinkButton>
        </AuthStatus>
      )}

      {/* Account disabled */}
      {status === VERIFY_STATUS.ACCOUNT_DISABLED && (
        <AuthStatus
          icon={AlertCircle}
          tone="danger"
          title="Tài khoản đã bị vô hiệu hóa"
          description="Tài khoản của bạn hiện không thể được kích hoạt do đã bị vô hiệu hóa. Vui lòng liên hệ quản lý câu lạc bộ để được hỗ trợ."
        >
          <Note>
            Việc xác thực email không thể hoàn tất khi tài khoản đang ở trạng thái bị vô hiệu hóa.
          </Note>

          <AuthLinkButton to={ROUTES.LOGIN}>
            Quay lại trang đăng nhập
            <ArrowRight />
          </AuthLinkButton>
        </AuthStatus>
      )}

      {/* General error */}
      {status === VERIFY_STATUS.ERROR && (
        <AuthStatus
          icon={AlertCircle}
          tone="danger"
          title="Không thể xác thực email"
          description="Đã xảy ra lỗi trong quá trình xác thực tài khoản. Vui lòng kiểm tra kết nối mạng và thử lại sau."
        >
          <Note>
            Nếu sự cố vẫn tiếp diễn, vui lòng quay lại trang đăng nhập hoặc liên hệ quản lý câu
            lạc bộ để được hỗ trợ.
          </Note>

          <AuthLinkButton to={ROUTES.LOGIN}>
            Quay lại trang đăng nhập
            <ArrowRight />
          </AuthLinkButton>

          <AuthLink onClick={() => setStatus(VERIFY_STATUS.CONFIRM)} className="pt-1 text-body-md">
            Thử xác thực lại
          </AuthLink>
        </AuthStatus>
      )}
    </AuthCard>
  )
}

export default VerifyEmailPage