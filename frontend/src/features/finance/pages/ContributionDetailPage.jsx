
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { FileText } from 'lucide-react'

import ContributionDetailHeader from '@/features/finance/components/contribution/ContributionDetailHeader'
import ContributionInfoCard from '@/features/finance/components/contribution/ContributionInfoCard'
import ContributionCampaignInfo from '@/features/finance/components/contribution/ContributionCampaignInfo'
import ContributionPaymentSection from '@/features/finance/components/contribution/ContributionPaymentSection'
import ContributionPaymentExecution from '@/features/finance/components/contribution/ContributionPaymentExecution'
import CancelContributionDialog from '@/features/finance/components/contribution/CancelContributionDialog'

import useContributionDetail from '@/features/finance/hooks/useContributionDetail'
import useContributionPaymentActions from '@/features/finance/hooks/useContributionPaymentActions'
import useContributionActions from '@/features/finance/hooks/useContributionActions'

import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'

import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { toast } from '@/shared/stores/toast.store'

import { ROUTES } from '@/routes/paths'

function ContributionDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-5 w-44 rounded bg-surface-container" />
      <div className="h-10 w-2/3 rounded bg-surface-container" />

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="h-96 rounded-2xl bg-surface-container-low lg:col-span-3" />
        <div className="h-96 rounded-2xl bg-surface-container-low lg:col-span-2" />
      </div>

      <div className="h-48 rounded-2xl bg-surface-container-low" />
      <div className="h-80 rounded-2xl bg-surface-container-low" />
    </div>
  )
}

function ContributionDetailPage() {
  const { contributionId } = useParams()
  const navigate = useNavigate()

  const [cancelContributionOpen, setCancelContributionOpen] =
    useState(false)

  const {
    contribution,
    payments,
    paymentTotal,
    page,
    size,
    isDetailLoading,
    detailError,
    isPaymentsLoading,
    isPaymentsFetching,
    paymentsError,
    reloadDetail,
    reloadPayments,
    changePage,
    changePageSize,
  } = useContributionDetail(contributionId)

  const contributionActions =
    useContributionActions(contributionId)

  const paymentActions =
    useContributionPaymentActions(contributionId)

  const pendingPayment =
    (payments ?? []).find(
      (payment) => payment.status === 'PENDING',
    ) ?? null

  async function handleRetryPayment(paymentId) {
    try {
      const response =
        await paymentActions.retryPayment(paymentId)

      const result = response?.data ?? response

      const nextPayment = result?.payment
      const checkoutData = result?.checkoutData

      if (
        nextPayment?.id &&
        checkoutData?.checkoutUrl &&
        checkoutData?.formFields
      ) {
        navigate(
          ROUTES.FINANCE_PAYMENT_CHECKOUT(
            nextPayment.id,
          ),
          {
            state: {
              checkoutData,
              contributionId:
                nextPayment.contributionId ??
                Number(contributionId),
            },
          },
        )

        return
      }

      // Backend có thể đã tìm thấy order CAPTURED
      // và xác nhận payment cũ thay vì tạo attempt mới.
      if (nextPayment?.status === 'SUCCEEDED') {
        toast.success(
          'Giao dịch đã được xác nhận',
          'Hệ thống đã ghi nhận khoản đóng góp của bạn.',
        )
      } else {
        toast.info(
          'Đang kiểm tra giao dịch',
          'Hệ thống chưa tạo phiên thanh toán mới. Vui lòng kiểm tra trạng thái giao dịch.',
        )
      }

      await Promise.all([
        reloadDetail(),
        reloadPayments(),
      ])
    } catch (error) {
      toast.error(
        'Không thể thanh toán lại',
        getErrorMessage(
          error,
          'Giao dịch không đủ điều kiện thanh toán lại hoặc đã xảy ra lỗi.',
        ),
      )
    }
  }

  async function handleCreatePayment(paymentMethod) {
    try {
      const response =
        await paymentActions.createPayment({
          paymentMethod,
        })

      const result = response?.data ?? response

      if (paymentMethod === 'ONLINE_GATEWAY') {
        const payment = result?.payment
        const checkoutData = result?.checkoutData

        if (!payment?.id) {
          throw new Error(
            'Backend không trả về mã giao dịch thanh toán.',
          )
        }

        if (
          !checkoutData?.checkoutUrl ||
          !checkoutData?.formFields
        ) {
          throw new Error(
            'Backend không trả về thông tin checkout SePay hợp lệ.',
          )
        }

        navigate(
          ROUTES.FINANCE_PAYMENT_CHECKOUT(payment.id),
          {
            state: {
              checkoutData,
              contributionId:
                payment.contributionId ??
                Number(contributionId),
            },
          },
        )

        return
      }

      // Giữ nguyên luồng thanh toán tiền mặt.
      toast.success(
        'Tạo yêu cầu thanh toán thành công',
        'Yêu cầu thanh toán tiền mặt đã được gửi đến quản lý CLB.',
      )
    } catch (error) {
      toast.error(
        'Không thể thực hiện thanh toán',
        getErrorMessage(
          error,
          'Đã xảy ra lỗi khi tạo giao dịch. Vui lòng thử lại.',
        ),
      )
    }
  }

  async function handleCancelContribution() {
    try {
      await contributionActions.cancel({
        id: Number(contributionId),
        reason: null,
      })

      setCancelContributionOpen(false)

      toast.success(
        'Đã hủy khoản đóng góp',
        'Khoản đóng góp của bạn đã được hủy.',
      )
    } catch (error) {
      toast.error(
        'Không thể hủy khoản đóng góp',
        getErrorMessage(
          error,
          'Vui lòng kiểm tra trạng thái giao dịch và thử lại.',
        ),
      )
    }
  }

  async function handleCancelPayment(paymentId) {
    try {
      await paymentActions.cancelPayment(paymentId)

      toast.success(
        'Đã hủy yêu cầu thanh toán',
        'Bạn có thể tạo một yêu cầu thanh toán mới.',
      )
    } catch (error) {
      toast.error(
        'Không thể hủy giao dịch',
        getErrorMessage(
          error,
          'Giao dịch không thể hủy hoặc đã được xử lý.',
        ),
      )

      throw error
    }
  }

  if (isDetailLoading) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <ContributionDetailSkeleton />
      </main>
    )
  }

  if (detailError) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <DataLoadError
          onRetry={reloadDetail}
          message={getErrorMessage(
            detailError,
            'Không thể tải thông tin khoản đóng góp.',
          )}
        />
      </main>
    )
  }

  if (!contribution) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <EmptyState
          icon={FileText}
          title="Không tìm thấy khoản đóng góp"
          description="Khoản đóng góp không tồn tại hoặc bạn không có quyền xem."
        />
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <ContributionDetailHeader
        contribution={contribution}
      />

      <div className="grid min-w-0 gap-5 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <ContributionInfoCard
            contribution={contribution}
          />
        </div>

        <div className="min-w-0 lg:col-span-2">
          <ContributionCampaignInfo
            contribution={contribution}
          />
        </div>
      </div>

      <ContributionPaymentExecution
        contribution={contribution}
        onPay={handleCreatePayment}
        onCancel={() => setCancelContributionOpen(true)}
        isPaying={paymentActions.isCreatingPayment}
        isCancelling={contributionActions.isCancelling}
        pendingPayment={pendingPayment}
        onRetryPayment={handleRetryPayment}
        isRetrying={paymentActions.isRetryingPayment}
      />

      <ContributionPaymentSection
        payments={payments}
        total={paymentTotal}
        page={page}
        size={size}
        isLoading={isPaymentsLoading}
        isFetching={isPaymentsFetching}
        error={paymentsError}
        onRetry={reloadPayments}
        onPageChange={changePage}
        onPageSizeChange={changePageSize}
        onCancelPayment={handleCancelPayment}
        isCancellingPayment={paymentActions.isCancellingPayment}
        onRetryPayment={handleRetryPayment}
      />

      <CancelContributionDialog
        open={cancelContributionOpen}
        contribution={contribution}
        onOpenChange={setCancelContributionOpen}
        onConfirm={handleCancelContribution}
        isLoading={contributionActions.isCancelling}
      />
    </main>
  )
}

export default ContributionDetailPage
