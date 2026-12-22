import { Link } from 'react-router-dom'
import { buttonVariants } from '@/shared/components/ui/button-variants'
import { cn } from '@/shared/lib/utils'

// <Link> nhưng trông như nút chính (full width).
function AuthLinkButton({ className, ...props }) {
  return <Link className={cn(buttonVariants({ size: 'cta' }), 'w-full', className)} {...props} />
}

export default AuthLinkButton