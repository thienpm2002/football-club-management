import { useEffect, useState } from 'react'
import {
  Plus,
  SearchX,
} from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import DataLoadError from '@/shared/components/common/DataLoadError'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import EmptyState from '@/shared/components/common/EmptyState'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'

import ManagerCampaignFilters from '@/features/manager/components/finance/ManagerCampaignFilters'
import ManagerCampaignTable from '@/features/manager/components/finance/ManagerCampaignTable'
import ManagerCampaignFormModal from '@/features/manager/components/finance/ManagerCampaignFormModal'
import ManagerCampaignCancelModal from '@/features/manager/components/finance/ManagerCampaignCancelModal'
import ManagerExpenseTable from '@/features/manager/components/finance/ManagerExpenseTable'
import FundBalanceCard from '@/features/finance/components/FundBalanceCard'
import OpeningBalanceSection from '@/features/finance/components/OpeningBalanceSection'

import useFinanceSummary from '@/features/finance/hooks/useFinanceSummary'
import useManagerCampaigns from '@/features/manager/hooks/useManagerCampaigns'

import useUrlFilters from '@/shared/hooks/useUrlFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

import { toast } from '@/shared/stores/toast.store'
import { getErrorMessage } from '@/shared/lib/errors/api-error'

const PAGE_SIZES = [10, 20, 50]

const DEFAULTS = {
  status: 'ALL',
  campaignType: 'ALL',
  page: 1,
  size: 10,
}

const ALLOWED = {
  status: ['ALL', 'DRAFT', 'ACTIVE', 'CLOSED', 'CANCELLED'],
  campaignType: ['ALL', 'MONTHLY', 'SUPPLEMENTARY'],
  size: PAGE_SIZES,
}

function ManagerFinancePage() {
  const filters = useUrlFilters(DEFAULTS, ALLOWED)

  const financeSummary = useFinanceSummary()

  const {
    status,
    campaignType,
    page,
    size,
  } = filters.values

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)

  const [formOpen, setFormOpen] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState(null)

  const [pendingAction, setPendingAction] = useState(null)
  const [cancelCampaign, setCancelCampaign] = useState(null)

  const [isProcessing, setIsProcessing] = useState(false)

  const campaigns = useManagerCampaigns({
    keyword: debouncedSearch,
    status,
    campaignType,
    page,
    size,
  })

  const lastPage = Math.max(
    1,
    Math.ceil(campaigns.total / size),
  )

  useEffect(() => {
    if (
      campaigns.data &&
      campaigns.items.length === 0 &&
      campaigns.total > 0 &&
      page > lastPage
    ) {
      filters.set({ page: lastPage })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    campaigns.data,
    campaigns.items.length,
    campaigns.total,
    page,
    lastPage,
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

  function handleCreate() {
    setEditingCampaign(null)
    setFormOpen(true)
  }

  function handleEdit(campaign) {
    setEditingCampaign(campaign)
    setFormOpen(true)
  }

  async function handleSaveCampaign(payload) {
    if (editingCampaign) {
      await campaigns.update({
        campaignId: editingCampaign.id,
        payload,
      })

      toast.success(
        'Đã cập nhật đợt đóng góp',
        'Thông tin đợt đóng góp đã được lưu.',
      )
    } else {
      await campaigns.create(payload)

      toast.success(
        'Đã tạo đợt đóng góp',
        'Đợt đóng góp mới đã được tạo ở trạng thái bản nháp.',
      )
    }

    setEditingCampaign(null)
  }

  function handleCloseForm(open) {
    setFormOpen(open)

    if (!open) {
      setEditingCampaign(null)
    }
  }

  async function handleConfirmStatusAction() {
    if (!pendingAction || isProcessing) return

    const { type, campaign } = pendingAction

    setIsProcessing(true)

    try {
      if (type === 'activate') {
        await campaigns.activate(campaign.id)

        toast.success(
          'Đã kích hoạt đợt đóng góp',
          `${campaign.name} hiện đã mở cho thành viên.`,
        )
      }

      if (type === 'close') {
        await campaigns.close(campaign.id)

        toast.success(
          'Đã đóng đợt đóng góp',
          `${campaign.name} đã kết thúc.`,
        )
      }

      setPendingAction(null)
    } catch (error) {
      toast.error(
        'Không thể thực hiện thao tác',
        getErrorMessage(error, 'Vui lòng thử lại sau.'),
      )
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleCancelCampaign(reason) {
    if (!cancelCampaign) return

    await campaigns.cancel({
      campaignId: cancelCampaign.id,
      reason,
    })

    toast.success(
      'Đã hủy đợt đóng góp',
      `${cancelCampaign.name} đã được hủy.`,
    )

    setCancelCampaign(null)
  }

  const hasFilters =
    filters.isFiltered || search.trim() !== ''

  return (
    <>
      <ManagementPageHeader
        sectionLabel="Quản lý CLB"
        title="Quản lý tài chính"
        description="Theo dõi quỹ và quản lý các hoạt động thu – chi của CLB Bóng Đá Phú Mỹ."
        actions={
          <Button
            type="button"
            size="cta"
            onClick={handleCreate}
          >
            <Plus />
            Tạo đợt đóng góp
          </Button>
        }
      />

      {/* Số dư quỹ */}
      <div className="mb-6 space-y-5">
        <FundBalanceCard
          summary={financeSummary.summary}
          isLoading={financeSummary.isLoading}
          error={financeSummary.error}
          onRetry={financeSummary.reload}
        />

        <OpeningBalanceSection />
      </div>

      {/* Đợt đóng góp */}
      <section className="mb-7 overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        <div className="p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-on-surface">
              Các đợt đóng góp
            </h2>

            <p className="mt-1 text-sm text-on-surface-variant">
              Tạo, theo dõi và quản lý trạng thái các đợt đóng góp của thành viên.
            </p>
          </div>

          <ManagerCampaignFilters
            search={search}
            onSearchChange={handleSearch}
            status={status}
            onStatusChange={(value) =>
              filters.set({ status: value })
            }
            campaignType={campaignType}
            onCampaignTypeChange={(value) =>
              filters.set({ campaignType: value })
            }
            canReset={hasFilters}
            onReset={handleReset}
            onRefresh={campaigns.reload}
            isFetching={campaigns.isFetching}
          />
        </div>

        {campaigns.error ? (
          <div className="p-6">
            <DataLoadError
              onRetry={campaigns.reload}
              message={getErrorMessage(
                campaigns.error,
                'Không thể tải danh sách đợt đóng góp.',
              )}
            />
          </div>
        ) : campaigns.items.length === 0 && !campaigns.isLoading ? (
          <div className="px-5 pb-6">
            <EmptyState
              icon={SearchX}
              title={
                hasFilters
                  ? 'Không tìm thấy đợt đóng góp'
                  : 'Chưa có đợt đóng góp'
              }
              description={
                hasFilters
                  ? 'Không có đợt đóng góp nào phù hợp với bộ lọc hiện tại.'
                  : 'Tạo đợt đóng góp đầu tiên để bắt đầu quản lý quỹ CLB.'
              }
              action={
                hasFilters ? (
                  <Button
                    type="button"
                    variant="soft"
                    size="cta"
                    onClick={handleReset}
                  >
                    Đặt lại bộ lọc
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="cta"
                    onClick={handleCreate}
                  >
                    <Plus />
                    Tạo đợt đóng góp
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            <ManagerCampaignTable
              items={campaigns.items}
              isLoading={campaigns.isLoading}
              isFetching={campaigns.isFetching}
              onEdit={handleEdit}
              onActivate={(campaign) =>
                setPendingAction({ type: 'activate', campaign })
              }
              onClose={(campaign) =>
                setPendingAction({ type: 'close', campaign })
              }
              onCancel={setCancelCampaign}
            />

            <DataTablePagination
              page={page}
              pageSize={size}
              total={campaigns.total}
              pageSizes={PAGE_SIZES}
              noun="đợt đóng góp"
              onPageChange={(nextPage) =>
                filters.set({ page: nextPage })
              }
              onPageSizeChange={(nextSize) =>
                filters.set({ size: nextSize })
              }
            />
          </>
        )}
      </section>

      {/* Khoản chi */}
      <ManagerExpenseTable />

      {/* Tạo / sửa campaign */}
      <ManagerCampaignFormModal
        open={formOpen}
        onOpenChange={handleCloseForm}
        campaign={editingCampaign}
        onSubmit={handleSaveCampaign}
        isSubmitting={
          campaigns.isCreating || campaigns.isUpdating
        }
      />

      {/* Xác nhận kích hoạt / đóng campaign */}
      <ConfirmDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open && !isProcessing) setPendingAction(null)
        }}
        title={
          pendingAction?.type === 'activate'
            ? 'Kích hoạt đợt đóng góp?'
            : 'Đóng đợt đóng góp?'
        }
        description={
          pendingAction?.type === 'activate'
            ? `Đợt "${pendingAction?.campaign?.name}" sẽ chuyển sang trạng thái đang diễn ra và thành viên đủ điều kiện có thể xem, đóng góp.`
            : `Đợt "${pendingAction?.campaign?.name}" sẽ kết thúc và không tiếp tục nhận đóng góp mới.`
        }
        confirmLabel={
          pendingAction?.type === 'activate'
            ? 'Kích hoạt'
            : 'Đóng đợt'
        }
        isLoading={isProcessing}
        onConfirm={handleConfirmStatusAction}
      />

      {/* Hủy campaign */}
      <ManagerCampaignCancelModal
        open={Boolean(cancelCampaign)}
        campaign={cancelCampaign}
        onOpenChange={(open) => {
          if (!open) setCancelCampaign(null)
        }}
        onSubmit={handleCancelCampaign}
        isSubmitting={campaigns.isCancelling}
      />
    </>
  )
}

export default ManagerFinancePage