import { useRef, useState } from 'react'
import {
  FileImage,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'

import Modal from '@/shared/components/common/Modal'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import ExpenseEvidenceGallery from '@/features/finance/components/expense/ExpenseEvidenceGallery'

import { formatCurrency, formatDate } from '@/features/finance/lib/finance'
import { Button } from '@/shared/components/ui/button'
import { toast } from '@/shared/stores/toast.store'
import { getErrorMessage } from '@/shared/lib/errors/api-error'

const MAX_SIZE = 10 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function ManagerExpenseDetailModal({
  open,
  onOpenChange,
  expense,
  isLoading,
  error,
  onRetry,
  onEdit,
  onAddEvidence,
  onRemoveEvidence,
  isUploading,
  isRemoving,
}) {
  const inputRef = useRef(null)
  const [removingEvidence, setRemovingEvidence] = useState(null)

  async function handleFiles(event) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''

    if (!files.length || !expense) return

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(
          'File không hợp lệ',
          `${file.name}: chỉ hỗ trợ JPEG, PNG và WebP.`,
        )
        continue
      }

      if (file.size > MAX_SIZE) {
        toast.error(
          'File quá lớn',
          `${file.name}: dung lượng tối đa là 10 MB.`,
        )
        continue
      }

      if (evidences.length + files.length > 10) {
        toast.error(
          'Vượt quá giới hạn chứng từ',
          `Khoản chi chỉ được có tối đa 10 chứng từ. Hiện tại đã có ${evidences.length} tệp.`,
        )
        return
      }

      try {
        await onAddEvidence({
          expenseId: expense.id,
          file,
        })

        toast.success(
          'Đã thêm chứng từ',
          file.name,
        )
      } catch (err) {
        toast.error(
          'Không thể thêm chứng từ',
          getErrorMessage(err),
        )
        break
      }
    }
  }

  async function handleRemoveEvidence() {
    if (!removingEvidence || !expense) return

    try {
      await onRemoveEvidence({
        expenseId: expense.id,
        evidenceId: removingEvidence.id,
      })

      toast.success(
        'Đã gỡ chứng từ',
        'Chứng từ đã được gỡ khỏi khoản chi.',
      )

      setRemovingEvidence(null)
    } catch (err) {
      toast.error(
        'Không thể gỡ chứng từ',
        getErrorMessage(err),
      )
    }
  }

  const evidences = expense?.evidences ?? []

  return (
    <>
      <Modal
        open={open}
        onOpenChange={onOpenChange}
        title="Chi tiết khoản chi"
        description="Thông tin khoản chi và quản lý chứng từ."
        className="max-w-2xl"
      >
        {isLoading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-6 w-2/3 rounded bg-surface-container" />
            <div className="h-20 rounded bg-surface-container-low" />
          </div>
        ) : error ? (
          <div className="space-y-3">
            <p className="text-sm text-error">
              {getErrorMessage(error, 'Không tải được khoản chi.')}
            </p>
            <Button variant="soft" onClick={onRetry}>
              Thử tải lại
            </Button>
          </div>
        ) : expense ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase text-on-surface-variant">
                  Tên khoản chi
                </p>
                <h3 className="mt-1 wrap-break-word text-lg font-bold text-on-surface">
                  {expense.name}
                </h3>
              </div>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onEdit(expense)}
              >
                <Pencil size={16} />
                Chỉnh sửa
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-surface-container-low p-4">
                <p className="text-sm text-on-surface-variant">
                  Số tiền
                </p>
                <p className="mt-2 text-lg font-bold text-red-600">
                  -{formatCurrency(expense.amount)}
                </p>
              </div>

              <div className="rounded-lg bg-surface-container-low p-4">
                <p className="text-sm text-on-surface-variant">
                  Ngày chi
                </p>
                <p className="mt-2 font-semibold text-on-surface">
                  {formatDate(expense.expenseDate)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-on-surface">
                Mô tả
              </p>
              <p className="mt-2 whitespace-pre-line wrap-break-word text-sm text-on-surface-variant">
                {expense.description || 'Không có mô tả.'}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-surface-dim p-3">
                <p className="text-xs text-on-surface-variant">
                  Người tạo
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {expense.createdBy?.displayName || '—'}
                </p>
              </div>

              <div className="rounded-lg border border-surface-dim p-3">
                <p className="text-xs text-on-surface-variant">
                  Người thực hiện chi
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {expense.paidBy?.displayName || '—'}
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-surface-dim/60 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-on-surface">
                    Chứng từ khoản chi
                  </h4>
                  <p className="mt-1 text-xs text-on-surface-variant">
                    {evidences.length}/10 chứng từ.
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  disabled={
                    isUploading ||
                    isRemoving ||
                    evidences.length >= 10
                  }
                  onClick={() => inputRef.current?.click()}
                >
                  <Plus size={16} />
                  Thêm chứng từ
                </Button>

                <input
                  ref={inputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  disabled={isUploading}
                  onChange={handleFiles}
                />
              </div>

              {isUploading && (
                <p className="text-sm text-primary">
                  Đang tải chứng từ lên...
                </p>
              )}

              <ExpenseEvidenceGallery evidences={evidences} />

              {evidences.length > 0 && (
                <div className="space-y-2">
                  {evidences.map((item) => (
                    <div
                      key={item.id}
                      className="flex min-w-0 items-center gap-3 rounded-lg border border-surface-dim/60 p-3"
                    >
                      <FileImage className="shrink-0 text-primary" />
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 flex-1 truncate text-sm text-primary hover:underline"
                      >
                        Chứng từ #{item.id}
                      </a>

                      <button
                        type="button"
                        aria-label={`Gỡ chứng từ ${item.id}`}
                        disabled={isRemoving}
                        onClick={() => setRemovingEvidence(item)}
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-error hover:bg-error-container/40 disabled:opacity-50"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(removingEvidence)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isRemoving) {
            setRemovingEvidence(null)
          }
        }}
        title="Gỡ chứng từ?"
        description="Chứng từ sẽ bị gỡ khỏi khoản chi và file lưu trữ tương ứng sẽ được xóa sau khi backend xác nhận giao dịch."
        confirmLabel="Gỡ chứng từ"
        isLoading={isRemoving}
        onConfirm={handleRemoveEvidence}
      />
    </>
  )
}

export default ManagerExpenseDetailModal
