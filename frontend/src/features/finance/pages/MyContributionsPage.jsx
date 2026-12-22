import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { ArrowLeft, ReceiptText, SearchX } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'

import useMyContributions, {
  CONTRIBUTION_PAGE_SIZES,
} from '@/features/finance/hooks/useMyContributions'

import MyContributionFilters from '@/features/finance/components/contribution/MyContributionFilters'
import MyContributionsTable from '@/features/finance/components/contribution/MyContributionsTable'
import EditContributionDialog from '@/features/finance/components/contribution/EditContributionDialog'
import CancelContributionDialog from '@/features/finance/components/contribution/CancelContributionDialog'

import ConfirmDialog from '@/shared/components/common/ConfirmDialog'

import useContributionActions from '@/features/finance/hooks/useContributionActions'
import useContributionPaymentActions from '@/features/finance/hooks/useContributionPaymentActions'

import DataTablePagination from '@/shared/components/common/DataTablePagination'
import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'

import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { ROUTES } from '@/routes/paths'

import { toast } from '@/shared/stores/toast.store'

function MyContributionsPage() {
  const {
    contributions,
    keyword,
    status,
    page,
    size,
    totalElements,
    isLoading,
    isFetching,
    error,
    reload,
    setKeyword,
    setStatus,
    changePage,
    changePageSize,
    resetFilters,
  } = useMyContributions()

  const hasFilters =
    keyword.trim() !== '' ||
    status !== 'ALL'

  const navigate = useNavigate()

  const [selectedContribution, setSelectedContribution] = useState(null)

  const [editOpen, setEditOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [reopenOpen, setReopenOpen] = useState(false)

  const actions = useContributionActions()  
  const paymentActions = useContributionPaymentActions()

  function handleView(contribution) {
    navigate(
        ROUTES.FINANCE_CONTRIBUTION_DETAIL(contribution.id),
    )
  }

  function handleEdit(contribution) {
    setSelectedContribution(contribution)
    setEditOpen(true)
  }

  function handleCancel(contribution) {
    setSelectedContribution(contribution)
    setCancelOpen(true)
  }

  function handleReopen(contribution) {
    setSelectedContribution(contribution)
    setReopenOpen(true)
  }

  async function handleUpdateContribution({ id, payload }) {
    await actions.update({ id, payload })

    toast.success(
      'Đã cập nhật khoản đóng góp',
      'Thông tin khoản đóng góp đã được lưu.',
    )
  }

  async function handleConfirmCancel() {
    if (!selectedContribution) return

    try {
        await actions.cancel({
        id: selectedContribution.id,
        reason: null,
        })

        toast.success(
        'Đã hủy khoản đóng góp',
        'Khoản đóng góp của bạn đã được hủy.',
        )

        setCancelOpen(false)
        setSelectedContribution(null)
    } catch (error) {
        toast.error(
        'Không thể hủy khoản đóng góp',
        getErrorMessage(error, 'Vui lòng thử lại sau.'),
        )
    }
  }

  async function handleConfirmReopen() {
    if (!selectedContribution) return

    try {
        await actions.reopen(selectedContribution.id)

        toast.success(
        'Đã mở lại khoản đóng góp',
        'Khoản đóng góp đã chuyển về trạng thái chờ thanh toán.',
        )

        setReopenOpen(false)
        setSelectedContribution(null)
    } catch (error) {
        toast.error(
        'Không thể mở lại khoản đóng góp',
        getErrorMessage(error, 'Vui lòng thử lại sau.'),
        )
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <Link
          to={ROUTES.FINANCE}
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-on-surface-variant transition hover:text-primary"
        >
          <ArrowLeft size={17} />
          Quay lại tài chính CLB
        </Link>

        <div className="flex items-center gap-2 text-sm font-semibold text-primary">
          <ReceiptText size={18} />
          Tài chính CLB
        </div>

        <div className="mt-2 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
              Khoản đóng góp của tôi
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
              Theo dõi các khoản đóng góp và trạng thái xác nhận của bạn.
            </p>
          </div>
        </div>
      </header>

      <MyContributionFilters
        keyword={keyword}
        onKeywordChange={setKeyword}
        status={status}
        onStatusChange={setStatus}
        canReset={hasFilters}
        onReset={resetFilters}
        onRefresh={reload}
        isFetching={isFetching}
      />

      {isLoading ? (
        <MyContributionsTable
          items={[]}
          isLoading
          isFetching={isFetching}
        />
      ) : error ? (
        <DataLoadError
          onRetry={reload}
          message={getErrorMessage(
            error,
            'Không thể tải danh sách khoản đóng góp.',
          )}
        />
      ) : contributions.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={
            hasFilters
              ? 'Không tìm thấy khoản đóng góp'
              : 'Bạn chưa có khoản đóng góp'
          }
          description={
            hasFilters
              ? 'Thử thay đổi từ khóa hoặc trạng thái để tìm kết quả phù hợp.'
              : 'Các khoản đóng góp của bạn sẽ được hiển thị tại đây khi phát sinh.'
          }
          action={
            hasFilters ? (
                <Button
                type="button"
                variant="soft"
                size="cta"
                onClick={resetFilters}
                >
                Đặt lại bộ lọc
                </Button>
            ) : null
          }
        />
      ) : (
        <section className="min-w-0 overflow-hidden rounded-xl border border-surface-dim/70 bg-card shadow-sm">
          <MyContributionsTable
            items={contributions}
            isLoading={false}
            isFetching={isFetching}
            onView={handleView}
            onEdit={handleEdit}
            onReopen={handleReopen}
            onCancel={handleCancel}
          />

          <DataTablePagination
            page={page}
            pageSize={size}
            total={totalElements}
            pageSizes={CONTRIBUTION_PAGE_SIZES}
            noun="khoản đóng góp"
            onPageChange={changePage}
            onPageSizeChange={changePageSize}
          />
        </section>
      )}

      <EditContributionDialog
        open={editOpen}
        contribution={selectedContribution}
        onOpenChange={setEditOpen}
        onSubmit={handleUpdateContribution}
        getPendingPayment={paymentActions.getPendingPayment}
        onCancelPayment={paymentActions.cancelPayment}
        isSubmitting={actions.isUpdating}
        isCancellingPayment={paymentActions.isCancellingPayment}
      />

      <CancelContributionDialog
        open={cancelOpen}
        contribution={selectedContribution}
        onOpenChange={setCancelOpen}
        onConfirm={handleConfirmCancel}
        isLoading={actions.isCancelling}
      />

      <ConfirmDialog
        open={reopenOpen}
        onOpenChange={setReopenOpen}
        title="Mở lại khoản đóng góp?"
        description={
            <>
            Bạn có muốn mở lại khoản đóng góp cho đợt{' '}
            <strong>{selectedContribution?.campaignName}</strong>?
            Khoản đóng góp sẽ chuyển về trạng thái chờ thanh toán.
            </>
        }
        confirmLabel="Mở lại"
        isLoading={actions.isReopening}
        onConfirm={handleConfirmReopen}
      />
    </main>
  )
}

export default MyContributionsPage
