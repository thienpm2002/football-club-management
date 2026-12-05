import { Image as ImageIcon, Video } from 'lucide-react'

import SearchField from '@/shared/components/common/SearchField'
import SegmentedControl from '@/shared/components/common/SegmentedControl'
import SelectField from '@/shared/components/common/SelectField'

// counts: { all, photo, video } - tính trên kết quả đã lọc theo sự kiện + từ khóa.
// eventOptions: [{ value, label }] (đã gồm mục "Tất cả").
function MediaFilters({ type, eventId, search, counts, eventOptions, onTypeChange, onEventChange, onSearchChange }) {
  const typeOptions = [
    { value: 'all', label: 'Tất cả', count: counts.all },
    { value: 'photo', label: 'Hình ảnh', icon: ImageIcon, count: counts.photo },
    { value: 'video', label: 'Video', icon: Video, count: counts.video },
  ]

  return (
    <div className="flex w-full flex-col justify-between gap-4 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm lg:flex-row lg:items-center">
      <SegmentedControl label="Loại nội dung" options={typeOptions} value={type} onChange={onTypeChange} />

      <div className="flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center lg:w-auto">
        <SelectField
          id="media-event-filter"
          label="Lọc theo sự kiện"
          hideLabel
          options={eventOptions}
          value={eventId}
          onChange={(event) => onEventChange(event.target.value)}
          className="py-2 sm:w-64"
        />

        <SearchField
          label="Tìm kiếm ảnh, video"
          placeholder="Tìm kiếm ảnh, video..."
          value={search}
          onChange={onSearchChange}
          className="sm:w-64"
        />
      </div>
    </div>
  )
}

export default MediaFilters