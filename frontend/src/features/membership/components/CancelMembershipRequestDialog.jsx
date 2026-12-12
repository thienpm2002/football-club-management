import ConfirmDialog from '@/shared/components/common/ConfirmDialog'

function CancelMembershipRequestDialog({
  open,
  onOpenChange,
  onConfirm,
  isLoading,
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Hủy yêu cầu tham gia?"
      description="Bạn có chắc chắn muốn hủy yêu cầu này không? Yêu cầu sẽ bị xóa khỏi lịch sử và bạn có thể gửi yêu cầu mới sau đó."
      confirmLabel="Xác nhận hủy"
      cancelLabel="Quay lại"
      destructive
      isLoading={isLoading}
      onConfirm={onConfirm}
    />
  )
}

export default CancelMembershipRequestDialog