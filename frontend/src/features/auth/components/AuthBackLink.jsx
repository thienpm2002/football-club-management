import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ROUTES } from '@/routes/paths'

function AuthBackLink({ to = ROUTES.LOGIN, children = 'Quay lại Đăng nhập' }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-2 py-1 text-body-md font-semibold text-secondary transition-colors hover:text-on-secondary-fixed-variant"
    >
      <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-1" />
      {children}
    </Link>
  )
}

export default AuthBackLink