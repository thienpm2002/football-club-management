import { RefreshCw, RotateCcw } from 'lucide-react'

import SearchField from '@/shared/components/common/SearchField'
import SelectField from '@/shared/components/common/SelectField'
import { Button } from '@/shared/components/ui/button'

function ManagerEventFilters({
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
    <section className="mb-4 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm">
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(220px,1fr)_220px_auto]">
        <SearchField
          label="Tìm kiếm sự kiện"
          placeholder="Tên sự kiện, địa điểm..."
          value={search}
          onChange={onSearchChange}
        />

        <SelectField
          id="manager-event-status"
          label="Trạng thái"
          hideLabel
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          options={[
            { value: 'ALL', label: 'Tất cả trạng thái' },
            { value: 'UPCOMING', label: 'Sắp diễn ra' },
            { value: 'ONGOING', label: 'Đang diễn ra' },
            { value: 'COMPLETED', label: 'Đã hoàn thành' },
            { value: 'CANCELLED', label: 'Đã hủy' },
          ]}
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
            <RefreshCw
              className={isFetching ? 'animate-spin' : undefined}
            />
          </Button>
        </div>
      </div>
    </section>
  )
}

export default ManagerEventFilters
