import { RefreshCw, RotateCcw } from 'lucide-react'

import SearchField from '@/shared/components/common/SearchField'
import SelectField from '@/shared/components/common/SelectField'
import { Button } from '@/shared/components/ui/button'

const TYPE_OPTIONS = [
  { value: 'ALL', label: 'Tất cả loại' },
  { value: 'IMAGE', label: 'Hình ảnh' },
  { value: 'VIDEO', label: 'Video' },
]

const VISIBILITY_OPTIONS = [
  { value: 'ALL', label: 'Mọi quyền xem' },
  { value: 'PUBLIC', label: 'Công khai' },
  { value: 'PRIVATE', label: 'Chỉ thành viên' },
]

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'VISIBLE', label: 'Đang hiển thị' },
  { value: 'HIDDEN', label: 'Đã ẩn' },
]

// eventOptions: [{ value, label }] (đã gồm mục "Tất cả sự kiện").
function ManagerMediaFilters({
  search,
  onSearchChange,
  type,
  onTypeChange,
  visibility,
  onVisibilityChange,
  status,
  onStatusChange,
  eventId,
  eventOptions,
  onEventChange,
  canReset,
  onReset,
  onRefresh,
  isFetching,
}) {
  return (
    <section className="mb-4 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm">
      <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_150px_170px_170px_220px_auto]">
        <SearchField
          label="Tìm kiếm ảnh, video"
          placeholder="Tiêu đề, mô tả..."
          value={search}
          onChange={onSearchChange}
        />

        <SelectField
          id="manager-media-type"
          label="Loại"
          hideLabel
          value={type}
          onChange={(event) => onTypeChange(event.target.value)}
          options={TYPE_OPTIONS}
        />

        <SelectField
          id="manager-media-visibility"
          label="Quyền xem"
          hideLabel
          value={visibility}
          onChange={(event) => onVisibilityChange(event.target.value)}
          options={VISIBILITY_OPTIONS}
        />

        <SelectField
          id="manager-media-status"
          label="Trạng thái"
          hideLabel
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          options={STATUS_OPTIONS}
        />

        <SelectField
          id="manager-media-event"
          label="Sự kiện"
          hideLabel
          value={eventId}
          onChange={(event) => onEventChange(event.target.value)}
          options={eventOptions}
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
    </section>
  )
}

export default ManagerMediaFilters