import { useState } from 'react'

import {
  Plus,
  RotateCcw,
  WalletCards,
} from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

import Modal from '@/shared/components/common/Modal'
import TextAreaField from '@/shared/components/common/TextAreaField'
import DataLoadError from '@/shared/components/common/DataLoadError'

import useOpeningBalance from '@/features/finance/hooks/useOpeningBalance'

import {
  formatCurrency,
  formatDateTime,
} from '@/features/finance/lib/finance'

function OpeningBalanceSection() {
  const opening = useOpeningBalance()

  const [createOpen, setCreateOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)

  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')

  const [validation, setValidation] = useState('')

  const current = opening.openingBalance

  const active =
    current && current.status !== 'CANCELLED'

  async function handleCreate(event) {
    event.preventDefault()

    if (
      !amount ||
      !Number.isSafeInteger(Number(amount)) ||
      Number(amount) <= 0
    ) {
      setValidation(
        'Số tiền phải là số nguyên lớn hơn 0.',
      )
      return
    }

    if (note.length > 500) {
      setValidation(
        'Ghi chú không được vượt quá 500 ký tự.',
      )
      return
    }

    const success =
      await opening.createOpeningBalance({
        amount,
        note,
      })

    if (success) {
      setCreateOpen(false)
      setAmount('')
      setNote('')
      setValidation('')
    }
  }

  async function handleCancel(event) {
    event.preventDefault()

    if (!reason.trim()) {
      setValidation('Vui lòng nhập lý do hủy.')
      return
    }

    if (reason.trim().length > 500) {
      setValidation(
        'Lý do hủy không được vượt quá 500 ký tự.',
      )
      return
    }

    const success =
      await opening.cancelOpeningBalance(
        current.id,
        reason,
      )

    if (success) {
      setCancelOpen(false)
      setReason('')
      setValidation('')
    }
  }

  if (opening.error) {
    return (
      <DataLoadError
        onRetry={opening.reload}
        message="Không thể tải thông tin số dư đầu kỳ."
      />
    )
  }

  return (
    <section className="rounded-xl border border-surface-dim/60 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <WalletCards size={20} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-on-surface">
              Số dư đầu kỳ
            </h2>

            <p className="mt-1 text-sm text-on-surface-variant">
              Khoản tiền được ghi nhận làm số dư ban đầu của quỹ CLB.
            </p>
          </div>
        </div>

        {!opening.isLoading && !active && (
          <Button
            type="button"
            size="cta"
            onClick={() => setCreateOpen(true)}
          >
            <Plus />
            Tạo số dư đầu kỳ
          </Button>
        )}
      </div>

      {opening.isLoading ? (
        <div className="mt-5 h-20 animate-pulse rounded-lg bg-surface-container" />
      ) : active ? (
        <div className="mt-5 rounded-lg border border-surface-dim/60 bg-surface-container-low p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-medium text-on-surface-variant">
                Giá trị số dư đầu kỳ
              </p>

              <p className="mt-1 text-2xl font-bold text-on-surface">
                {formatCurrency(current.amount)}
              </p>

              <p className="mt-1 text-xs text-on-surface-variant">
                Tạo bởi {current.createdByName || '—'}
                {' · '}
                {formatDateTime(current.createdAt)}
              </p>
            </div>

            <Button
              type="button"
              variant="destructive"
              size="md"
              onClick={() => setCancelOpen(true)}
            >
              <RotateCcw />
              Hủy số dư đầu kỳ
            </Button>
          </div>

          {current.note && (
            <p className="mt-3 border-t border-surface-dim/60 pt-3 text-sm text-on-surface-variant">
              Ghi chú: {current.note}
            </p>
          )}
        </div>
      ) : (
        <p className="mt-5 rounded-lg bg-surface-container-low px-4 py-5 text-sm text-on-surface-variant">
          Chưa có số dư đầu kỳ đang có hiệu lực.
        </p>
      )}

      {/* Tạo số dư đầu kỳ */}
      <Modal
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open)

          if (!open) {
            setValidation('')
          }
        }}
        title="Tạo số dư đầu kỳ"
        description="Ghi nhận số dư ban đầu của quỹ CLB"
        className="max-w-lg"
      >
        <form
          onSubmit={handleCreate}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="opening-balance-amount"
              className="mb-1.5 block text-sm font-semibold text-on-surface"
            >
              Số tiền (VNĐ)
            </label>

            <Input
              id="opening-balance-amount"
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(event) =>
                setAmount(event.target.value)
              }
              disabled={opening.isCreating}
              placeholder="Nhập số tiền"
            />
          </div>

          <TextAreaField
            id="opening-balance-note"
            label="Ghi chú"
            hint="Tối đa 500 ký tự"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(event) =>
              setNote(event.target.value)
            }
            disabled={opening.isCreating}
            placeholder="Nhập ghi chú (không bắt buộc)..."
          />

          {validation && (
            <p
              role="alert"
              className="text-sm text-destructive"
            >
              {validation}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="soft"
              size="cta"
              disabled={opening.isCreating}
              onClick={() => setCreateOpen(false)}
            >
              Đóng
            </Button>

            <Button
              type="submit"
              size="cta"
              disabled={opening.isCreating}
            >
              {opening.isCreating
                ? 'Đang tạo...'
                : 'Tạo số dư'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Hủy số dư đầu kỳ */}
      <Modal
        open={cancelOpen}
        onOpenChange={(open) => {
          setCancelOpen(open)

          if (!open) {
            setValidation('')
          }
        }}
        title="Hủy số dư đầu kỳ"
        description="Thao tác này sẽ hủy khoản số dư đầu kỳ hiện tại."
        className="max-w-lg"
      >
        <form
          onSubmit={handleCancel}
          className="space-y-4"
        >
          <TextAreaField
            id="opening-balance-cancel-reason"
            label="Lý do hủy"
            hint="Tối đa 500 ký tự"
            rows={4}
            maxLength={500}
            value={reason}
            onChange={(event) =>
              setReason(event.target.value)
            }
            disabled={opening.isCancelling}
            placeholder="Nhập lý do hủy..."
          />

          {validation && (
            <p
              role="alert"
              className="text-sm text-destructive"
            >
              {validation}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="soft"
              size="cta"
              disabled={opening.isCancelling}
              onClick={() => setCancelOpen(false)}
            >
              Quay lại
            </Button>

            <Button
              type="submit"
              variant="destructive"
              size="cta"
              disabled={opening.isCancelling}
            >
              {opening.isCancelling
                ? 'Đang hủy...'
                : 'Xác nhận hủy'}
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  )
}

export default OpeningBalanceSection