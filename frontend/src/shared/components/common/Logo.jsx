import { Link } from 'react-router-dom'
import Icon from '@/shared/components/common/Icon'
import { SITE } from '@/shared/lib/constants'
import { ROUTES } from '@/routes/paths'
import { cn } from '@/shared/lib/utils'

function Logo({ linked = true, stacked = false, subtitle = SITE.tagline, className }) {
  const content = (
    <div className={cn('flex min-w-0 items-center gap-3', stacked && 'flex-col gap-2 text-center', className)}>
      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm ring-2 ring-primary/10">
        <Icon name="sports_soccer" className="text-2xl" />
      </div>
      <div className="min-w-0">
        <span className="block truncate text-lg font-bold leading-tight tracking-tight text-on-surface">
          {SITE.name}
        </span>
        <span className="block truncate text-xs leading-tight text-on-surface-variant">{subtitle}</span>
      </div>
    </div>
  )
  return linked ? <Link to={ROUTES.HOME} className="min-w-0">{content}</Link> : content
}

export default Logo