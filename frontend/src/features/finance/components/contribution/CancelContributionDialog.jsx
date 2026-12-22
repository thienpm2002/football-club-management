import ConfirmDialog from '@/shared/components/common/ConfirmDialog'

function CancelContributionDialog({
  open,
  contribution,
  onOpenChange,
  onConfirm,
  isLoading,
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Hủy khoản đóng góp?"
      description={
        <>
          Bạn có chắc chắn muốn hủy khoản đóng góp cho đợt{' '}
          <strong>{contribution?.campaignName}</strong>?
          <p className="mt-2">
            Sau khi hủy, khoản đóng góp sẽ chuyển sang trạng thái
            đã hủy. Bạn có thể mở lại nếu đợt đóng góp vẫn ACTIVE.
          </p>
        </>
      }
      confirmLabel="Xác nhận hủy"
      destructive
      isLoading={isLoading}
      onConfirm={onConfirm}
    />
  )
}

export default CancelContributionDialog