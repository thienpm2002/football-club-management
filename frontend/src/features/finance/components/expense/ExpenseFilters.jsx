
import { RefreshCw, RotateCcw } from 'lucide-react'

import SearchField from '@/shared/components/common/SearchField'
import TextField from '@/shared/components/common/TextField'
import { Button } from '@/shared/components/ui/button'

function ExpenseFilters({
  keyword,
  onKeywordChange,
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  onReset,
  onRefresh,
  isFetching,
  canReset,
}) {
  return (
    <div className="mb-5 flex min-w-0 flex-col gap-3 rounded-xl border border-surface-dim/60 bg-card p-4">
      <SearchField
        label="Tìm khoản chi"
        placeholder="Nhập tên khoản chi..."
        value={keyword}
        onChange={onKeywordChange}
        className="w-full"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField
          id="expense-from-date"
          label="Từ ngày"
          type="date"
          value={fromDate}
          onChange={(event) => onFromDateChange(event.target.value)}
        />

        <TextField
          id="expense-to-date"
          label="Đến ngày"
          type="date"
          value={toDate}
          onChange={(event) => onToDateChange(event.target.value)}
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="soft"
          size="lg"
          disabled={!canReset}
          onClick={onReset}
        >
          <RotateCcw />
          Đặt lại
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          aria-label="Làm mới khoản chi"
          onClick={onRefresh}
        >
          <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
        </Button>
      </div>
    </div>
  )
}

export default ExpenseFilters
