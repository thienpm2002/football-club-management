import { RefreshCw, RotateCcw } from 'lucide-react'

import SearchField from '@/shared/components/common/SearchField'
import SelectField from '@/shared/components/common/SelectField'
import { Button } from '@/shared/components/ui/button'

function CampaignMembersFilters({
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
      <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(220px,1fr)_220px_auto]">
        <SearchField
          label="Tìm kiếm thành viên"
          placeholder="Tìm theo tên thành viên..."
          value={search}
          onChange={onSearchChange}
        />

        <SelectField
          id="campaign-member-status"
          label="Trạng thái đóng góp"
          hideLabel
          value={status}
          onChange={(event) =>
            onStatusChange(event.target.value)
          }
          options={[
            { value: 'ALL', label: 'Tất cả trạng thái' },
            { value: 'NOT_CREATED', label: 'Chưa tạo khoản đóng góp' },
            { value: 'UNPAID', label: 'Chưa thanh toán' },
            {
              value: 'AWAITING_CONFIRMATION',
              label: 'Chờ xác nhận',
            },
            { value: 'PAID', label: 'Đã đóng góp' },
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
            aria-label="Làm mới danh sách thành viên"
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

export default CampaignMembersFilters