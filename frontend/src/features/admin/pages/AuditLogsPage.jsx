import { useEffect, useState } from 'react'
import { RotateCcw, SearchX } from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import AuditDetailModal from '@/features/admin/components/audit/AuditDetailModal'
import AuditTable from '@/features/admin/components/audit/AuditTable'
import DataLoadError from '@/shared/components/common/DataLoadError'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import EmptyState from '@/shared/components/common/EmptyState'
import SearchField from '@/shared/components/common/SearchField'
import SelectField from '@/shared/components/common/SelectField'
import { Button } from '@/shared/components/ui/button'
import useAsyncData from '@/shared/hooks/useAsyncData'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'
import useUrlFilters from '@/shared/hooks/useUrlFilters'
import { AUDIT_ACTIONS, AUDIT_ACTION_VALUES, AUDIT_RANGES, DEFAULT_PAGE_SIZE, PAGE_SIZES } from '@/features/admin/lib/admin'
import auditRecordService from '@/features/admin/services/auditRecord.service'

const DEFAULTS = { action: 'ALL', range: '7d', page: 1, size: DEFAULT_PAGE_SIZE }
const ALLOWED = {
  action: ['ALL', ...AUDIT_ACTION_VALUES],
  range: AUDIT_RANGES.map((item) => item.value),
  size: PAGE_SIZES,
}
const ACTION_OPTIONS = [{ value: 'ALL', label: 'Mọi loại hành động' }, ...AUDIT_ACTION_VALUES.map((value) => ({ value, label: AUDIT_ACTIONS[value].label }))]

function AuditLogsPage() {
  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const { action, range, page, size } = filters.values

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [selectedLog, setSelectedLog] = useState(null)

  const params = { search: debouncedSearch, action, range, page, pageSize: size }
  const { data, isLoading, isFetching, error, reload } = useAsyncData(
    () => auditRecordService.list(params),
    JSON.stringify(params),
  )

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / size))

  useEffect(() => {
    if (data && data.items.length === 0 && data.total > 0 && page > lastPage) filters.set({ page: lastPage })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page, lastPage])

  function handleSearch(value) {
    setSearch(value)
    if (page !== 1) filters.set({ page: 1 })
  }

  function handleReset() {
    setSearch('')
    filters.reset()
  }

  const canReset = filters.isFiltered || search !== ''
  const isEmpty = !isLoading && !error && items.length === 0

  return (
    <>
      <ManagementPageHeader
        title="Nhật ký quản trị"
        description="Theo dõi mọi thao tác của quản trị viên. Nhật ký chỉ để xem, không thể chỉnh sửa hay xóa."
      />

      <div className="mb-4 flex w-full min-w-0 flex-col gap-3 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm xl:flex-row xl:items-center">
        <SearchField
          label="Tìm trong nhật ký"
          placeholder="Tìm theo tên hoặc email người thực hiện, đối tượng..."
          value={search}
          onChange={handleSearch}
          className="w-full min-w-0 xl:w-96"
        />

        <div className="grid w-full min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          <SelectField id="filter-action" label="Loại hành động" hideLabel options={ACTION_OPTIONS} value={action} onChange={(event) => filters.set({ action: event.target.value })} className="py-2" />
          <SelectField id="filter-range" label="Khoảng thời gian" hideLabel options={AUDIT_RANGES} value={range} onChange={(event) => filters.set({ range: event.target.value })} className="py-2" />
        </div>

        <Button type="button" variant="soft" size="lg" disabled={!canReset} onClick={handleReset}>
          <RotateCcw />
          Đặt lại
        </Button>
      </div>

      <div className="w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        {error ? (
          <div className="p-6">
            <DataLoadError onRetry={reload} />
          </div>
        ) : isEmpty ? (
          <div className="p-6">
            <EmptyState
              icon={SearchX}
              title="Không có bản ghi nào"
              description="Không tìm thấy nhật ký phù hợp. Thử mở rộng khoảng thời gian hoặc đổi từ khóa."
              action={
                <Button variant="soft" size="cta" onClick={handleReset}>
                  Đặt lại bộ lọc
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <AuditTable items={items} isLoading={isLoading} isFetching={isFetching} onView={setSelectedLog} />
            <DataTablePagination
              page={page}
              pageSize={size}
              total={total}
              pageSizes={PAGE_SIZES}
              noun="bản ghi"
              onPageChange={(next) => filters.set({ page: next })}
              onPageSizeChange={(next) => filters.set({ size: next })}
            />
          </>
        )}
      </div>

      <AuditDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
    </>
  )
}

export default AuditLogsPage