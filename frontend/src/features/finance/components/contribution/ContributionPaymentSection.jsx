import { useMemo, useState } from 'react'

import { History, SearchX } from 'lucide-react'

import ContributionPaymentTable from '@/features/finance/components/contribution/ContributionPaymentTable'
import PaymentDetailModal from '@/features/finance/components/payment/PaymentDetailModal'

import DataTablePagination from '@/shared/components/common/DataTablePagination'
import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import SelectField from '@/shared/components/common/SelectField'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

import {
  CONTRIBUTION_PAYMENT_PAGE_SIZES,
} from '@/features/finance/hooks/useContributionDetail'

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'PENDING', label: 'Đang chờ thanh toán' },
  { value: 'SUCCEEDED', label: 'Thành công' },
  { value: 'FAILED', label: 'Thất bại' },
  { value: 'CANCELLED', label: 'Đã hủy' },
  { value: 'EXPIRED', label: 'Đã hết hạn' },
]

function ContributionPaymentSection({
  payments,
  total,
  page,
  size,
  isLoading,
  isFetching,
  error,
  onRetry,
  onPageChange,
  onPageSizeChange,
  onCancelPayment,
  isCancellingPayment,
  onRetryPayment
}) {
  const [status, setStatus] = useState('ALL')
  const [selectedPayment, setSelectedPayment] = useState(null)
  const [detailPayment, setDetailPayment] = useState(null)

  const filteredPayments = useMemo(() => {
    if (status === 'ALL') return payments

    return payments.filter(
      (payment) => payment.status === status,
    )
  }, [payments, status])

  const isEmpty =
    !isLoading &&
    !error &&
    filteredPayments.length === 0

  async function handleConfirmCancelPayment() {
    if (!selectedPayment) return

    try {
      await onCancelPayment(selectedPayment.id)
      setSelectedPayment(null)
    } catch {
      // Lỗi được xử lý bởi callback của Page.
    }
  }

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-surface-dim/70 bg-card shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-surface-dim/60 p-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="flex items-center gap-2 font-bold text-on-surface">
              <History size={19} className="text-primary" />
              Lịch sử thanh toán
            </h2>

            <p className="mt-1 text-sm text-on-surface-variant">
              Theo dõi các giao dịch thanh toán của khoản đóng góp.
            </p>
          </div>

          <div className="w-full sm:w-56">
            <SelectField
              id="payment-status-filter"
              label="Lọc theo trạng thái"
              hideLabel
              options={STATUS_OPTIONS}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              disabled={isLoading}
            />
          </div>
        </div>

        {error ? (
          <div className="p-6">
            <DataLoadError
              onRetry={onRetry}
              message={getErrorMessage(
                error,
                'Không thể tải lịch sử thanh toán.',
              )}
            />
          </div>
        ) : isEmpty ? (
          <div className="p-6">
            <EmptyState
              icon={SearchX}
              title={
                status === 'ALL'
                  ? 'Chưa có giao dịch thanh toán'
                  : 'Không tìm thấy giao dịch'
              }
              description={
                status === 'ALL'
                  ? 'Khoản đóng góp này chưa phát sinh giao dịch thanh toán nào.'
                  : 'Không có giao dịch thuộc trạng thái đã chọn trong trang hiện tại.'
              }
              action={
                status !== 'ALL' ? (
                  <button
                    type="button"
                    className="text-sm font-semibold text-primary"
                    onClick={() => setStatus('ALL')}
                  >
                    Xóa bộ lọc
                  </button>
                ) : null
              }
            />
          </div>
        ) : (
          <>
            <ContributionPaymentTable
              items={filteredPayments}
              isLoading={isLoading}
              isFetching={isFetching}
              onViewDetail={setDetailPayment}
              onCancelPayment={setSelectedPayment}
              onRetryPayment={onRetryPayment}
            />

            <DataTablePagination
              page={page}
              pageSize={size}
              total={total}
              pageSizes={CONTRIBUTION_PAYMENT_PAGE_SIZES}
              noun="giao dịch"
              onPageChange={onPageChange}
              onPageSizeChange={onPageSizeChange}
            />
          </>
        )}
      </section>

      {/* Chi tiết giao dịch */}
      <PaymentDetailModal
        payment={detailPayment}
        onClose={() => setDetailPayment(null)}
      />

      {/* Xác nhận hủy giao dịch tiền mặt */}
      <ConfirmDialog
        open={!!selectedPayment}
        onOpenChange={(open) => {
          if (!isCancellingPayment && !open) {
            setSelectedPayment(null)
          }
        }}
        title="Hủy yêu cầu thanh toán?"
        description={
          <>
            Bạn có chắc chắn muốn hủy yêu cầu thanh toán tiền mặt
            {' '}#{selectedPayment?.id}?

            <p className="mt-2">
              Sau khi hủy, bạn có thể tạo yêu cầu thanh toán mới.
            </p>
          </>
        }
        confirmLabel="Xác nhận hủy"
        destructive
        isLoading={isCancellingPayment}
        onConfirm={handleConfirmCancelPayment}
      />
    </>
  )
}

export default ContributionPaymentSection