import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  FileText,
  UserRound,
  SearchX
} from 'lucide-react'

import ConfirmDialog from '@/shared/components/common/ConfirmDialog'

import { toast } from '@/shared/stores/toast.store'

import {
  formatCurrency,
} from '@/features/finance/lib/finance'

import useConfirmCashPayment from '@/features/manager/hooks/useConfirmCashPayment'

import CampaignMembersFilters from '@/features/finance/components/campign/CampaignMembersFilters'
import CampaignMembersTable from '@/features/finance/components/campign/CampaignMembersTable'
import useCampaignMembers, {
  CAMPAIGN_MEMBER_PAGE_SIZES,
} from '@/features/finance/hooks/useCampaignMembers'

import DataTablePagination from '@/shared/components/common/DataTablePagination'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'

import useManagerCampaignDetail from '@/features/manager/hooks/useManagerCampaignDetail'
import useAuthStore from '@/features/auth/stores/auth.store'

import {
  CAMPAIGN_STATUS,
  CAMPAIGN_TYPE,
  formatDate,
  getCampaignPeriod,
} from '@/features/finance/lib/finance'

import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { ROUTES } from '@/routes/paths'

function ManagerCampaignDetailPage() {
  const { campaignId } = useParams()

  const [selectedPayment, setSelectedPayment] = useState(null)

  const {
    confirmCash,
    isConfirming,
  } = useConfirmCashPayment(campaignId)

  const members = useCampaignMembers(campaignId)

  const isMembersEmpty =
    !members.isLoading &&
    !members.error &&
    members.items.length === 0
  
  const currentUser = useAuthStore((state) => state.user)

  function isSelf(member) {
    return String(member.memberId) === String(currentUser?.id)
  }

  const query = useManagerCampaignDetail(campaignId)

  const campaign = query.data

  if (query.isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-8 w-1/2 animate-pulse rounded bg-surface-container" />
        <div className="h-48 animate-pulse rounded-xl bg-surface-container-low" />
      </div>
    )
  }

  if (query.error) {
    return (
      <DataLoadError
        onRetry={query.refetch}
        message={getErrorMessage(
          query.error,
          'Không thể tải thông tin đợt đóng góp.',
        )}
      />
    )
  }

  if (!campaign) {
    return (
      <EmptyState
        icon={FileText}
        title="Không tìm thấy đợt đóng góp"
        description="Đợt đóng góp không tồn tại hoặc đã bị xóa."
      />
    )
  }

  const status = CAMPAIGN_STATUS[campaign.status]

  async function handleConfirmCash() {
    if (!selectedPayment?.paymentId) return

    try {
      await confirmCash(selectedPayment.paymentId)

      toast.success(
        'Xác nhận thanh toán thành công',
        `Đã xác nhận khoản đóng góp của ${selectedPayment.displayName}.`,
      )

      setSelectedPayment(null)
    } catch (error) {
      toast.error(
        'Không thể xác nhận thanh toán',
        getErrorMessage(
          error,
          'Giao dịch không hợp lệ hoặc đã được xử lý. Vui lòng tải lại danh sách.',
        ),
      )
    }
  }

  return (
    <>
      <ManagementPageHeader
        sectionLabel="Quản lý tài chính"
        title="Chi tiết đợt đóng góp"
        description="Thông tin chi tiết về đợt đóng góp của câu lạc bộ."
        actions={
          <Link
            to={ROUTES.MANAGER_FINANCE}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-surface-dim bg-white px-4 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low"
          >
            <ArrowLeft size={16} />
            Quay lại
          </Link>
        }
      />

      <article className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        <div className="border-b border-surface-dim/60 bg-surface-container-low p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-secondary-fixed px-2.5 py-1 text-xs font-semibold text-secondary">
              {CAMPAIGN_TYPE[campaign.campaignType] ?? 'Đóng góp'}
            </span>

            {status && (
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
              >
                {status.label}
              </span>
            )}
          </div>

          <h2 className="mt-4 text-2xl font-bold tracking-tight text-on-surface">
            {campaign.name}
          </h2>

          {campaign.campaignType === 'MONTHLY' && (
            <p className="mt-2 text-sm font-medium text-on-surface-variant">
              {getCampaignPeriod(campaign)}
            </p>
          )}
        </div>

        <div className="space-y-7 p-5 sm:p-7">
          <section>
            <h3 className="flex items-center gap-2 font-bold text-on-surface">
              <FileText size={18} className="text-primary" />
              Mô tả
            </h3>

            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-on-surface-variant">
              {campaign.description || 'Chưa có mô tả.'}
            </p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-surface-container-low p-4">
              <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                <CalendarDays size={17} />
                Thời gian bắt đầu
              </div>

              <p className="mt-2 font-semibold text-on-surface">
                {formatDate(campaign.startAt)}
              </p>
            </div>

            <div className="rounded-lg bg-surface-container-low p-4">
              <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                <CalendarRange size={17} />
                Thời gian kết thúc dự kiến
              </div>

              <p className="mt-2 font-semibold text-on-surface">
                {campaign.endAt
                  ? formatDate(campaign.endAt)
                  : 'Không giới hạn'}
              </p>
            </div>
          </section>

          <section className="border-t border-surface-dim/60 pt-5">
            <h3 className="flex items-center gap-2 font-bold text-on-surface">
              <UserRound size={18} className="text-primary" />
              Thông tin người tạo
            </h3>

            <div className="mt-3 flex items-center gap-3">
              {campaign.createdBy?.avatarUrl ? (
                <img
                  src={campaign.createdBy.avatarUrl}
                  alt=""
                  className="size-11 rounded-full object-cover"
                />
              ) : (
                <div className="flex size-11 items-center justify-center rounded-full bg-surface-container text-on-surface-variant">
                  <UserRound size={20} />
                </div>
              )}

              <div>
                <p className="font-semibold text-on-surface">
                  {campaign.createdBy?.displayName ?? 'Chưa cập nhật'}
                </p>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Người tạo đợt đóng góp
                </p>
              </div>
            </div>
          </section>

          <section className="grid gap-3 border-t border-surface-dim/60 pt-5 text-sm sm:grid-cols-2">
            <div>
              <p className="text-on-surface-variant">Ngày tạo</p>
              <p className="mt-1 font-semibold text-on-surface">
                {formatDate(campaign.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-on-surface-variant">Cập nhật lần cuối</p>
              <p className="mt-1 font-semibold text-on-surface">
                {formatDate(campaign.updatedAt)}
              </p>
            </div>
          </section>

          <section className="mt-8">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-on-surface">
                Danh sách thành viên đóng góp
              </h2>
              <p className="mt-1 text-sm text-on-surface-variant">
                Theo dõi tình trạng đóng góp của từng thành viên trong đợt này.
              </p>
            </div>

            <CampaignMembersFilters
              search={members.keyword}
              onSearchChange={members.setKeyword}
              status={members.status}
              onStatusChange={members.setStatus}
              canReset={
                members.keyword !== '' || members.status !== 'ALL'
              }
              onReset={members.resetFilters}
              onRefresh={members.reload}
              isFetching={members.isFetching}
            />

            <div className="w-full min-w-0 overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
              {members.error ? (
                <div className="p-6">
                  <DataLoadError onRetry={members.reload} />
                </div>
              ) : isMembersEmpty ? (
                <div className="p-6">
                  <EmptyState
                    icon={SearchX}
                    title={
                      members.keyword.trim() || members.status !== 'ALL'
                        ? 'Không tìm thấy thành viên'
                        : 'Chưa có thành viên đóng góp'
                    }
                    description="Không có thành viên nào phù hợp với bộ lọc hiện tại."
                  />
                </div>
              ) : (
                <>
                  <CampaignMembersTable
                    items={members.items}
                    isLoading={members.isLoading}
                    isFetching={members.isFetching}
                    isSelf={isSelf}
                    onConfirmCash={setSelectedPayment}
                    isConfirming={isConfirming}
                  />

                  <DataTablePagination
                    page={members.page}
                    pageSize={members.size}
                    total={members.total}
                    pageSizes={CAMPAIGN_MEMBER_PAGE_SIZES}
                    noun="thành viên"
                    onPageChange={members.changePage}
                    onPageSizeChange={members.changePageSize}
                  />
                </>
              )}
            </div>
          </section>
        </div>
      </article>

      <ConfirmDialog
        open={Boolean(selectedPayment)}
        onOpenChange={(open) => {
          if (!open && !isConfirming) {
            setSelectedPayment(null)
          }
        }}
        title="Xác nhận thanh toán tiền mặt?"
        description={
          <>
            Bạn xác nhận đã nhận đủ tiền mặt từ thành viên{' '}
            <strong>{selectedPayment?.displayName}</strong>?

            <p className="mt-3">
              Số tiền:{' '}
              <strong className="text-primary">
                {selectedPayment?.amount != null
                  ? formatCurrency(selectedPayment.amount)
                  : '—'}
              </strong>
            </p>

            <p className="mt-2">
              Sau khi xác nhận, khoản đóng góp sẽ chuyển sang trạng thái
              đã thanh toán. Thao tác này không thể thực hiện lại.
            </p>
          </>
        }
        confirmLabel="Xác nhận đã nhận tiền"
        isLoading={isConfirming}
        onConfirm={handleConfirmCash}
      />

    </>
  )
}

export default ManagerCampaignDetailPage