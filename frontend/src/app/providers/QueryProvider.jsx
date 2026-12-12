import { QueryClientProvider } from '@tanstack/react-query'

import queryClient from '@/app/queryClient'

function QueryProvider({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}

export default QueryProvider
