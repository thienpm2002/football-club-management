import AuthLink from '@/features/auth/components/AuthLink'

// Dòng cuối thẻ: "Chưa có tài khoản? Đăng ký ngay"
function AuthSwitch({ text, linkText, to }) {
  return (
    <div className="mt-7 border-t border-surface-dim/50 pt-5 text-center">
      <p className="text-body-sm text-on-surface-variant">
        {text}
        <AuthLink to={to} tone="primary" className="ml-1">
          {linkText}
        </AuthLink>
      </p>
    </div>
  )
}

export default AuthSwitch