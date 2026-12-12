import { RefreshCw, RotateCcw } from 'lucide-react'

import SearchField from '@/shared/components/common/SearchField'
import SelectField from '@/shared/components/common/SelectField'
import { Button } from '@/shared/components/ui/button'
import { ROLES, ROLE_VALUES, STATUSES, STATUS_VALUES, VERIFIED_FILTERS } from '@/features/admin/lib/admin'

const ROLE_OPTIONS = [
  { value: 'ALL', label: 'Mọi vai trò' },
  ...ROLE_VALUES.map((value) => ({ value, label: ROLES[value].label })),
]

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  ...STATUS_VALUES.map((value) => ({ value, label: STATUSES[value].label })),
]

// values: { role, accountStatus, verified }; onChange(patch) gọi khi đổi một bộ lọc.
function UserFilters({ search, onSearchChange, values, onChange, canReset, onReset, onRefresh, isFetching }) {
  return (
    <div className="mb-4 flex w-full min-w-0 flex-col gap-3 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm xl:flex-row xl:items-center">
      <SearchField
        label="Tìm người dùng"
        placeholder="Tìm theo tên, email hoặc mã người dùng..."
        value={search}
        onChange={onSearchChange}
        className="w-full min-w-0 xl:w-80"
      />

      <div className="grid w-full min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <SelectField
          id="filter-role"
          label="Vai trò"
          hideLabel
          options={ROLE_OPTIONS}
          value={values.role}
          onChange={(event) => onChange({ role: event.target.value })}
          className="py-2"
        />

        <SelectField
          id="filter-account-status"
          label="Trạng thái"
          hideLabel
          options={STATUS_OPTIONS}
          value={values.accountStatus}
          onChange={(event) => onChange({ accountStatus: event.target.value })}
          className="py-2"
        />

        <SelectField
          id="filter-verified"
          label="Xác thực email"
          hideLabel
          options={VERIFIED_FILTERS}
          value={values.verified}
          onChange={(event) => onChange({ verified: event.target.value })}
          className="py-2"
        />
      </div>

      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <Button type="button" variant="soft" size="lg" className="h-10" disabled={!canReset} onClick={onReset}>
          <RotateCcw />
          Đặt lại
        </Button>
 
        <Button type="button" variant="outline" size="icon-lg" className="size-10" aria-label="Làm mới danh sách" onClick={onRefresh}>
          <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
        </Button>
      </div>
    </div>
  )
}

export default UserFilters
