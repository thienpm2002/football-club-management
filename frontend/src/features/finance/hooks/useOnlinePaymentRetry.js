import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import useContributionPaymentActions from '@/features/finance/hooks/useContributionPaymentActions'

import { ROUTES } from '@/routes/paths'
import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { toast } from '@/shared/stores/toast.store'

function useOnlinePaymentRetry({
  payment,
  contributionId,
  reload,
}) {
  const navigate = useNavigate()

  const paymentActions = useContributionPaymentActions(
    payment?.contributionId ?? contributionId,
  )

  const handleRetry = useCallback(async () => {
    if (!payment?.id) return

    try {
      const response = await paymentActions.retryPayment(
        payment.id,
      )

      const result = response?.data ?? response

      const nextPayment = result?.payment
      const nextCheckoutData = result?.checkoutData

      // Backend tạo Payment Attempt mới và trả checkout.
      if (
        nextPayment?.id &&
        nextCheckoutData?.checkoutUrl &&
        nextCheckoutData?.formFields
      ) {
        navigate(
          ROUTES.FINANCE_PAYMENT_CHECKOUT(nextPayment.id),
          {
            replace: true,
            state: {
              checkoutData: nextCheckoutData,
              contributionId: nextPayment.contributionId,
            },
          },
        )

        return
      }

      // Backend có thể đã tìm thấy giao dịch cũ CAPTURED.
      await reload()

      toast.success(
        'Đã kiểm tra giao dịch',
        'Hệ thống đã đối chiếu lại trạng thái thanh toán.',
      )
    } catch (retryError) {
      toast.error(
        'Không thể thanh toán lại',
        getErrorMessage(
          retryError,
          'Giao dịch không đủ điều kiện thanh toán lại hoặc đã xảy ra lỗi.',
        ),
      )
    }
  }, [
    payment,
    paymentActions,
    navigate,
    reload,
  ])

  return {
    handleRetry,
    isRetryingPayment: paymentActions.isRetryingPayment,
  }
}

export default useOnlinePaymentRetry
