import { useCallback, useState } from 'react'

import {
  useLocation,
  useParams,
} from 'react-router-dom'

import {
  CheckCircle2,
  XCircle,
  Clock3,
  LoaderCircle,
  RefreshCw,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react'

import { Button } from '@/shared/components/ui/button'

import OnlinePaymentCheckout from '@/features/finance/components/payment/OnlinePaymentCheckout'

import {
  StatusHeader,
  PaymentSummary,
  PaymentActions,
} from '@/features/finance/components/payment/PaymentStatusPresentation'

import useOnlinePaymentStatus from '@/features/finance/hooks/useOnlinePaymentStatus'
import useOnlinePaymentRetry from '@/features/finance/hooks/useOnlinePaymentRetry'

import { ROUTES } from '@/routes/paths'
import { getErrorMessage } from '@/shared/lib/errors/api-error'


function OnlinePaymentStatusPage() {
  const location = useLocation()
  
  const { paymentId: routePaymentId } = useParams()

  const [checkoutError, setCheckoutError] = useState(null)

  const query = new URLSearchParams(location.search)

  const paymentId =
    routePaymentId ||
    query.get('paymentId') ||
    query.get('payment_id')

  const checkoutData = location.state?.checkoutData

  const contributionIdFromState =
    location.state?.contributionId

  const returnType =
    location.pathname === ROUTES.FINANCE_PAYMENT_SUCCESS
      ? 'success'
      : location.pathname === ROUTES.FINANCE_PAYMENT_ERROR
        ? 'error'
        : location.pathname === ROUTES.FINANCE_PAYMENT_CANCEL
          ? 'cancel'
          : 'status'

  const {
    payment,
    isLoading,
    isFetching,
    isError,
    error,
    pollingFinished,
    reload,
  } = useOnlinePaymentStatus(
    checkoutData ? null : paymentId,
  )

  const {
    handleRetry,
    isRetryingPayment,
  } = useOnlinePaymentRetry({
    payment,
    contributionId: contributionIdFromState,
    reload,
  })

  const handleCheckoutError = useCallback((error) => {
    setCheckoutError(error)
  }, [])

  const pageClass =
    'mx-auto flex min-h-[60vh] min-h-[60svh] w-full max-w-[600px] items-start justify-center px-3 py-6 sm:items-center sm:px-4 sm:py-12'

  const cardClass =
    'w-full min-w-0 rounded-xl border border-outline-variant bg-card p-4 shadow-sm sm:p-6 lg:p-8'

  // Checkout mới được tạo: submit form sang SePay.
  if (checkoutData) {
    return (
      <main className={pageClass}>
        <section className={cardClass}>
          <StatusHeader
            icon={checkoutError ? AlertCircle : LoaderCircle}
            spinning={!checkoutError}
            iconClass={
              checkoutError
                ? 'bg-error-container text-error'
                : 'bg-secondary-fixed/60 text-secondary'
            }
            badge={
              checkoutError
                ? 'KHÔNG THỂ CHUYỂN HƯỚNG'
                : 'ĐANG CHUYỂN HƯỚNG'
            }
            badgeClass={
              checkoutError
                ? 'bg-error-container text-on-error-container'
                : 'bg-secondary-fixed text-on-secondary-fixed-variant'
            }
            title={
              checkoutError
                ? 'Không thể mở cổng thanh toán'
                : 'Đang chuyển hướng đến SePay...'
            }
            description={
              checkoutError
                ? getErrorMessage(
                    checkoutError,
                    'Không thể tạo biểu mẫu thanh toán. Vui lòng thử lại.',
                  )
                : 'Hệ thống đang kết nối với cổng thanh toán SePay. Vui lòng không đóng trình duyệt.'
            }
          />

          {!checkoutError && (
            <OnlinePaymentCheckout
              checkoutData={checkoutData}
              onError={handleCheckoutError}
            />
          )}

          {checkoutError && (
            <PaymentActions
              contributionId={contributionIdFromState}
            />
          )}
        </section>
      </main>
    )
  }

  if (!paymentId) {
    return (
      <main className={pageClass}>
        <section className={cardClass}>
          <StatusHeader
            icon={AlertCircle}
            iconClass="bg-error-container text-error"
            badge="THIẾU THÔNG TIN"
            badgeClass="bg-error-container text-on-error-container"
            title="Không tìm thấy mã giao dịch"
            description="Đường dẫn quay về chưa có paymentId. Vui lòng quay lại khoản đóng góp để kiểm tra lịch sử thanh toán."
          />

          <PaymentActions />
        </section>
      </main>
    )
  }

  if (isLoading || (!payment && isFetching)) {
    return (
      <main className={pageClass}>
        <section className={cardClass}>
          <StatusHeader
            icon={LoaderCircle}
            spinning
            iconClass="bg-secondary-fixed/60 text-secondary"
            badge="ĐANG XÁC MINH"
            badgeClass="bg-secondary-fixed text-on-secondary-fixed-variant"
            title="Đang kiểm tra trạng thái giao dịch..."
            description="Hệ thống đang đối chiếu kết quả thanh toán với máy chủ CLB."
          />
        </section>
      </main>
    )
  }

  if (isError && !payment) {
    return (
      <main className={pageClass}>
        <section className={cardClass}>
          <StatusHeader
            icon={AlertCircle}
            iconClass="bg-error-container text-error"
            badge="KHÔNG THỂ KIỂM TRA"
            badgeClass="bg-error-container text-on-error-container"
            title="Không thể tải trạng thái giao dịch"
            description={getErrorMessage(
              error,
              'Vui lòng thử kiểm tra lại sau.',
            )}
          />

          <div className="mt-6">
            <Button
              size="cta"
              className="h-auto min-h-11 w-full whitespace-normal px-4 py-3"
              onClick={() => reload()}
              disabled={isFetching}
            >
              {isFetching ? (
                <LoaderCircle className="shrink-0 animate-spin" />
              ) : (
                <RefreshCw size={17} className="shrink-0" />
              )}
              Kiểm tra lại
            </Button>
          </div>
        </section>
      </main>
    )
  }

  if (!payment) return null

  const contributionId = payment.contributionId

  const isSucceeded = payment.status === 'SUCCEEDED'
  const isFailed = payment.status === 'FAILED'
  const isExpired = payment.status === 'EXPIRED'
  const isCancelled = payment.status === 'CANCELLED'
  const isPending = payment.status === 'PENDING'

  const canRetry =
    isFailed ||
    isExpired ||
    isCancelled ||
    (isPending && pollingFinished)

  let content

  if (isSucceeded) {
    content = (
      <>
        <StatusHeader
          icon={CheckCircle2}
          iconClass="bg-primary-fixed/50 text-primary"
          badge="ĐÃ XÁC NHẬN"
          badgeClass="bg-primary-fixed text-on-primary-fixed-variant"
          title="Thanh toán thành công!"
          description="Khoản đóng góp của bạn đã được hệ thống ghi nhận và xác nhận hoàn tất."
        />

        <PaymentSummary
          payment={payment}
          showConfirmation
        />

        <PaymentActions
          contributionId={contributionId}
        />
      </>
    )
  } else if (isFailed) {
    content = (
      <>
        <StatusHeader
          icon={XCircle}
          iconClass="bg-error-container text-error"
          badge="THANH TOÁN THẤT BẠI"
          badgeClass="bg-error-container text-on-error-container"
          title="Thanh toán không thành công"
          description="Giao dịch không thể hoàn tất. Bạn có thể yêu cầu thanh toán lại nếu khoản đóng góp vẫn đủ điều kiện."
        />

        <PaymentSummary payment={payment} />

        <PaymentActions
          contributionId={contributionId}
          onRetry={handleRetry}
          isRetrying={isRetryingPayment}
          showRetry
        />
      </>
    )
  } else if (isExpired) {
    content = (
      <>
        <StatusHeader
          icon={Clock3}
          iconClass="bg-tertiary-fixed text-on-tertiary-fixed-variant"
          badge="ĐÃ HẾT HẠN"
          badgeClass="bg-tertiary-fixed text-on-tertiary-fixed-variant"
          title="Giao dịch đã hết hạn"
          description="Phiên thanh toán đã quá thời gian quy định. Bạn có thể tạo một phiên thanh toán mới."
        />

        <PaymentSummary payment={payment} />

        <PaymentActions
          contributionId={contributionId}
          onRetry={handleRetry}
          isRetrying={isRetryingPayment}
          showRetry
        />
      </>
    )
  } else if (isCancelled) {
    content = (
      <>
        <StatusHeader
          icon={ArrowLeft}
          iconClass="bg-surface-container-high text-on-surface-variant"
          badge="GIAO DỊCH ĐÃ HỦY"
          badgeClass="bg-surface-container-high text-on-surface-variant"
          title="Giao dịch đã được đóng"
          description="Giao dịch này không còn hiệu lực. Bạn có thể tạo một phiên thanh toán mới nếu khoản đóng góp vẫn đang chờ thanh toán."
        />

        <PaymentSummary payment={payment} />

        <PaymentActions
          contributionId={contributionId}
          onRetry={handleRetry}
          isRetrying={isRetryingPayment}
          showRetry
        />
      </>
    )
  } else if (isPending && !pollingFinished) {
    const description =
      returnType === 'cancel'
        ? 'Bạn đã rời khỏi cổng thanh toán. Hệ thống vẫn đang kiểm tra xem giao dịch có được ghi nhận hay không.'
        : returnType === 'error'
          ? 'Cổng thanh toán đã chuyển bạn về trang này. Hệ thống đang đối chiếu trạng thái giao dịch với máy chủ CLB.'
          : 'Hệ thống đang đối chiếu kết quả thanh toán. Vui lòng chờ trong giây lát.'

    content = (
      <>
        <StatusHeader
          icon={LoaderCircle}
          spinning
          iconClass="bg-secondary-fixed/60 text-secondary"
          badge="ĐANG XÁC MINH"
          badgeClass="bg-secondary-fixed text-on-secondary-fixed-variant"
          title="Đang kiểm tra trạng thái giao dịch..."
          description={description}
        />

        <PaymentSummary payment={payment} />
      </>
    )
  } else {
    content = (
      <>
        <StatusHeader
          icon={Clock3}
          iconClass="bg-secondary-fixed/60 text-secondary"
          badge="CHỜ XÁC NHẬN"
          badgeClass="bg-secondary-fixed text-on-secondary-fixed-variant"
          title="Chưa xác định được kết quả giao dịch"
          description="Hệ thống chưa nhận được xác nhận cuối cùng. Nếu bạn đã thanh toán, vui lòng không thanh toán lần nữa; hãy kiểm tra lại trạng thái giao dịch."
        />

        <PaymentSummary payment={payment} />

        {error && (
          <p className="mt-3 wrap-break-word text-sm text-error">
            {getErrorMessage(
              error,
              'Chưa thể kiểm tra trạng thái giao dịch.',
            )}
          </p>
        )}

        <div className="mt-6">
          <Button
            size="cta"
            className="h-auto min-h-11 w-full whitespace-normal px-4 py-3"
            disabled={isFetching}
            onClick={() => reload()}
          >
            {isFetching ? (
              <LoaderCircle className="shrink-0 animate-spin" />
            ) : (
              <RefreshCw size={17} className="shrink-0" />
            )}
            <span className="min-w-0">
              Kiểm tra lại trạng thái
            </span>
          </Button>
        </div>

        <PaymentActions
          contributionId={contributionId}
          onRetry={handleRetry}
          isRetrying={isRetryingPayment}
          showRetry={canRetry}
        />
      </>
    )
  }

  return (
    <main className={pageClass}>
      <section className={cardClass}>
        {content}
      </section>
    </main>
  )
}

export default OnlinePaymentStatusPage
