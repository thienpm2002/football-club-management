import { useEffect, useState } from 'react'
import { SearchX } from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import DataLoadError from '@/shared/components/common/DataLoadError'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import ChangeRoleDialog from '@/features/admin/components/users/ChangeRoleDialog'
import ChangeStatusDialog from '@/features/admin/components/users/ChangeStatusDialog'
import UserDetailDrawer from '@/features/admin/components/users/UserDetailDrawer'
import UserFilters from '@/features/admin/components/users/UserFilters'
import UsersTable from '@/features/admin/components/users/UsersTable'
import EmptyState from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import useAsyncData from '@/shared/hooks/useAsyncData'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'
import useUrlFilters from '@/shared/hooks/useUrlFilters'
import { DEFAULT_PAGE_SIZE, PAGE_SIZES, ROLES, ROLE_VALUES, STATUSES, STATUS_VALUES, VERIFIED_FILTERS } from '@/features/admin/lib/admin'
import adminService from '@/features/admin/services/admin.service'
import useAuthStore from '@/features/auth/stores/auth.store'
import { toast } from '@/shared/stores/toast.store'

const DEFAULTS = { role: 'ALL', accountStatus: 'ALL', verified: 'ALL', page: 1, size: DEFAULT_PAGE_SIZE }
const ALLOWED = {
  role: ['ALL', ...ROLE_VALUES],
  accountStatus: ['ALL', ...STATUS_VALUES],
  verified: VERIFIED_FILTERS.map((item) => item.value),
  size: PAGE_SIZES,
}

function UsersPage() {
  const currentUser = useAuthStore((state) => state.user)
  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const { role, accountStatus, verified, page, size } = filters.values

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)

  const [detailUser, setDetailUser] = useState(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState(null)
  const [detailUserId, setDetailUserId] = useState(null)

  const [roleUser, setRoleUser] = useState(null)
  const [statusUser, setStatusUser] = useState(null)

  const params = {
    search: debouncedSearch,
    role,
    accountStatus,
    verified,
    page,
    pageSize: size,
  }
  
  const { data, isLoading, isFetching, error, reload } = useAsyncData(() => adminService.list(params), JSON.stringify(params))

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / size))

  // Đang ở trang không còn dữ liệu (vd: lọc làm ít kết quả đi) thì lùi về trang cuối.
  useEffect(() => {
    if (data && data.items.length === 0 && data.total > 0 && page > lastPage) filters.set({ page: lastPage })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page, lastPage])

  const isSelf = (user) => String(user.id) === String(currentUser?.id) || Boolean(currentUser?.email && user.email === currentUser.email)

  function handleSearch(value) {
    setSearch(value)
    if (page !== 1) filters.set({ page: 1 })
  }

  function handleReset() {
    setSearch('')
    filters.reset()
  }

  // Dùng chung sau khi đổi vai trò / trạng thái thành công.
  function afterUpdate(updated, message) {
    toast.success('Cập nhật thành công', message)

    setDetailUser((current) =>
      current && String(current.id) === String(updated.id)
        ? { ...current, ...updated }
        : current,
    )

    reload()
  }

  async function loadUserDetails(userId) {
    setDetailLoading(true)
    setDetailError(null)
    setDetailUser(null)

    try {
      const user = await adminService.getDetailsUser(userId)
      setDetailUser(user)
    } catch (error) {
      setDetailError(error)
    } finally {
      setDetailLoading(false)
    }
  }

  async function handleViewDetails(user) {
    setDetailUserId(user.id)
    setDetailOpen(true)

    await loadUserDetails(user.id)
  }

  function handleCloseDetails() {
    setDetailOpen(false)
    setDetailUser(null)
    setDetailError(null)
    setDetailUserId(null)
  }

  function handleRetryDetails() {
    if (detailUserId) {
      loadUserDetails(detailUserId)
    }
  }

  async function submitRole(nextRole) {
    const updated = await adminService.changeRole(roleUser.id, nextRole)
    setRoleUser(null)
    afterUpdate(updated, `${updated.displayName} hiện có vai trò ${ROLES[updated.role].label}.`)
  }

  async function submitStatus(values) {
    const updated = await adminService.changeStatus(statusUser.id, values)
    setStatusUser(null)

    afterUpdate(
      updated,
      values.accountStatus === 'ANONYMIZED'
        ? 'Đã ẩn danh tài khoản.'
        : `Tài khoản ${updated.displayName} chuyển sang "${STATUSES[updated.accountStatus].label}".`,
    )
  }

  const isEmpty = !isLoading && !error && items.length === 0

  return (
    <>
      <ManagementPageHeader
        title="Người dùng"
        description="Quản lý tài khoản, vai trò và trạng thái của thành viên câu lạc bộ."
        actions={
          data && (
            <span className="rounded-full bg-surface-container px-3.5 py-1.5 text-label-md font-semibold text-on-surface-variant">
              {total} tài khoản
            </span>
          )
        }
      />

      <UserFilters
        search={search}
        onSearchChange={handleSearch}
        values={filters.values}
        onChange={filters.set}
        canReset={filters.isFiltered || search !== ''}
        onReset={handleReset}
        onRefresh={reload}
        isFetching={isFetching}
      />

      <div className="w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        {error ? (
          <div className="p-6">
            <DataLoadError onRetry={reload} />
          </div>
        ) : isEmpty ? (
          <div className="p-6">
            <EmptyState
              icon={SearchX}
              title="Không tìm thấy người dùng"
              description="Không có tài khoản nào khớp với bộ lọc hoặc từ khóa hiện tại."
              action={
                <Button variant="soft" size="cta" onClick={handleReset}>
                  Đặt lại bộ lọc
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <UsersTable
              items={items}
              isLoading={isLoading}
              isFetching={isFetching}
              isSelf={isSelf}
              onView={handleViewDetails}
              onChangeRole={setRoleUser}
              onChangeStatus={setStatusUser}
            />
            <DataTablePagination
              page={page}
              pageSize={size}
              total={total}
              pageSizes={PAGE_SIZES}
              noun="tài khoản"
              onPageChange={(next) => filters.set({ page: next })}
              onPageSizeChange={(next) => filters.set({ size: next })}
            />
          </>
        )}
      </div>

      <UserDetailDrawer
        open={detailOpen}
        user={detailUser}
        isSelf={detailUser ? isSelf(detailUser) : false}
        loading={detailLoading}
        error={detailError}
        onRetry={handleRetryDetails}
        onClose={handleCloseDetails}
        onChangeRole={setRoleUser}
        onChangeStatus={setStatusUser}
      />
      <ChangeRoleDialog user={roleUser} onSubmit={submitRole} onClose={() => setRoleUser(null)} />
      <ChangeStatusDialog user={statusUser} onSubmit={submitStatus} onClose={() => setStatusUser(null)} />
    </>
  )
}

export default UsersPage