import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  SearchX,
} from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import ManagementStatCard from '@/shared/components/management/ManagementStatCard'
import DataLoadError from '@/shared/components/common/DataLoadError'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import EmptyState from '@/shared/components/common/EmptyState'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'

import MembershipRequestFilters from '@/features/manager/components/membershipRequests/MembershipRequestFilters'
import MembershipRequestsTable from '@/features/manager/components/membershipRequests/MembershipRequestsTable'
import MembershipRequestDetailModal from '@/features/manager/components/membershipRequests/MembershipRequestDetailModal'
import RejectMembershipRequestDialog from '@/features/manager/components/membershipRequests/RejectMembershipRequestDialog'

import useManagerMembershipRequests from '@/features/manager/hooks/useManagerMembershipRequests'
import useUrlFilters from '@/shared/hooks/useUrlFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

import { toast } from '@/shared/stores/toast.store'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

const PAGE_SIZES = [10, 20, 50]

const DEFAULTS = {
  status: 'ALL',
  page: 1,
  size: 10,
}

const ALLOWED = {
  status: ['ALL', 'PENDING', 'APPROVED', 'REJECTED'],
  size: PAGE_SIZES,
}

function MembershipRequestsPage() {
  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const { status, page, size } = filters.values
  const setFilters = filters.set

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)

  const [selectedRequest, setSelectedRequest] = useState(null)
  const [isRejectOpen, setIsRejectOpen] = useState(false)
  const [isApproveOpen, setIsApproveOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  const requests = useManagerMembershipRequests({
    keyword: debouncedSearch,
    status,
    page,
    size,
  })

  const lastPage = Math.max(1, Math.ceil(requests.total / size))

  // Nếu dữ liệu thay đổi khiến trang hiện tại không còn tồn tại,
  // tự động chuyển về trang cuối.
  useEffect(() => {
    if (
      requests.data &&
      requests.items.length === 0 &&
      requests.total > 0 &&
      page > lastPage
    ) {
      setFilters({ page: lastPage })
    }
   
  }, [
    requests.data,
    requests.items.length,
    requests.total,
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
    requests.reload()
    requests.reloadSummary()
  }

  function handleViewDetails(request) {
    setSelectedRequest(request)
    requests.openDetails(request.id)
  }

  function handleCloseDetails() {
    if (isProcessing) return

    setSelectedRequest(null)
    requests.closeDetails()
    setIsApproveOpen(false)
    setIsRejectOpen(false)
  }

  async function handleApprove() {
    if (!selectedRequest || isProcessing) return

    setIsProcessing(true)

    try {
      await requests.approve(selectedRequest.id)

      toast.success(
        'Đã chấp nhận yêu cầu',
        'Yêu cầu tham gia câu lạc bộ đã được duyệt thành công.',
      )

      setIsApproveOpen(false)
      setSelectedRequest(null)
      requests.closeDetails()
    } catch (error) {
      toast.error(
        'Không thể thực hiện thao tác',
        getErrorMessage(error, 'Đã xảy ra lỗi. Vui lòng thử lại.'),
      )
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleReject(reason) {
    if (!selectedRequest || isProcessing) return

    setIsProcessing(true)

    try {
      await requests.reject(selectedRequest.id, reason)

      toast.success(
        'Đã từ chối yêu cầu',
        'Yêu cầu tham gia câu lạc bộ đã được từ chối.',
      )

      setIsRejectOpen(false)
      setSelectedRequest(null)
      requests.closeDetails()
    } finally {
      setIsProcessing(false)
    }
  }

  const isEmpty =
    !requests.isLoading &&
    !requests.error &&
    requests.items.length === 0

  const summary = requests.summary

  return (
    <>
      <ManagementPageHeader
        sectionLabel="Quản lý CLB"
        title="Yêu cầu tham gia"
        description="Theo dõi, xem xét và xử lý các yêu cầu tham gia CLB Bóng Đá Phú Mỹ."
      />

      {/* Thống kê */}
      {requests.summaryError ? (
        <div className="mb-6">
          <DataLoadError onRetry={requests.reloadSummary} />
        </div>
      ) : (
        <section
          aria-label="Thống kê yêu cầu tham gia"
          className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <ManagementStatCard
            icon={ClipboardList}
            label="Tổng yêu cầu"
            value={summary?.totalMembershipRequests}
            caption="Tất cả yêu cầu đã gửi"
            tone="secondary"
            isLoading={requests.summaryLoading}
          />

          <ManagementStatCard
            icon={Clock3}
            label="Đang chờ xử lý"
            value={summary?.pendingMembershipRequests}
            caption="Yêu cầu chưa được xem xét"
            tone="warning"
            isLoading={requests.summaryLoading}
          />

          <ManagementStatCard
            icon={CheckCircle2}
            label="Đã xử lý"
            value={summary?.processMembershipRequests}
            caption="Đã chấp nhận hoặc từ chối"
            tone="primary"
            isLoading={requests.summaryLoading}
          />
        </section>
      )}

      {/* Bộ lọc */}
      <MembershipRequestFilters
        search={search}
        onSearchChange={handleSearch}
        status={status}
        onStatusChange={(value) => filters.set({ status: value })}
        canReset={filters.isFiltered || search !== ''}
        onReset={handleReset}
        onRefresh={handleRefresh}
        isFetching={requests.isFetching || requests.summaryFetching}
      />

      {/* Danh sách */}
      <div className="w-full min-w-0 overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        {requests.error ? (
          <div className="p-6">
            <DataLoadError onRetry={requests.reload} />
          </div>
        ) : isEmpty ? (
          <div className="p-6">
            <EmptyState
              icon={SearchX}
              title="Không tìm thấy yêu cầu"
              description="Không có yêu cầu tham gia nào khớp với từ khóa hoặc trạng thái hiện tại."
              action={
                <Button
                  type="button"
                  variant="soft"
                  size="cta"
                  onClick={handleReset}
                >
                  Đặt lại bộ lọc
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <MembershipRequestsTable
              items={requests.items}
              isLoading={requests.isLoading}
              isFetching={requests.isFetching}
              onView={handleViewDetails}
            />

            <DataTablePagination
              page={page}
              pageSize={size}
              total={requests.total}
              pageSizes={PAGE_SIZES}
              noun="yêu cầu"
              onPageChange={(next) => filters.set({ page: next })}
              onPageSizeChange={(next) => filters.set({ size: next })}
            />
          </>
        )}
      </div>

      {/* Chi tiết yêu cầu */}
      <MembershipRequestDetailModal
        open={Boolean(selectedRequest)}
        request={requests.detailRequest}
        loading={requests.detailLoading}
        error={requests.detailError}
        isProcessing={isProcessing}
        onRetry={requests.retryDetails}
        onClose={handleCloseDetails}
        onApprove={() => setIsApproveOpen(true)}
        onReject={() => setIsRejectOpen(true)}
      />

      {/* Xác nhận duyệt */}
      <ConfirmDialog
        open={isApproveOpen}
        onOpenChange={setIsApproveOpen}
        title="Chấp nhận yêu cầu tham gia?"
        description={
          selectedRequest
            ? `Bạn có chắc chắn muốn chấp nhận yêu cầu của ${selectedRequest.sender?.displayName ?? 'người dùng này'}? Người dùng sẽ được thêm vào danh sách thành viên CLB.`
            : ''
        }
        confirmLabel="Chấp nhận"
        isLoading={isProcessing}
        onConfirm={handleApprove}
      />

      {/* Nhập lý do từ chối */}
      <RejectMembershipRequestDialog
        open={isRejectOpen}
        onClose={() => setIsRejectOpen(false)}
        onSubmit={handleReject}
        isSubmitting={isProcessing}
      />
    </>
  )
}

export default MembershipRequestsPage