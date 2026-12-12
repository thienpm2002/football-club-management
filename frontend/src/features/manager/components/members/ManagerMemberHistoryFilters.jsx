import { RefreshCw, RotateCcw } from 'lucide-react'

import SearchField from '@/shared/components/common/SearchField'
import { Button } from '@/shared/components/ui/button'

function ManagerMemberHistoryFilters({
  search,
  onSearchChange,
  canReset,
  onReset,
  onRefresh,
  isFetching,
}) {
  return (
    <div className="mb-4 flex w-full min-w-0 flex-col gap-3 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm sm:flex-row sm:items-center">
      <SearchField
        label="Tìm thành viên trong lịch sử"
        placeholder="Tìm theo tên, email hoặc số điện thoại..."
        value={search}
        onChange={onSearchChange}
        className="w-full min-w-0 flex-1"
      />

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="soft"
          size="lg"
          className="h-10"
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
          className="size-10"
          aria-label="Làm mới lịch sử thành viên"
          onClick={onRefresh}
        >
          <RefreshCw
            className={isFetching ? 'animate-spin' : undefined}
          />
        </Button>
      </div>
    </div>
  )
}

export default ManagerMemberHistoryFilters
