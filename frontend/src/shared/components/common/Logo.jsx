import { Link } from 'react-router-dom'

import { SITE } from '@/shared/lib/constants'
import { ROUTES } from '@/routes/paths'
import { cn } from '@/shared/lib/utils'

function SoccerBall({ className }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <circle cx="24" cy="24" r="21" fill="white" />

      <g
        stroke="#004c22"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M24 14.5L31.5 20L28.5 29H19.5L16.5 20L24 14.5Z" fill="#004c22" />
        <path d="M24 14.5L24 5" />
        <path d="M16.5 20L8 17" />
        <path d="M19.5 29L14 37" />
        <path d="M28.5 29L34 37" />
        <path d="M31.5 20L40 17" />
        <path d="M8 17L5 25L10 34L14 37" />
        <path d="M40 17L43 25L38 34L34 37" />
        <path d="M10 34L19.5 29" />
        <path d="M38 34L28.5 29" />
      </g>
    </svg>
  )
}

function Logo({
  linked = true,
  stacked = false,
  subtitle = SITE.tagline,
  name = SITE.name,
  tone = 'default',
  size = 'md',
  className,
}) {
  const isInverse = tone === 'inverse'

  const content = (
    <div
      className={cn(
        'flex min-w-0 items-center gap-3',
        stacked && 'flex-col gap-2 text-center',
        className,
      )}
    >
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full shadow-sm',
          isInverse
            ? 'bg-white/10 ring-2 ring-white/10'
            : 'bg-primary ring-2 ring-primary/10',
          size === 'sm' ? 'size-10' : 'size-11',
        )}
      >
        <SoccerBall className={size === 'sm' ? 'size-7' : 'size-8'} />
      </div>

      <div className="min-w-0">
        <span
          className={cn(
            'block truncate font-bold leading-tight tracking-tight',
            size === 'sm' ? 'text-sm' : 'text-lg',
            isInverse ? 'text-white' : 'text-on-surface',
          )}
        >
          {name}
        </span>

        {subtitle && (
          <span
            className={cn(
              'block truncate text-xs leading-tight',
              isInverse ? 'text-primary-fixed-dim' : 'text-on-surface-variant',
            )}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  )

  return linked ? (
    <Link to={ROUTES.HOME} className="min-w-0">
      {content}
    </Link>
  ) : (
    content
  )
}

export default Logo
