import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import PublicHeader from '@/components/layout/PublicHeader'
import PublicFooter from '@/components/layout/PublicFooter'

function PublicLayout() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface antialiased">
      <PublicHeader />
      <main className="w-full flex-1 pt-20">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}

export default PublicLayout