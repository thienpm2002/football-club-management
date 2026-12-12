import { RefreshCw, RotateCcw } from 'lucide-react'

import SearchField from '@/shared/components/common/SearchField'
import SelectField from '@/shared/components/common/SelectField'
import { Button } from '@/shared/components/ui/button'

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'PENDING', label: 'Đang chờ' },
  { value: 'APPROVED', label: 'Đã chấp nhận' },
  { value: 'REJECTED', label: 'Đã từ chối' },
]

function MembershipRequestFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  canReset,
  onReset,
  onRefresh,
  isFetching,
}) {
  return (
    <div className="mb-4 flex w-full min-w-0 flex-col gap-3 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm sm:flex-row sm:items-center">
      <SearchField
        label="Tìm yêu cầu tham gia"
        placeholder="Tìm theo tên hoặc email..."
        value={search}
        onChange={onSearchChange}
        className="w-full min-w-0 flex-1"
      />

      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <SelectField
          id="filter-membership-request-status"
          label="Trạng thái yêu cầu"
          hideLabel
          options={STATUS_OPTIONS}
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          className="min-w-40 py-2"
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
            aria-label="Làm mới danh sách"
            onClick={onRefresh}
          >
            <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
          </Button>
        </div>
      </div>
    </div>
  )
}

export default MembershipRequestFilters