import { cn } from '@/shared/lib/utils'

const TONES = {
  soft: 'bg-primary-fixed/40 text-primary',
  success: 'bg-primary-fixed text-primary',
  warning: 'bg-tertiary-container/10 text-tertiary-container',
  danger: 'bg-error-container text-error',
  info: 'bg-secondary-fixed text-on-secondary-fixed-variant',
}

// Khối căn giữa: icon tròn + tiêu đề + mô tả + nội dung (nút, form...) + footer.
function AuthStatus({ icon: StatusIcon, tone = 'soft', spin = false, title, description, footer, children }) {
  return (
    <div className="flex flex-col items-center text-center animate-in fade-in duration-300">
      <div className={cn('mb-5 flex size-16 items-center justify-center rounded-full shadow-sm', TONES[tone])}>
        <StatusIcon size={34} className={cn(spin && 'animate-spin')} />
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-[26px]">{title}</h1>

      {description && (
        <p className="mt-2 max-w-sm text-body-md leading-relaxed text-on-surface-variant">{description}</p>
      )}

      {children && <div className="mt-6 w-full space-y-3">{children}</div>}

      {footer && (
        <div className="mt-8 flex w-full justify-center border-t border-surface-dim/50 pt-5">{footer}</div>
      )}
    </div>
  )
}

export default AuthStatus