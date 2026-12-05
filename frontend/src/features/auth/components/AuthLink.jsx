import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'

const TONES = {
  secondary: 'text-secondary hover:text-on-secondary-fixed-variant',
  primary: 'text-primary hover:text-primary-container hover:underline',
}

// Có prop `to` -> thẻ <Link>, không có -> thẻ <button type="button">.
function AuthLink({ tone = 'secondary', to, className, ...props }) {
  const classes = cn(
    'cursor-pointer font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
    TONES[tone],
    className,
  )

  if (to) return <Link to={to} className={classes} {...props} />
  return <button type="button" className={classes} {...props} />
}

export default AuthLink