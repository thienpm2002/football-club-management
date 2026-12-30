import SearchField from '@/shared/components/common/SearchField'
import SegmentedControl from '@/shared/components/common/SegmentedControl'

import {
  EVENT_STATUS_FILTERS,
} from '@/features/event/lib/events'

function EventFilters({
  status,
  search,
  onStatusChange,
  onSearchChange,
}) {
  return (
    <div className="flex w-full flex-col items-stretch justify-between gap-4 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm lg:flex-row lg:items-center">
      <SegmentedControl
        label="Trạng thái sự kiện"
        options={EVENT_STATUS_FILTERS}
        value={status}
        onChange={onStatusChange}
      />

      <SearchField
        label="Tìm kiếm sự kiện"
        placeholder="Tên sự kiện, địa điểm..."
        value={search}
        onChange={onSearchChange}
        className="w-full lg:w-80"
      />
    </div>
  )
}

export default EventFilters
