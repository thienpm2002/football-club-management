import { useEffect, useState } from 'react'
import {
  CalendarDays,
  CalendarClock,
  History,
  SearchX,
} from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import ManagementStatCard from '@/shared/components/management/ManagementStatCard'
import DataLoadError from '@/shared/components/common/DataLoadError'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import EmptyState from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'

import ManagerMemberHistoryFilters from '@/features/manager/components/members/ManagerMemberHistoryFilters'
import ManagerMemberHistoryTable from '@/features/manager/components/members/ManagerMemberHistoryTable'
import ManagerMemberHistoryDetailDrawer from '@/features/manager/components/members/ManagerMemberHistoryDetailDrawer'

import useManagerMemberHistory from '@/features/manager/hooks/useManagerMemberHistory'
import useUrlFilters from '@/shared/hooks/useUrlFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

const PAGE_SIZES = [10, 20, 50]

const DEFAULTS = {
  page: 1,
  size: 10,
}

const ALLOWED = {
  size: PAGE_SIZES,
}

function ManagerMemberHistoryPage() {
  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const { page, size } = filters.values
  const setFilters = filters.set

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)

  const [detailOpen, setDetailOpen] = useState(false)

  const history = useManagerMemberHistory({
    keyword: debouncedSearch,
    page,
    size,
  })

  const lastPage = Math.max(
    1,
    Math.ceil(history.total / size),
  )

  // Nếu dữ liệu thay đổi khiến trang hiện tại không còn tồn tại,
  // chuyển về trang cuối còn dữ liệu.
  useEffect(() => {
    if (
      history.data &&
      history.items.length === 0 &&
      history.total > 0 &&
      page > lastPage
    ) {
      setFilters({ page: lastPage })
    }
    
  }, [
    history.data,
    history.items.length,
    history.total,
    page,
    lastPage,
    setFilters,
  ])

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
    history.reload()
    history.reloadSummary()
  }

  function handleViewDetails(member) {
    setDetailOpen(true)
    history.openDetails(member.membershipId)
  }

  function handleCloseDetails() {
    setDetailOpen(false)
    history.closeDetails()
  }

  const isEmpty =
    !history.isLoading &&
    !history.error &&
    history.items.length === 0

  const summary = history.summary

  return (
    <>
      <ManagementPageHeader
        sectionLabel="Quản lý CLB"
        title="Lịch sử thành viên"
        description="Theo dõi quá trình tham gia và lịch sử rời CLB của các thành viên."
      />

      {/* Thống kê */}
      {history.summaryError ? (
        <div className="mb-6">
          <DataLoadError onRetry={history.reloadSummary} />
        </div>
      ) : (
        <section
          aria-label="Thống kê lịch sử thành viên"
          className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <ManagementStatCard
            icon={History}
            label="Tổng lượt rời CLB"
            value={summary?.totalLeftMembers}
            caption="Tổng số lượt thành viên đã rời CLB"
            tone="primary"
            isLoading={history.summaryLoading}
          />

          <ManagementStatCard
            icon={CalendarDays}
            label="Rời CLB 30 ngày qua"
            value={summary?.leftLast30Days}
            caption="Số lượt rời CLB trong 30 ngày gần nhất"
            tone="secondary"
            isLoading={history.summaryLoading}
          />

          <ManagementStatCard
            icon={CalendarClock}
            label="Rời CLB 7 ngày qua"
            value={summary?.leftLast7Days}
            caption="Số lượt rời CLB trong 7 ngày gần nhất"
            tone="warning"
            isLoading={history.summaryLoading}
          />
        </section>
      )}

      {/* Tìm kiếm */}
      <ManagerMemberHistoryFilters
        search={search}
        onSearchChange={handleSearch}
        canReset={search !== ''}
        onReset={handleReset}
        onRefresh={handleRefresh}
        isFetching={
          history.isFetching || history.summaryFetching
        }
      />

      {/* Danh sách lịch sử */}
      <div className="w-full min-w-0 overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        {history.error ? (
          <div className="p-6">
            <DataLoadError onRetry={history.reload} />
          </div>
        ) : isEmpty ? (
          <div className="p-6">
            <EmptyState
              icon={SearchX}
              title={
                search.trim()
                  ? 'Không tìm thấy kết quả'
                  : 'Chưa có lịch sử thành viên'
              }
              description={
                search.trim()
                  ? 'Không có thành viên nào khớp với từ khóa tìm kiếm.'
                  : 'Hiện tại chưa có thành viên nào rời câu lạc bộ.'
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
            <ManagerMemberHistoryTable
              items={history.items}
              isLoading={history.isLoading}
              isFetching={history.isFetching}
              onView={handleViewDetails}
            />

            <DataTablePagination
              page={page}
              pageSize={size}
              total={history.total}
              pageSizes={PAGE_SIZES}
              noun="lượt thành viên"
              onPageChange={(next) =>
                filters.set({ page: next })
              }
              onPageSizeChange={(next) =>
                filters.set({ size: next })
              }
            />
          </>
        )}
      </div>

      {/* Chi tiết lịch sử */}
      <ManagerMemberHistoryDetailDrawer
        open={detailOpen}
        member={history.detailMember}
        loading={history.detailLoading}
        error={history.detailError}
        onRetry={history.retryDetails}
        onClose={handleCloseDetails}
      />
    </>
  )
}

export default ManagerMemberHistoryPage
