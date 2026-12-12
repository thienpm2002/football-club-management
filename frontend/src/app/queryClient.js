import { QueryClient } from '@tanstack/react-query'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,

      retry: (failureCount, error) => {
        const status =
          error?.apiError?.status ??
          error?.response?.status

        // Không retry lỗi phía client.
        if (status >= 400 && status < 500) {
          return false
        }

        // Network error hoặc lỗi 5xx: thử lại tối đa một lần.
        return failureCount < 1
      },
    },

    mutations: {
      retry: false,
    },
  },
})

export default queryClient
