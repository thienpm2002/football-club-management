import Modal from '@/shared/components/common/Modal'
import { Button } from '@/shared/components/ui/button'

// Hộp thoại xác nhận (thay cho window.confirm). onConfirm có thể trả Promise; isLoading khóa nút khi đang xử lý.
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  destructive = false,
  isLoading = false,
  onConfirm,
}) {
  return (
    <Modal open={open} onOpenChange={(next) => !isLoading && onOpenChange(next)} title={title} className="max-w-md">
      {description && <p className="text-body-md leading-relaxed text-on-surface-variant">{description}</p>}

      <div className="flex items-center justify-end gap-3">
        <Button type="button" variant="soft" size="cta" disabled={isLoading} onClick={() => onOpenChange(false)}>
          {cancelLabel}
        </Button>
        <Button
          type="button"
          size="cta"
          variant={destructive ? 'destructive' : 'default'}
          disabled={isLoading}
          onClick={onConfirm}
        >
          {isLoading ? 'Đang xử lý...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}

export default ConfirmDialog