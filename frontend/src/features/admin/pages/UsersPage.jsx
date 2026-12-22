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

import useAdminUsers from '@/features/admin/hooks/useAdminUsers'
import useUserAuditHistory from '@/features/admin/hooks/useUserAuditHistory'
import useUrlFilters from '@/shared/hooks/useUrlFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZES,
  ROLES,
  ROLE_VALUES,
  STATUSES,
  STATUS_VALUES,
  VERIFIED_FILTERS,
} from '@/features/admin/lib/admin'

import useAuthStore from '@/features/auth/stores/auth.store'
import { toast } from '@/shared/stores/toast.store'

const DEFAULTS = {
  role: 'ALL',
  accountStatus: 'ALL',
  verified: 'ALL',
  page: 1,
  size: DEFAULT_PAGE_SIZE,
}

const ALLOWED = {
  role: ['ALL', ...ROLE_VALUES],
  accountStatus: ['ALL', ...STATUS_VALUES],
  verified: VERIFIED_FILTERS.map((item) => item.value),
  size: PAGE_SIZES,
}

function UsersPage() {
  const [detailOpen, setDetailOpen] = useState(false)
  const currentUser = useAuthStore((state) => state.user)

  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const { role, accountStatus, verified, page, size } = filters.values

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)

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

  const users = useAdminUsers(params)

  const detailHistory = useUserAuditHistory(users.detailUser)

  const lastPage = Math.max(1, Math.ceil(users.total / size))

  // Đang ở trang không còn dữ liệu thì lùi về trang cuối.
  useEffect(() => {
    if (
      users.data &&
      users.items.length === 0 &&
      users.total > 0 &&
      page > lastPage
    ) {
      filters.set({ page: lastPage })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users.data, page, lastPage])

  const isSelf = (user) =>
    String(user.id) === String(currentUser?.id) ||
    Boolean(currentUser?.email && user.email === currentUser.email)

  function handleSearch(value) {
    setSearch(value)

    if (page !== 1) {
      filters.set({ page: 1 })
    }
  }

  function handleReset() {
    setSearch('')
    filters.reset()
  }

  function afterUpdate(message) {
    toast.success('Cập nhật thành công', message)
  }

  function handleViewDetails(user) {
    setDetailOpen(true)
    users.openDetails(user.id)
  }

  function handleCloseDetails() {
    setDetailOpen(false)
    users.closeDetails()
  }

  async function submitRole(nextRole) {
    const updated = await users.changeRole(roleUser.id, nextRole)

    setRoleUser(null)

    afterUpdate(
      `${updated.displayName} hiện có vai trò ${ROLES[updated.role].label}.`,
    )
  }

  async function submitStatus(values) {
    const updated = await users.changeStatus(statusUser.id, values)

    setStatusUser(null)

    afterUpdate(
      values.accountStatus === 'ANONYMIZED'
        ? 'Đã ẩn danh tài khoản.'
        : `Tài khoản ${updated.displayName} chuyển sang "${STATUSES[updated.accountStatus].label}".`,
    )
  }

  const isEmpty =
    !users.isLoading &&
    !users.error &&
    users.items.length === 0

  return (
    <>
      <ManagementPageHeader
        title="Người dùng"
        description="Quản lý tài khoản, vai trò và trạng thái của thành viên câu lạc bộ."
        actions={
          users.data && (
            <span className="rounded-full bg-surface-container px-3.5 py-1.5 text-label-md font-semibold text-on-surface-variant">
              {users.total} tài khoản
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
        onRefresh={users.reload}
        isFetching={users.isFetching}
      />

      <div className="w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        {users.error ? (
          <div className="p-6">
            <DataLoadError
              onRetry={users.reload}
              message={getErrorMessage(
                users.error,
                'Không thể tải danh sách người dùng.',
              )}
            />  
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
              items={users.items}
              isLoading={users.isLoading}
              isFetching={users.isFetching}
              isSelf={isSelf}
              onView={handleViewDetails}
              onChangeRole={setRoleUser}
              onChangeStatus={setStatusUser}
            />

            <DataTablePagination
              page={page}
              pageSize={size}
              total={users.total}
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
        user={users.detailUser}
        isSelf={users.detailUser ? isSelf(users.detailUser) : false}
        loading={users.detailLoading}
        error={users.detailError}
        history={detailHistory}
        onRetry={users.retryDetails}
        onClose={handleCloseDetails}
        onChangeRole={setRoleUser}
        onChangeStatus={setStatusUser}
      />

      <ChangeRoleDialog
        user={roleUser}
        onSubmit={submitRole}
        onClose={() => setRoleUser(null)}
      />

      <ChangeStatusDialog
        user={statusUser}
        onSubmit={submitStatus}
        onClose={() => setStatusUser(null)}
      />
    </>
  )
}

export default UsersPage
