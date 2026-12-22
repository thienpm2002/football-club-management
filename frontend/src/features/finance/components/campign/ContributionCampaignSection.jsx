import { RefreshCw, RotateCcw, SearchX } from 'lucide-react'

import ContributionCampaignCard from './ContributionCampaignCard'

import SearchField from '@/shared/components/common/SearchField'
import SelectField from '@/shared/components/common/SelectField'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'

import {
  CAMPAIGN_PAGE_SIZES,
  useContributionCampaigns,
} from '@/features/finance/hooks/useContributionCampaigns'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function CampaignSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-surface-dim/60 bg-white p-5"
        >
          <div className="h-5 w-24 rounded bg-surface-container" />
          <div className="mt-5 h-5 w-3/4 rounded bg-surface-container" />
          <div className="mt-3 h-4 w-full rounded bg-surface-container-low" />
          <div className="mt-2 h-4 w-2/3 rounded bg-surface-container-low" />
          <div className="mt-6 h-8 w-28 rounded bg-surface-container" />
        </div>
      ))}
    </div>
  )
}

function ContributionCampaignSection() {
  const {
    campaigns,
    keyword,
    status,
    campaignType,
    page,
    size,
    totalElements,
    isLoading,
    isFetching,
    error,
    reload,
    setKeyword,
    setStatus,
    setCampaignType,
    changePage,
    changePageSize,
    resetFilters,
  } = useContributionCampaigns()

  const hasFilters =
    keyword.trim() !== '' ||
    status !== 'ALL' ||
    campaignType !== 'ALL'

  return (
    <section>
      <div className="mb-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-on-surface">
              Các đợt đóng góp
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Theo dõi các đợt đóng góp định kỳ và bổ sung của CLB.
            </p>
          </div>
        </div>
      </div>

      
      <div className="mb-5 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm">
        <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(220px,1fr)_180px_180px_auto]">
          <SearchField
            label="Tìm kiếm đợt đóng góp"
            placeholder="Tìm theo tên đợt đóng góp..."
            value={keyword}
            onChange={setKeyword}
          />

          <SelectField
            id="campaign-status"
            label="Trạng thái"
            hideLabel
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            options={[
              { value: 'ALL', label: 'Tất cả trạng thái' },
              { value: 'ACTIVE', label: 'Đang diễn ra' },
              { value: 'CLOSED', label: 'Đã kết thúc' },
              { value: 'CANCELLED', label: 'Đã hủy' },
            ]}
          />

          <SelectField
            id="campaign-type"
            label="Loại đợt đóng góp"
            hideLabel
            value={campaignType}
            onChange={(event) => setCampaignType(event.target.value)}
            options={[
              { value: 'ALL', label: 'Tất cả loại' },
              { value: 'MONTHLY', label: 'Định kỳ' },
              { value: 'SUPPLEMENTARY', label: 'Bổ sung' },
            ]}
          />

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="soft"
              size="lg"
              className="h-10"
              disabled={!hasFilters}
              onClick={resetFilters}
            >
              <RotateCcw />
              Đặt lại
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              className="size-10"
              aria-label="Làm mới danh sách"
              onClick={reload}
            >
              <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
            </Button>
          </div>
        </div>
      </div>


      {isLoading ? (
        <CampaignSkeleton />
      ) : error ? (
        <DataLoadError
          onRetry={reload}
          message={getErrorMessage(
            error,
            'Không thể tải danh sách đợt đóng góp.',
          )}
        />
      ) : campaigns.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={
            hasFilters
              ? 'Không tìm thấy đợt đóng góp'
              : 'Chưa có đợt đóng góp'
          }
          description={
            hasFilters
              ? 'Thử thay đổi từ khóa hoặc bộ lọc để tìm kết quả phù hợp.'
              : 'Các đợt đóng góp của CLB sẽ được hiển thị tại đây.'
          }
          action={
            hasFilters ? (
              <Button
                type="button"
                variant="soft"
                size="cta"
                onClick={resetFilters}
              >
                Xóa bộ lọc
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div
            className={`grid gap-4 md:grid-cols-2 ${
              isFetching ? 'opacity-60 transition-opacity' : ''
            }`}
          >
            {campaigns.map((campaign) => (
              <ContributionCampaignCard
                key={campaign.id}
                campaign={campaign}
              />
            ))}
          </div>

          <div className="mt-6">
            <DataTablePagination
              page={page}
              pageSize={size}
              total={totalElements}
              pageSizes={CAMPAIGN_PAGE_SIZES}
              noun="đợt đóng góp"
              onPageChange={changePage}
              onPageSizeChange={changePageSize}
            />
          </div>
        </>
      )}
    </section>
  )
}

export default ContributionCampaignSection
