import useAuthStore from '@/features/auth/stores/auth.store'
import { normalizeApiError } from '@/shared/lib/errors/api-error'

let refreshPromise = null
let csrfPromise = null

const INVALID_SESSION_CODES = [
  'INVALID_REFRESH_TOKEN',
  'REFRESH_TOKEN_REUSE',
]

function getCookie(name) {
  if (typeof document === 'undefined') return null

  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith(`${name}=`))

  return cookie
    ? decodeURIComponent(cookie.split('=').slice(1).join('='))
    : null
}

function isAuthEndpoint(url = '') {
  const path = url.split('?')[0]

  return [
    '/auth/login',
    '/auth/register',
    '/auth/refresh',
    '/auth/logout',
    '/auth/verify-email',
    '/auth/resend-verification',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/auth/csrf',
  ].some((endpoint) => path.endsWith(endpoint))
}

async function ensureCsrf(api) {
  if (getCookie('XSRF-TOKEN')) return

  if (!csrfPromise) {
    csrfPromise = api
      .get('/auth/csrf')
      .finally(() => {
        csrfPromise = null
      })
  }

  await csrfPromise
}

async function refreshAccessToken(api) {
  if (!refreshPromise) {
    refreshPromise = api
      .post('/auth/refresh')
      .then((response) => {
        // Response interceptor trả response.data.
        // Backend ApiResponse bọc dữ liệu trong thuộc tính data.
        const accessToken = response?.data?.accessToken

        if (!accessToken) {
          throw new Error('Refresh response không có accessToken.')
        }

        useAuthStore.getState().setAccessToken(accessToken)

        return accessToken
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

export function setupInterceptors(api) {
  api.interceptors.request.use(async (config) => {
    const method = (config.method ?? 'get').toUpperCase()
    const url = config.url ?? ''

    const requiresCsrf =
      method === 'POST' &&
      (url.includes('/auth/refresh') ||
        url.includes('/auth/logout'))

    if (requiresCsrf) {
      await ensureCsrf(api)
    }

    const accessToken = useAuthStore.getState().accessToken

    if (accessToken && !isAuthEndpoint(url)) {
      config.headers = config.headers ?? {}
      config.headers.Authorization = `Bearer ${accessToken}`
    }

    return config
  })

  api.interceptors.response.use(
    (response) => response.data,

    async (error) => {
      error.apiError = normalizeApiError(error)

      const originalRequest = error.config
      const code = error.apiError.code

      // Token không hợp lệ hoặc request không có phiên xác thực:
      // không refresh tự động.
      if (
        ['INVALID_ACCESS_TOKEN', 'UNAUTHENTICATED'].includes(code) &&
        useAuthStore.getState().isAuthenticated &&
        !isAuthEndpoint(originalRequest?.url)
      ) {
        useAuthStore.getState().clearAuth()
        return Promise.reject(error)
      }

      // Chỉ ACCESS_TOKEN_EXPIRED mới được phép refresh.
      if (
        code !== 'ACCESS_TOKEN_EXPIRED' ||
        !originalRequest ||
        originalRequest._retry ||
        isAuthEndpoint(originalRequest.url)
      ) {
        return Promise.reject(error)
      }

      originalRequest._retry = true

      try {
        const accessToken = await refreshAccessToken(api)

        originalRequest.headers = originalRequest.headers ?? {}
        originalRequest.headers.Authorization = `Bearer ${accessToken}`

        return api(originalRequest)
      } catch (refreshError) {
        const refreshCode = refreshError?.apiError?.code

        // Chỉ xóa phiên khi backend xác nhận refresh token
        // không còn hợp lệ hoặc đã bị sử dụng lại.
        if (INVALID_SESSION_CODES.includes(refreshCode)) {
          useAuthStore.getState().clearAuth()
        }

        // Lỗi mạng hoặc 5xx khi refresh không được xem là
        // bằng chứng refresh token đã mất hiệu lực.
        return Promise.reject(refreshError)
      }
    },
  )
}
