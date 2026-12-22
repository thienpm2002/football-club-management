import {
  CalendarDays,
  UserRound,
  Wallet,
} from 'lucide-react'

import Modal from '@/shared/components/common/Modal'
import ExpenseEvidenceGallery from './ExpenseEvidenceGallery'

import {
  formatCurrency,
  formatDate,
} from '@/features/finance/lib/finance'

function ExpenseDetailDialog({
  expense,
  open,
  onOpenChange,
  isLoading,
  error,
  onRetry,
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Chi tiết khoản chi"
      description="Thông tin khoản chi và chứng từ của câu lạc bộ."
      className="max-w-xl"
    >
      {isLoading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-2/3 rounded bg-surface-container" />
          <div className="h-20 rounded bg-surface-container-low" />
          <div className="h-24 rounded bg-surface-container-low" />
        </div>
      ) : error ? (
        <div className="space-y-3">
          <p className="text-sm text-error">
            Không tải được chi tiết khoản chi.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="text-sm font-semibold text-primary"
          >
            Thử tải lại
          </button>
        </div>
      ) : expense ? (
        <div className="space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
              Tên khoản chi
            </p>
            <h3 className="mt-1 wrap-break-word text-lg font-bold text-on-surface">
              {expense.name}
            </h3>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-surface-container-low p-4">
              <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                <Wallet size={16} />
                Số tiền
              </div>
              <p className="mt-2 text-lg font-bold text-red-600">
                -{formatCurrency(expense.amount)}
              </p>
            </div>

            <div className="rounded-lg bg-surface-container-low p-4">
              <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                <CalendarDays size={16} />
                Ngày chi
              </div>
              <p className="mt-2 font-semibold text-on-surface">
                {formatDate(expense.expenseDate)}
              </p>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-on-surface">
              Mô tả
            </p>
            <p className="mt-2 whitespace-pre-line wrap-break-word text-sm leading-relaxed text-on-surface-variant">
              {expense.description || 'Không có mô tả.'}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-surface-dim/70 p-3">
              <p className="text-xs text-on-surface-variant">
                Người thực hiện chi
              </p>
              <div className="mt-2 flex items-center gap-2">
                <UserRound size={16} className="text-primary" />
                <span className="text-sm font-semibold text-on-surface">
                  {expense.paidBy?.displayName || '—'}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-surface-dim/70 p-3">
              <p className="text-xs text-on-surface-variant">
                Người tạo khoản chi
              </p>
              <div className="mt-2 flex items-center gap-2">
                <UserRound size={16} className="text-primary" />
                <span className="text-sm font-semibold text-on-surface">
                  {expense.createdBy?.displayName || '—'}
                </span>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-on-surface">
                Chứng từ
              </h4>
              <span className="text-xs text-on-surface-variant">
                {expense.evidences?.length ?? 0} tệp
              </span>
            </div>

            <ExpenseEvidenceGallery
              evidences={expense.evidences}
            />
          </div>
        </div>
      ) : null}
    </Modal>
  )
}

export default ExpenseDetailDialog
