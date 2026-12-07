import { AlertCircle, Check, Info, TriangleAlert, X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

const TONES = {
  error: {
    bg: 'bg-error-container/60',
    text: 'text-error',
    title: 'text-on-error-container',
    badge: 'bg-error-container text-error',
    Icon: AlertCircle,
  },
  success: {
    bg: 'bg-primary-soft',
    text: 'text-primary',
    title: 'text-primary',
    badge: 'bg-primary-fixed text-primary',
    Icon: Check,
  },
  info: {
    bg: 'bg-surface-container-low',
    text: 'text-on-surface',
    title: 'text-on-surface',
    badge: 'bg-surface-container text-primary',
    Icon: Info,
  },
    warning: {
    bg: 'bg-tertiary-container/10',
    text: 'text-tertiary-container',
    title: 'text-tertiary-container',
    badge: 'bg-tertiary-container/15 text-tertiary-container',
    Icon: TriangleAlert,
  },
}

// Dạng gọn:   <Alert>Nội dung lỗi</Alert>
// Dạng đầy đủ: <Alert tone="success" title="Tiêu đề" onClose={...}>Nội dung</Alert>  (hoặc showIcon)
function Alert({ tone = 'error', title, showIcon = false, onClose, className, children }) {
  const t = TONES[tone]
  const rich = Boolean(title || showIcon || onClose)

  if (!rich) {
    return (
      <div
        role={tone === 'error' ? 'alert' : 'status'}
        className={cn('rounded-lg p-3 text-body-sm font-medium', t.bg, t.text, className)}
      >
        {children}
      </div>
    )
  }

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-2 rounded-lg p-4 text-left', t.bg, className)}
    >
      <div className={cn('mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full', t.badge)}>
        <t.Icon size={16} />
      </div>

      <div className="min-w-0 flex-1 text-body-sm leading-relaxed text-on-surface-variant">
        {title && <p className={cn('text-body-md font-bold', t.title)}>{title}</p>}
        {children}
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông báo"
          className="shrink-0 cursor-pointer p-1 text-on-surface-variant transition-colors hover:text-on-surface"
        >
          <X size={18} />
        </button>
      )}
    </div>
  )
}

export default Alert