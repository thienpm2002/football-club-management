
import { useEffect, useRef } from 'react'

function submitSePayCheckout(checkoutData) {
  if (
    !checkoutData?.checkoutUrl ||
    !checkoutData?.formFields ||
    typeof checkoutData.formFields !== 'object' ||
    Array.isArray(checkoutData.formFields)
  ) {
    throw new Error(
      'Thông tin thanh toán SePay không hợp lệ.',
    )
  }

  const form = document.createElement('form')

  form.method = 'POST'
  form.action = checkoutData.checkoutUrl
  form.acceptCharset = 'UTF-8'
  form.style.display = 'none'

  Object.entries(checkoutData.formFields).forEach(
    ([name, value]) => {
      if (value == null) return

      const input = document.createElement('input')

      input.type = 'hidden'
      input.name = name
      input.value = String(value)

      form.appendChild(input)
    },
  )

  document.body.appendChild(form)

  form.submit()
}

function OnlinePaymentCheckout({
  checkoutData,
  onError,
}) {
  const submittedRef = useRef(false)

  useEffect(() => {
    if (submittedRef.current) return

    submittedRef.current = true

    try {
      submitSePayCheckout(checkoutData)
    } catch (error) {
      submittedRef.current = false
      onError?.(error)
    }
  }, [checkoutData, onError])

  return null
}

export default OnlinePaymentCheckout
