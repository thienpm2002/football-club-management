import { useEffect, useState } from 'react'
import { AlertCircle, CircleCheck, X } from 'lucide-react'

import useToastStore from '@/shared/stores/toast.store'
import { cn } from '@/shared/lib/utils'

const TONES = {
  success: { icon: CircleCheck, badge: 'bg-primary-fixed text-primary' },
  error: { icon: AlertCircle, badge: 'bg-error-container text-error' },
}

function ToastItem({ toast, onDismiss }) {
  const [paused, setPaused] = useState(false)
  const tone = TONES[toast.tone] ?? TONES.success
  const ToneIcon = tone.icon

  // Tự đóng sau `duration`; rê chuột vào thì tạm dừng đếm.
  useEffect(() => {
    if (paused) return
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration)
    return () => clearTimeout(timer)
  }, [paused, toast.id, toast.duration, onDismiss])

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="pointer-events-auto flex w-full items-start gap-3 rounded-lg border border-outline-variant bg-card px-4 py-3.5 shadow-xl animate-in fade-in slide-in-from-right-8 duration-300"
    >
      <div className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', tone.badge)}>
        <ToneIcon size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-label-md font-bold text-on-surface">{toast.title}</p>
        {toast.message && <p className="mt-0.5 text-body-sm text-on-surface-variant">{toast.message}</p>}
      </div>

      <button
        type="button"
        aria-label="Đóng thông báo"
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 cursor-pointer rounded p-1 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
      >
        <X size={16} />
      </button>
    </div>
  )
}

// Gắn 1 lần trong layout (PublicLayout). z-70 để nằm trên cả popup (z-60).
function Toaster() {
  const toasts = useToastStore((state) => state.toasts)
  const dismiss = useToastStore((state) => state.dismiss)

  return (
    <div
      role="region"
      aria-label="Thông báo hệ thống"
      className="pointer-events-none fixed top-24 right-4 z-70 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3 sm:right-6"
    >
      {toasts.map((item) => (
        <ToastItem key={item.id} toast={item} onDismiss={dismiss} />
      ))}
    </div>
  )
}

export default Toaster