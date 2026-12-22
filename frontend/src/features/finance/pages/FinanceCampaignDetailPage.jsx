import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  Clock3,
  FileText,
  SearchX,
  HandCoins,
} from 'lucide-react'
import { Button } from '@/shared/components/ui/button'

import CampaignMembersFilters from '@/features/finance/components/campign/CampaignMembersFilters'
import CampaignMembersTable from '@/features/finance/components/campign/CampaignMembersTable'
import useCampaignMembers, {
  CAMPAIGN_MEMBER_PAGE_SIZES,
} from '@/features/finance/hooks/useCampaignMembers'

import DataTablePagination from '@/shared/components/common/DataTablePagination'

import CreateContributionDialog from '@/features/finance/components/contribution/CreateContributionDialog'

import useCreateContribution from '@/features/finance/hooks/useCreateContribution'
import useAuthStore from '@/features/auth/stores/auth.store'
import useMemberCampaignDetail from '@/features/finance/hooks/useMemberCampaignDetail'

import {
  CAMPAIGN_STATUS,
  CAMPAIGN_TYPE,
  formatDate,
  getCampaignPeriod,
} from '@/features/finance/lib/finance'

import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'

import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { ROUTES } from '@/routes/paths'

function CampaignDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-8 w-2/3 rounded bg-surface-container" />
      <div className="h-4 w-1/3 rounded bg-surface-container-low" />
      <div className="h-40 rounded-xl bg-surface-container-low" />
    </div>
  )
}

function FinanceCampaignDetailPage() {
  const { campaignId } = useParams()

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  const {
    createContribution,
    isCreating,
  } = useCreateContribution(campaignId)

  const members = useCampaignMembers(campaignId)

  const currentUser = useAuthStore((state) => state.user)

  function isSelf(member) {
    return String(member.memberId) === String(currentUser?.id)
  }

  const campaignQuery = useMemberCampaignDetail(campaignId)

  const campaign = campaignQuery.data

  if (campaignQuery.isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <CampaignDetailSkeleton />
      </main>
    )
  }

  if (campaignQuery.error) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <DataLoadError
          onRetry={campaignQuery.refetch}
          message={getErrorMessage(
            campaignQuery.error,
            'Không thể tải thông tin đợt đóng góp.',
          )}
        />
      </main>
    )
  }

  if (!campaign) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <EmptyState
          icon={FileText}
          title="Không tìm thấy đợt đóng góp"
          description="Đợt đóng góp không tồn tại hoặc bạn không có quyền xem."
        />
      </main>
    )
  }

  const status = CAMPAIGN_STATUS[campaign.status]

  function handleMemberSearch(value) {
    members.setKeyword(value)
  }

  function handleMemberReset() {
    members.resetFilters()
  }

  const isMembersEmpty =
    !members.isLoading &&
    !members.error &&
    members.items.length === 0

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to={ROUTES.FINANCE}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-on-surface-variant transition hover:text-primary"
      >
        <ArrowLeft size={17} />
        Quay lại tài chính CLB
      </Link>

      <article className="overflow-hidden rounded-2xl border border-surface-dim/70 bg-white shadow-sm">
        
        <div className="border-b border-surface-dim/60 bg-surface-container-low p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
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

            {campaign.status === 'ACTIVE' && (
              <Button
                size="cta"
                onClick={() => setIsCreateDialogOpen(true)}
              >
                <HandCoins size={18} />
                Đóng góp ngay
              </Button>
            )}
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
            {campaign.name}
          </h1>

          {campaign.campaignType === 'MONTHLY' && (
            <p className="mt-2 text-sm font-medium text-on-surface-variant">
              {getCampaignPeriod(campaign)}
            </p>
          )}
        </div>

        <div className="space-y-7 p-6 sm:p-8">
          <section>
            <h2 className="flex items-center gap-2 font-bold text-on-surface">
              <FileText size={18} className="text-primary" />
              Mô tả đợt đóng góp
            </h2>

            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-on-surface-variant">
              {campaign.description || 'Đợt đóng góp này chưa có mô tả.'}
            </p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-surface-container-low p-4">
              <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                <CalendarDays size={17} />
                Thời gian bắt đầu
              </div>

              <p className="mt-2 font-semibold text-on-surface">
                {formatDate(campaign.startAt)}
              </p>
            </div>

            <div className="rounded-xl bg-surface-container-low p-4">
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
            <h2 className="flex items-center gap-2 font-bold text-on-surface">
              <Clock3 size={18} className="text-primary" />
              Thông tin quản lý
            </h2>

            <div className="mt-3 space-y-2 text-sm text-on-surface-variant">
              <p>
                Người tạo:{' '}
                <span className="font-semibold text-on-surface">
                  {campaign.createdBy?.displayName ?? 'Chưa cập nhật'}
                </span>
              </p>

              <p>
                Ngày tạo:{' '}
                <span className="font-semibold text-on-surface">
                  {formatDate(campaign.createdAt)}
                </span>
              </p>
            </div>
          </section>

          <section className="mt-8">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-on-surface">
                Danh sách thành viên đóng góp
              </h2>
              <p className="mt-1 text-sm text-on-surface-variant">
                Theo dõi trạng thái đóng góp của các thành viên trong đợt này.
              </p>
            </div>

            <CampaignMembersFilters
              search={members.keyword}
              onSearchChange={handleMemberSearch}
              status={members.status}
              onStatusChange={members.setStatus}
              canReset={
                members.keyword !== '' || members.status !== 'ALL'
              }
              onReset={handleMemberReset}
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

        <CreateContributionDialog
          campaign={campaign}
          open={isCreateDialogOpen}
          onOpenChange={setIsCreateDialogOpen}
          onSubmit={createContribution}
          isSubmitting={isCreating}
        />
      </article>
    </main>
  )
}

export default FinanceCampaignDetailPage