import { RefreshCw, RotateCcw } from 'lucide-react'

import SearchField from '@/shared/components/common/SearchField'
import SelectField from '@/shared/components/common/SelectField'
import { Button } from '@/shared/components/ui/button'

function ManagerCampaignFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  campaignType,
  onCampaignTypeChange,
  canReset,
  onReset,
  onRefresh,
  isFetching,
}) {
  return (
    <section className="mb-4 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm">
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(220px,1fr)_180px_180px_auto]">
        <SearchField
          label="Tìm kiếm đợt đóng góp"
          placeholder="Tìm theo tên đợt đóng góp..."
          value={search}
          onChange={onSearchChange}
        />

        <SelectField
          id="manager-campaign-status"
          label="Trạng thái"
          hideLabel
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          options={[
            { value: 'ALL', label: 'Tất cả trạng thái' },
            { value: 'DRAFT', label: 'Bản nháp' },
            { value: 'ACTIVE', label: 'Đang diễn ra' },
            { value: 'CLOSED', label: 'Đã kết thúc' },
            { value: 'CANCELLED', label: 'Đã hủy' },
          ]}
        />

        <SelectField
          id="manager-campaign-type"
          label="Loại đợt đóng góp"
          hideLabel
          value={campaignType}
          onChange={(event) => onCampaignTypeChange(event.target.value)}
          options={[
            { value: 'ALL', label: 'Tất cả loại' },
            { value: 'MONTHLY', label: 'Định kỳ' },
            { value: 'SUPPLEMENTARY', label: 'Bổ sung' },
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
            <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
          </Button>
        </div>
      </div>
    </section>
  )
}

export default ManagerCampaignFilters