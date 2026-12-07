import { useEffect } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

// Ngăn trượt từ cạnh màn hình (base-ui lo focus trap, Esc, khóa cuộn, aria).
// side: 'right' | 'left' | bare: không vẽ phần đầu (dùng cho menu điều hướng, vẫn giữ title cho trình đọc màn hình).
function Drawer({ open, onOpenChange, title, description, side = 'right', bare = false, footer, className, children }) {

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-on-background/60 backdrop-blur-sm" />

        <Dialog.Popup
            className={cn(
              'fixed inset-y-0 z-60 flex h-dvh max-h-dvh w-full max-w-md flex-col overflow-hidden overscroll-contain bg-card shadow-2xl outline-none animate-in duration-200',
              side === 'right' ? 'right-0 slide-in-from-right' : 'left-0 slide-in-from-left',
              className,
            )}
          >
          {bare ? (
            <Dialog.Title className="sr-only">{title}</Dialog.Title>
          ) : (
            <div className="flex items-start justify-between gap-4 border-b border-surface-dim/50 bg-surface-container-low px-6 py-4">
              <div className="min-w-0">
                <Dialog.Title className="text-title-md font-bold text-on-surface">{title}</Dialog.Title>
                {description && (
                  <Dialog.Description className="mt-0.5 text-xs text-on-surface-variant">{description}</Dialog.Description>
                )}
              </div>

              <Dialog.Close
                aria-label="Đóng"
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
              >
                <X size={20} />
              </Dialog.Close>
            </div>
          )}

          <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', !bare && 'p-6')}>
            {children}
          </div>

          {footer && <div className="border-t border-surface-dim/50 bg-surface-container-low px-6 py-4">{footer}</div>}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default Drawer