import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// <Link> nhưng trông như nút chính (full width).
function AuthLinkButton({ className, ...props }) {
  return <Link className={cn(buttonVariants({ size: 'cta' }), 'w-full', className)} {...props} />
}

export default AuthLinkButton