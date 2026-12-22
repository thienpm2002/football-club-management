import { useEffect, useState } from 'react'
import { Eye, Plus, SearchX } from 'lucide-react'

import DataTablePagination from '@/shared/components/common/DataTablePagination'
import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'
import UserAvatar from '@/shared/components/common/UserAvatar'

import { Button } from '@/shared/components/ui/button'

import ManagerExpenseDetailModal from './ManagerExpenseDetailModal'
import ManagerExpenseFormModal from './ManagerExpenseFormModal'
import ManagerExpenseFilters from './ManagerExpenseFilters'

import useExpenses from '@/features/finance/hooks/useExpenses'
import useManagerExpenses from '@/features/manager/hooks/useManagerExpenses'
import useManagerExpenseMembers from '@/features/manager/hooks/useManagerExpenseMembers'

import {
  formatCurrency,
  formatDate,
} from '@/features/finance/lib/finance'

import useUrlFilters from '@/shared/hooks/useUrlFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

import { toast } from '@/shared/stores/toast.store'
import { getErrorMessage } from '@/shared/lib/errors/api-error'

const PAGE_SIZES = [5, 10, 15]

const DEFAULTS = {
  keyword: '',
  fromDate: '',
  toDate: '',
  paidById: 'ALL',
  page: 1,
  size: 5,
}

function EvidenceBadge({ count }) {
  return count > 0 ? (
    <span className="inline-flex whitespace-nowrap rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
      {count} chứng từ
    </span>
  ) : (
    <span className="inline-flex whitespace-nowrap rounded-full bg-surface-container px-2.5 py-1 text-xs font-medium text-on-surface-variant">
      Chưa có chứng từ
    </span>
  )
}

function ManagerExpenseTable() {
  const filters = useUrlFilters(DEFAULTS, {
    size: PAGE_SIZES,
  })

  const {
    keyword,
    fromDate,
    toDate,
    paidById,
    page,
    size,
  } = filters.values

  const debouncedKeyword = useDebouncedValue(keyword)

  const params = {
    keyword: debouncedKeyword.trim(),
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    paidById: paidById === 'ALL' ? undefined : Number(paidById),
    page: page - 1,
    size,
  }

  const [selectedExpenseId, setSelectedExpenseId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState(null)

  const expenseQuery = useExpenses(params, selectedExpenseId)
  const actions = useManagerExpenses()

  // Danh sách thành viên đang hoạt động để chọn người chi.
  const membersQuery = useManagerExpenseMembers()
  const members = membersQuery.members
  
  const expenses = expenseQuery.items
  const totalPages = Math.max(
    1,
    expenseQuery.totalPages || Math.ceil(expenseQuery.total / size),
  )

  const selectedExpense = expenseQuery.detail

  const hasFilters =
    Boolean(keyword.trim()) ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    paidById !== 'ALL'

  useEffect(() => {
    if (
      expenseQuery.data &&
      page > totalPages
    ) {
      filters.set({ page: totalPages })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenseQuery.data, page, totalPages])

  function handleReset() {
    filters.reset()
  }

  function handleCreate() {
    setEditingExpense(null)
    setFormOpen(true)
  }

  function handleEdit(expense) {
    setSelectedExpenseId(null)
    setEditingExpense(expense)
    setFormOpen(true)
  }

  async function handleSave(values) {
    try {
      if (editingExpense) {
        await actions.update({
          expenseId: editingExpense.id,
          payload: values,
        })

        toast.success(
          'Đã cập nhật khoản chi',
          'Thông tin khoản chi đã được lưu.',
        )
      } else {
        await actions.create(values)

        toast.success(
          'Đã tạo khoản chi',
          'Khoản chi mới đã được ghi nhận.',
        )
      }

      setEditingExpense(null)
    } catch (error) {
      toast.error(
        'Không thể lưu khoản chi',
        getErrorMessage(error),
      )
      throw error
    }
  }

  function handleFilterDate(field, value) {
    const next = {
      [field]: value,
    }

    // Không gửi khoảng ngày không hợp lệ lên backend.
    const nextFrom = field === 'fromDate' ? value : fromDate
    const nextTo = field === 'toDate' ? value : toDate

    if (nextFrom && nextTo && nextFrom > nextTo) {
      toast.error(
        'Khoảng thời gian không hợp lệ',
        'Ngày bắt đầu không được sau ngày kết thúc.',
      )
      return
    }

    filters.set(next)
  }

  return (
    <section className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
      <div className="p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-on-surface">
              Các khoản chi của CLB
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Theo dõi, tạo và quản lý các khoản chi của câu lạc bộ.
            </p>
          </div>

          <Button
            type="button"
            size="cta"
            onClick={handleCreate}
          >
            <Plus />
            Tạo khoản chi
          </Button>
        </div>

        <ManagerExpenseFilters
          keyword={keyword}
          onKeywordChange={(value) =>
            filters.set({ keyword: value })
          }
          fromDate={fromDate}
          onFromDateChange={(value) =>
            handleFilterDate('fromDate', value)
          }
          toDate={toDate}
          onToDateChange={(value) =>
            handleFilterDate('toDate', value)
          }
          paidById={paidById}
          onPaidByChange={(value) =>
            filters.set({ paidById: value })
          }
          members={members}
          canReset={hasFilters}
          onReset={handleReset}
          onRefresh={expenseQuery.reload}
          isFetching={expenseQuery.isFetching}
        />
      </div>

      {expenseQuery.error ? (
        <div className="p-6">
          <DataLoadError
            onRetry={expenseQuery.reload}
            message={getErrorMessage(
              expenseQuery.error,
              'Không thể tải danh sách khoản chi.',
            )}
          />
        </div>
      ) : membersQuery.error && formOpen ? (
        <div className="p-6">
          <DataLoadError
            onRetry={membersQuery.refetch}
            message={getErrorMessage(
              membersQuery.error,
              'Không thể tải danh sách thành viên.',
            )}
          />
        </div>
      ) : expenses.length === 0 && !expenseQuery.isLoading ? (
        <div className="px-5 pb-6">
          <EmptyState
            icon={SearchX}
            title={hasFilters ? 'Không tìm thấy khoản chi' : 'Chưa có khoản chi'}
            description={
              hasFilters
                ? 'Không có khoản chi phù hợp với bộ lọc hiện tại.'
                : 'Tạo khoản chi đầu tiên để bắt đầu ghi nhận chi phí.'
            }
            action={
              hasFilters ? (
                <Button variant="soft" onClick={handleReset}>
                  Đặt lại bộ lọc
                </Button>
              ) : (
                <Button onClick={handleCreate}>
                  <Plus />
                  Tạo khoản chi
                </Button>
              )
            }
          />
        </div>
      ) : (
        <>
          {/* Mobile / Tablet */}
          <div className="divide-y divide-surface-dim/50 xl:hidden">
            {expenseQuery.isLoading
              ? Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="animate-pulse space-y-3 p-4">
                    <div className="h-5 w-2/3 rounded bg-surface-container" />
                    <div className="h-4 w-full rounded bg-surface-container-low" />
                    <div className="h-16 rounded bg-surface-container-low" />
                  </div>
                ))
              : expenses.map((expense) => (
                  <article
                    key={expense.id}
                    className="space-y-3 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="wrap-break-word font-semibold text-on-surface">
                          {expense.name}
                        </p>
                        <p className="mt-1 text-xs text-on-surface-variant">
                          {formatDate(expense.expenseDate)}
                        </p>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label="Xem chi tiết khoản chi"
                        title="Xem chi tiết"
                        onClick={() => setSelectedExpenseId(expense.id)}
                      >
                        <Eye size={17} />
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-container-low p-3">
                      <div className="flex items-center gap-2">
                        <UserAvatar
                          src={expense.paidBy?.avatarUrl}
                          name={expense.paidBy?.displayName}
                          size="sm"
                        />
                        <span className="text-sm text-on-surface">
                          {expense.paidBy?.displayName || '—'}
                        </span>
                      </div>

                      <EvidenceBadge count={expense.evidenceCount} />

                      <p className="w-full text-right font-bold text-red-600">
                        -{formatCurrency(expense.amount)}
                      </p>
                    </div>
                  </article>
                ))}
          </div>

          {/* Desktop */}
          <div className="hidden w-full overflow-x-auto xl:block">
            <table className="w-full min-w-200 text-left text-sm">
              <thead className="border-y border-surface-dim bg-surface-container-low/60">
                <tr>
                  {[
                    { label: 'Tên khoản chi' },
                    { label: 'Ngày chi' },
                    { label: 'Người thực hiện' },
                    { label: 'Chứng từ' },
                    { label: 'Số tiền', className: 'text-right' },
                    { label: 'Chi tiết', className: 'text-center' },
                  ].map((header) => (
                    <th
                      key={header.label}
                      className={[
                        'px-4 py-3 text-xs font-semibold text-on-surface-variant',
                        header.className || '',
                      ].join(' ')}
                    >
                      {header.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className={expenseQuery.isFetching ? 'opacity-60' : ''}>
                {expenseQuery.isLoading
                  ? Array.from({ length: 5 }, (_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 6 }, (_, j) => (
                          <td key={j} className="px-4 py-5">
                            <div className="h-4 animate-pulse rounded bg-surface-container" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : expenses.map((expense) => (
                      <tr
                        key={expense.id}
                        className="border-b border-surface-dim/40 hover:bg-surface-container-low/50"
                      >
                        <td className="max-w-64 px-4 py-4">
                          <p className="font-semibold text-on-surface">
                            {expense.name}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-on-surface-variant">
                          {formatDate(expense.expenseDate)}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <UserAvatar
                              src={expense.paidBy?.avatarUrl}
                              name={expense.paidBy?.displayName}
                              size="sm"
                            />
                            <span className="text-sm font-medium">
                              {expense.paidBy?.displayName || '—'}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <EvidenceBadge count={expense.evidenceCount} />
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-right font-semibold tabular-nums text-red-600">
                          -{formatCurrency(expense.amount)}
                        </td>

                        <td className="px-4 py-4 text-center">
                          <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="mx-auto size-9 text-on-surface-variant hover:bg-surface-container hover:text-primary"
                              aria-label="Xem chi tiết khoản chi"
                              title="Xem chi tiết"
                              onClick={() => setSelectedExpenseId(expense.id)}
                            >
                              <Eye size={19} />
                            </Button>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          <div className="p-4">
            <DataTablePagination
              page={page}
              pageSize={size}
              total={expenseQuery.total}
              pageSizes={PAGE_SIZES}
              noun="khoản chi"
              onPageChange={(nextPage) =>
                filters.set({ page: nextPage })
              }
              onPageSizeChange={(nextSize) =>
                filters.set({ size: nextSize })
              }
            />
          </div>
        </>
      )}

      <ManagerExpenseFormModal
        open={formOpen}
        onOpenChange={(nextOpen) => {
          setFormOpen(nextOpen)
          if (!nextOpen) setEditingExpense(null)
        }}
        expense={editingExpense}
        members={members}
        onSubmit={handleSave}
        isSubmitting={actions.isCreating || actions.isUpdating}
      />

      <ManagerExpenseDetailModal
        open={selectedExpenseId != null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedExpenseId(null)
        }}
        expense={selectedExpense}
        isLoading={expenseQuery.detailLoading}
        error={expenseQuery.detailError}
        onRetry={expenseQuery.reloadDetail}
        onEdit={handleEdit}
        onAddEvidence={actions.addEvidence}
        onRemoveEvidence={actions.removeEvidence}
        isUploading={actions.isUploadingEvidence}
        isRemoving={actions.isRemovingEvidence}
      />
    </section>
  )
}

export default ManagerExpenseTable
