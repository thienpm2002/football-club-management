import { useEffect, useState } from 'react'
import {
  CalendarDays,
  SearchX,
  Users,
  UserPlus,
} from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import ManagementStatCard from '@/shared/components/management/ManagementStatCard'
import DataLoadError from '@/shared/components/common/DataLoadError'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import EmptyState from '@/shared/components/common/EmptyState'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'

import ManagerMembersFilters from '@/features/manager/components/members/ManagerMembersFilters'
import ManagerMembersTable from '@/features/manager/components/members/ManagerMembersTable'
import ManagerMemberDetailDrawer from '@/features/manager/components/members/ManagerMemberDetailDrawer'

import useManagerMembers from '@/features/manager/hooks/useManagerMembers'
import useUrlFilters from '@/shared/hooks/useUrlFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

import useAuthStore from '@/features/auth/stores/auth.store'
import { toast } from '@/shared/stores/toast.store'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

const PAGE_SIZES = [10, 20, 50]

const DEFAULTS = {
  page: 1,
  size: 10,
}

const ALLOWED = {
  size: PAGE_SIZES,
}

function ManagerMembersPage() {
  const currentUser = useAuthStore((state) => state.user)

  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const { page, size } = filters.values
  const setFilters = filters.set

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)

  const [detailOpen, setDetailOpen] = useState(false)
  const [memberToRemove, setMemberToRemove] = useState(null)
  const [isRemoving, setIsRemoving] = useState(false)

  const members = useManagerMembers({
    keyword: debouncedSearch,
    page,
    size,
  })

  const lastPage = Math.max(1, Math.ceil(members.total / size))

  // Nếu xóa thành viên cuối cùng ở trang hiện tại,
  // chuyển về trang cuối còn dữ liệu.
  useEffect(() => {
    if (
      members.data &&
      members.items.length === 0 &&
      members.total > 0 &&
      page > lastPage
    ) {
      setFilters({ page: lastPage })
    }
    
  }, [
    members.data,
    members.items.length,
    members.total,
    page,
    lastPage,
    setFilters,
  ])

  function isSelf(member) {
    return String(member.userId) === String(currentUser?.id)
  }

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

  function handleRefresh() {
    members.reload()
    members.reloadSummary()
  }

  function handleViewDetails(member) {
    setDetailOpen(true)
    members.openDetails(member.membershipId)
  }

  function handleCloseDetails() {
    setDetailOpen(false)
    members.closeDetails()
  }

  async function handleRemoveMember() {
    if (!memberToRemove || isRemoving) return

    setIsRemoving(true)

    try {
      await members.remove(memberToRemove.membershipId)

      toast.success(
        'Đã cho thành viên rời CLB',
        `${memberToRemove.displayName} không còn là thành viên chính thức của CLB.`,
      )

      setMemberToRemove(null)
    } catch (error) {
      toast.error(
        'Không thể thực hiện thao tác',
        getErrorMessage(error, 'Đã xảy ra lỗi. Vui lòng thử lại.'),
      )
    } finally {
      setIsRemoving(false)
    }
  }

  const isEmpty =
    !members.isLoading &&
    !members.error &&
    members.items.length === 0

  const summary = members.summary

  return (
    <>
      <ManagementPageHeader
        sectionLabel="Quản lý CLB"
        title="Quản lý thành viên"
        description="Theo dõi và quản lý danh sách thành viên chính thức của CLB Bóng Đá Phú Mỹ."
      />

      {/* Thống kê */}
      {members.summaryError ? (
        <div className="mb-6">
          <DataLoadError onRetry={members.reloadSummary} />
        </div>
      ) : (
        <section
          aria-label="Thống kê thành viên"
          className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <ManagementStatCard
            icon={Users}
            label="Tổng thành viên"
            value={summary?.totalActiveMembers}
            caption="Thành viên đang hoạt động"
            tone="primary"
            isLoading={members.summaryLoading}
          />

          <ManagementStatCard
            icon={CalendarDays}
            label="Gia nhập 30 ngày qua"
            value={summary?.joinedLast30Days}
            caption="Thành viên mới trong 30 ngày"
            tone="secondary"
            isLoading={members.summaryLoading}
          />

          <ManagementStatCard
            icon={UserPlus}
            label="Gia nhập 7 ngày qua"
            value={summary?.joinedLast7Days}
            caption="Thành viên mới trong 7 ngày"
            tone="warning"
            isLoading={members.summaryLoading}
          />
        </section>
      )}

      {/* Tìm kiếm */}
      <ManagerMembersFilters
        search={search}
        onSearchChange={handleSearch}
        canReset={search !== ''}
        onReset={handleReset}
        onRefresh={handleRefresh}
        isFetching={
          members.isFetching || members.summaryFetching
        }
      />

      {/* Danh sách */}
      <div className="w-full min-w-0 overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        {members.error ? (
          <div className="p-6">
            <DataLoadError onRetry={members.reload} />
          </div>
        ) : isEmpty ? (
          <div className="p-6">
            <EmptyState
              icon={SearchX}
              title={
                search.trim()
                  ? 'Không tìm thấy thành viên'
                  : 'Chưa có thành viên'
              }
              description={
                search.trim()
                  ? 'Không có thành viên nào khớp với từ khóa tìm kiếm.'
                  : 'Danh sách thành viên chính thức của CLB hiện chưa có dữ liệu.'
              }
              action={
                search.trim() ? (
                  <Button
                    type="button"
                    variant="soft"
                    size="cta"
                    onClick={handleReset}
                  >
                    Đặt lại tìm kiếm
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          <>
            <ManagerMembersTable
              items={members.items}
              isLoading={members.isLoading}
              isFetching={members.isFetching}
              isSelf={isSelf}
              onView={handleViewDetails}
              onRemove={setMemberToRemove}
            />

            <DataTablePagination
              page={page}
              pageSize={size}
              total={members.total}
              pageSizes={PAGE_SIZES}
              noun="thành viên"
              onPageChange={(next) => filters.set({ page: next })}
              onPageSizeChange={(next) => filters.set({ size: next })}
            />
          </>
        )}
      </div>

      {/* Chi tiết thành viên */}
      <ManagerMemberDetailDrawer
        open={detailOpen}
        member={members.detailMember}
        loading={members.detailLoading}
        error={members.detailError}
        onRetry={members.retryDetails}
        onClose={handleCloseDetails}
      />

      {/* Xác nhận cho thành viên rời CLB */}
      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => {
          if (!isRemoving && !open) {
            setMemberToRemove(null)
          }
        }}
        title="Xác nhận cho thành viên rời CLB"
        description={
          memberToRemove
            ? `Bạn có chắc chắn muốn cho ${memberToRemove.displayName} rời CLB không? Thành viên này sẽ không còn quyền truy cập các chức năng dành riêng cho thành viên CLB.`
            : ''
        }
        confirmLabel="Cho rời CLB"
        cancelLabel="Hủy"
        destructive
        isLoading={isRemoving}
        onConfirm={handleRemoveMember}
      />
    </>
  )
}

export default ManagerMembersPage
