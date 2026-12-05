import { useEffect } from 'react'

import AppRouter from '@/routes/AppRouter'
import useAuthStore from '@/features/auth/stores/auth.store'
import AppLoading from '@/shared/components/common/AppLoading'
import Toaster from '@/shared/components/common/Toaster'

import { initializeAuth } from '@/features/auth/services/auth-session.service'

function App() {

  const isInitializing = useAuthStore((state) => state.isInitializing)

  useEffect(() => {
    initializeAuth()
  }, [])

  if (isInitializing) {
    return <AppLoading />
  }
  
  return (
      <>
        <AppRouter />
        <Toaster />
      </>
  
  )
}

export default App;