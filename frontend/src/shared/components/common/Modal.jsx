import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

// Hộp thoại dùng chung (base-ui lo focus trap, Esc, khóa cuộn trang, aria).
// Dùng: <Modal open={...} onOpenChange={...} title="..." description="...">nội dung</Modal>
function Modal({ open, onOpenChange, title, description, className, children }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-on-background/70 backdrop-blur-sm" />

        <Dialog.Popup
          className={cn(
            'fixed top-1/2 left-1/2 z-60 flex max-h-[92vh] w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl bg-card shadow-2xl outline-none animate-in fade-in zoom-in-95 duration-200',
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-surface-dim/50 bg-surface-container-low px-6 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-title-md font-bold text-on-surface">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-0.5 text-xs text-on-surface-variant">{description}</Dialog.Description>
              )}
            </div>

            <Dialog.Close
              aria-label="Đóng cửa sổ"
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <X size={20} />
            </Dialog.Close>
          </div>

          <div className="space-y-6 overflow-y-auto p-5 sm:p-6">{children}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default Modal