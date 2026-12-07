import { cn } from '@/shared/lib/utils'

const TONES = {
  primary: 'bg-primary-soft text-primary',
  secondary: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  warning: 'bg-tertiary-container/10 text-tertiary-container',
  neutral: 'bg-surface-container text-on-surface-variant',
}

// Thẻ thống kê dùng chung cho Dashboard Admin và Manager Club.
function ManagementStatCard({
  icon: StatIcon,
  label,
  value,
  caption,
  tone = 'primary',
  isLoading,
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-surface-dim/60 bg-card p-5 shadow-sm">
      <div
        className={cn(
          'flex size-12 shrink-0 items-center justify-center rounded-lg',
          TONES[tone],
        )}
      >
        <StatIcon size={24} />
      </div>

      <div className="min-w-0">
        <p className="text-label-md font-semibold tracking-wide text-on-surface-variant uppercase">
          {label}
        </p>

        {isLoading ? (
          <div className="mt-2 h-8 w-16 animate-pulse rounded bg-surface-container" />
        ) : (
          <p className="text-stat-display font-bold text-on-surface">
            {value ?? '—'}
          </p>
        )}

        {caption && (
          <p className="mt-0.5 text-body-sm text-on-surface-variant">
            {caption}
          </p>
        )}
      </div>
    </div>
  )
}

export default ManagementStatCard
