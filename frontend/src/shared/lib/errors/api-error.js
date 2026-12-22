import {
  API_ERROR_MESSAGES,
  VALIDATION_ERROR_MESSAGES,
} from './error-messages'

function getStatusMessage(status) {
  if (status === 400) return 'Dữ liệu gửi lên không hợp lệ.'
  if (status === 401) return 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.'
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.'
  if (status === 404) return 'Không tìm thấy dữ liệu yêu cầu.'
  if (status === 409) return 'Dữ liệu đã thay đổi hoặc xung đột. Vui lòng tải lại.'
  if (status === 413) return 'Tệp tải lên vượt quá dung lượng cho phép.'
  if (status === 415) return 'Định dạng tệp không được hỗ trợ.'
  if (status === 429) return API_ERROR_MESSAGES.TOO_MANY_REQUESTS
  if (status >= 500) return API_ERROR_MESSAGES.INTERNAL_SERVER_ERROR

  return 'Đã xảy ra lỗi. Vui lòng thử lại sau.'
}

export function normalizeApiError(error) {
  const responseData = error?.response?.data
  const status = error?.response?.status ?? null

  const code =
    responseData?.errorCode ??
    responseData?.code ??
    error?.apiError?.code ??
    null

  const details =
    responseData?.errors ??
    responseData?.details ??
    error?.apiError?.details ??
    []

  const message =
    API_ERROR_MESSAGES[code] ??
    error?.apiError?.message ??
    responseData?.message ??
    null

  return {
    status,
    code,
    message,
    details: Array.isArray(details) ? details : [],
    timestamp: responseData?.timestamp ?? null,
    path: responseData?.path ?? null,
  }
}

export function getApiErrorCode(error) {
  return (
    error?.apiError?.code ??
    error?.response?.data?.errorCode ??
    null
  )
}

export function getErrorMessage(error, fallback) {
  const code = getApiErrorCode(error)

  if (code && API_ERROR_MESSAGES[code]) {
    return API_ERROR_MESSAGES[code]
  }

  if (error?.apiError?.message) {
    return error.apiError.message
  }

  if (error?.code === 'ECONNABORTED') {
    return 'Yêu cầu mất quá nhiều thời gian. Vui lòng thử lại.'
  }

  if (
    error?.code === 'ERR_NETWORK' ||
    (!error?.response && !error?.apiError)
  ) {
    return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.'
  }

  if (fallback) {
    return fallback
  }

  const status =
    error?.apiError?.status ??
    error?.response?.status

  return getStatusMessage(status)
}

export function applyApiValidationErrors(
  error,
  setError,
  {
    allowedFields = [],
    fieldMap = {},
    rootField = 'root.server',
    fallbackMessage = API_ERROR_MESSAGES.VALIDATION_ERROR,
  } = {},
) {
  if (getApiErrorCode(error) !== 'VALIDATION_ERROR') {
    return false
  }

  const details = error?.apiError?.details ?? []
  let hasMappedError = false
  let hasUnmappedError = false

  for (const detail of details) {
    const backendField = detail?.field?.split('.').at(-1)

    const targetField =
      fieldMap[backendField] ??
      (allowedFields.includes(backendField)
        ? backendField
        : null)

    if (!targetField) {
      hasUnmappedError = true
      continue
    }

    const message =
      detail?.message ||
      VALIDATION_ERROR_MESSAGES[detail?.code] ||
      fallbackMessage

    setError(targetField, {
      type: 'server',
      message,
    })

    hasMappedError = true
  }

  if (!hasMappedError || hasUnmappedError) {
    setError(rootField, {
      type: 'server',
      message: fallbackMessage,
    })
  }

  return true
}

export function applyBusinessErrorToForm(
  error,
  setError,
  {
    fieldMap = {},
    rootField = 'root.server',
    fallbackMessage,
  } = {},
) {
  const code = getApiErrorCode(error)
  const targetField = fieldMap[code] ?? rootField

  setError(targetField, {
    type: 'server',
    message: getErrorMessage(error, fallbackMessage),
  })

  return true
}
