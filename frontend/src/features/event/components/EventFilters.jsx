import SearchField from '@/shared/components/common/SearchField'
import SegmentedControl from '@/shared/components/common/SegmentedControl'
import { CATEGORY_FILTERS, TIMING_FILTERS } from '@/features/event/lib/events'

function EventFilters({ category, timing, search, onCategoryChange, onTimingChange, onSearchChange }) {
  return (
    <div className="flex w-full flex-col items-stretch justify-between gap-4 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm lg:flex-row lg:items-center">
      <SegmentedControl label="Loại hoạt động" options={CATEGORY_FILTERS} value={category} onChange={onCategoryChange} />

      <SegmentedControl label="Thời gian" options={TIMING_FILTERS} value={timing} onChange={onTimingChange} />

      <SearchField
        label="Tìm kiếm hoạt động"
        placeholder="Tìm kiếm trận đấu, đối thủ, địa điểm..."
        value={search}
        onChange={onSearchChange}
        className="w-full lg:w-80"
      />
    </div>
  )
}

export default EventFilters