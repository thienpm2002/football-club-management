import { useEffect, useState } from 'react'
import { Eye, ReceiptText, SearchX } from 'lucide-react'

import DataTablePagination from '@/shared/components/common/DataTablePagination'
import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'

import ExpenseFilters from './ExpenseFilters'
import ExpenseDetailDialog from './ExpenseDetailDialog'

import useExpenses from '@/features/finance/hooks/useExpenses'
import { formatCurrency, formatDate } from '@/features/finance/lib/finance'

import useUrlFilters from '@/shared/hooks/useUrlFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { Button } from '@/shared/components/ui/button'

const PAGE_SIZES = [5, 10, 15]

const DEFAULTS = {
  keyword: '',
  fromDate: '',
  toDate: '',
  page: 1,
  size: 5,
}

function EvidenceBadge({ count }) {
  return count > 0 ? (
    <span className="inline-flex rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
      {count} chứng từ
    </span>
  ) : (
    <span className="inline-flex rounded-full bg-surface-container px-2.5 py-1 text-xs text-on-surface-variant">
      Chưa có chứng từ
    </span>
  )
}

function ExpenseList() {
  const filters = useUrlFilters(DEFAULTS, {
    size: PAGE_SIZES,
  })

  const {
    keyword,
    fromDate,
    toDate,
    page,
    size,
  } = filters.values

  const debouncedKeyword = useDebouncedValue(keyword)

  const [selectedExpenseId, setSelectedExpenseId] = useState(null)

  const expenses = useExpenses({
    keyword: debouncedKeyword.trim(),
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    page: page - 1,
    size,
  }, selectedExpenseId)

  const totalPages = Math.max(
    1,
    expenses.totalPages || Math.ceil(expenses.total / size),
  )

  const hasFilters =
    Boolean(keyword.trim()) ||
    Boolean(fromDate) ||
    Boolean(toDate)

  useEffect(() => {
    if (expenses.data && page > totalPages) {
      filters.set({ page: totalPages })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenses.data, page, totalPages])

  function handleDateChange(field, value) {
    const nextFrom = field === 'fromDate' ? value : fromDate
    const nextTo = field === 'toDate' ? value : toDate

    if (nextFrom && nextTo && nextFrom > nextTo) {
      return
    }

    filters.set({ [field]: value })
  }

  return (
    <section id="expenses" className="min-w-0 rounded-xl border border-surface-dim/70 bg-card p-4 shadow-sm sm:p-6">
      <div className="mb-5">
        <h2 className="text-xl font-bold tracking-tight text-on-surface sm:text-2xl">
          Các khoản chi của CLB
        </h2>

        <p className="mt-1 text-sm text-on-surface-variant">
          Theo dõi lịch sử chi tiêu và chứng từ của câu lạc bộ.
        </p>
      </div>

      <ExpenseFilters
        keyword={keyword}
        onKeywordChange={(value) =>
          filters.set({ keyword: value })
        }
        fromDate={fromDate}
        onFromDateChange={(value) =>
          handleDateChange('fromDate', value)
        }
        toDate={toDate}
        onToDateChange={(value) =>
          handleDateChange('toDate', value)
        }
        canReset={hasFilters}
        onReset={filters.reset}
        onRefresh={expenses.reload}
        isFetching={expenses.isFetching}
      />

      {expenses.error ? (
        <DataLoadError
          onRetry={expenses.reload}
          message={getErrorMessage(
            expenses.error,
            'Không thể tải danh sách khoản chi.',
          )}
        />
      ) : expenses.items.length === 0 && !expenses.isLoading ? (
        <EmptyState
          icon={SearchX}
          title={hasFilters ? 'Không tìm thấy khoản chi' : 'Chưa có khoản chi'}
          description={
            hasFilters
              ? 'Không có khoản chi phù hợp với bộ lọc.'
              : 'Các khoản chi của câu lạc bộ sẽ xuất hiện tại đây.'
          }
          action={
            hasFilters ? (
              <Button variant="soft" onClick={filters.reset}>
                Đặt lại bộ lọc
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Mobile / Tablet */}
          <div className="grid min-w-0 grid-cols-1 gap-3 xl:hidden">
            {expenses.isLoading
              ? Array.from({ length: 4 }, (_, i) => (
                  <div
                    key={i}
                    className="animate-pulse space-y-3 rounded-xl border border-surface-dim p-4"
                  >
                    <div className="h-5 w-2/3 rounded bg-surface-container" />
                    <div className="h-4 w-full rounded bg-surface-container-low" />
                    <div className="h-10 rounded bg-surface-container-low" />
                  </div>
                ))
              : expenses.items.map((expense) => (
                  <article
                    key={expense.id}
                    className="min-w-0 rounded-xl border border-surface-dim/70 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="wrap-break-word font-bold text-on-surface">
                          {expense.name}
                        </h3>
                        <p className="mt-2 text-sm text-on-surface-variant">
                          {formatDate(expense.expenseDate)}
                        </p>
                      </div>

                      <ReceiptText
                        size={21}
                        className="shrink-0 text-primary"
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-surface-dim/60 pt-3">
                      <EvidenceBadge count={expense.evidenceCount} />

                      <p className="text-lg font-bold text-red-600">
                        -{formatCurrency(expense.amount)}
                      </p>
                    </div>

                    <div className="mt-3 flex justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label="Xem chi tiết khoản chi"
                        title="Xem chi tiết"
                        onClick={() => setSelectedExpenseId(expense.id)}
                      >
                        <Eye size={17} />
                      </Button>
                    </div>
                  </article>
                ))}
          </div>

          {/* Desktop */}
          <div className="hidden min-w-0 overflow-x-auto xl:block">
            <table className="w-full min-w-160 text-left text-sm">
              <thead>
                <tr className="border-b border-surface-dim text-xs font-semibold text-on-surface-variant">
                  <th className="px-3 py-3">Tên khoản chi</th>
                  <th className="px-3 py-3">Ngày chi</th>
                  <th className="px-3 py-3">Người thực hiện</th>
                  <th className="px-3 py-3">Chứng từ</th>
                  <th className="px-3 py-3 text-right">Số tiền</th>
                  <th className="px-3 py-3 text-center">Chi tiết</th>
                </tr>
              </thead>

              <tbody className={expenses.isFetching ? 'opacity-60' : ''}>
                {expenses.isLoading
                  ? Array.from({ length: 5 }, (_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 6 }, (_, j) => (
                          <td key={j} className="px-3 py-5">
                            <div className="h-4 animate-pulse rounded bg-surface-container" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : expenses.items.map((expense) => (
                      <tr
                        key={expense.id}
                        className="border-b border-surface-dim/50 hover:bg-surface-container-low/50"
                      >
                        <td className="max-w-64 px-3 py-4">
                          <p className="font-semibold text-on-surface">
                            {expense.name}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-on-surface-variant">
                          {formatDate(expense.expenseDate)}
                        </td>

                        <td className="px-3 py-4">
                          {expense.paidBy?.displayName || '—'}
                        </td>

                        <td className="px-3 py-4">
                          <EvidenceBadge count={expense.evidenceCount} />
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right font-semibold text-red-600">
                          -{formatCurrency(expense.amount)}
                        </td>

                        <td className="px-3 py-4 text-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label="Xem chi tiết khoản chi"
                            title="Xem chi tiết"
                            onClick={() => setSelectedExpenseId(expense.id)}
                          >
                            <Eye size={17} />
                          </Button>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 border-t border-surface-dim/60 pt-3">
            <DataTablePagination
              page={page}
              pageSize={size}
              total={expenses.total}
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

      <ExpenseDetailDialog
        expense={expenses.detail}
        open={selectedExpenseId != null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedExpenseId(null)
        }}
        isLoading={expenses.detailLoading}
        error={expenses.detailError}
        onRetry={expenses.reloadDetail}
      />
    </section>
  )
}

export default ExpenseList
