import { CalendarDays } from 'lucide-react'

import EventCard from '@/features/event/components/EventCard'
import EventCardSkeleton from '@/features/event/components/EventCardSkeleton'
import useEvents from '@/features/event/hooks/useEvents'
import SectionHeader from '@/shared/components/common/SectionHeader'
import EmptyState from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { ROUTES } from '@/routes/paths'

function UpcomingEventsSection() {
  const ongoing = useEvents({ status: 'ONGOING', size: 3, sortDirection: 'ASC' })
  const upcoming = useEvents({ status: 'UPCOMING', size: 3, sortDirection: 'ASC' })
  const completed = useEvents({ status: 'COMPLETED', size: 3, sortDirection: 'DESC' })

  const queries = [ongoing, upcoming, completed]
  const isLoading = queries.some((query) => query.isLoading)
  const hasError = queries.some((query) => query.error)

  const active = [...ongoing.events, ...upcoming.events]
  const items = [...active, ...completed.events].slice(0, 3)
  const hasActive = active.length > 0

  let title = 'Sự Kiện & Trận Đấu'
  let description = 'Các buổi sinh hoạt và trận giao hữu của CLB.'
  if (!isLoading && hasActive && active.length >= items.length) {
    title = 'Sự Kiện & Trận Đấu Sắp Tới'
  } else if (!isLoading && !hasActive && items.length > 0) {
    title = 'Hoạt Động Gần Đây'
    description = 'Lịch mới đang được cập nhật. Cùng xem lại những hoạt động vừa diễn ra.'
  }

  function renderContent() {
    if (!isLoading && items.length === 0) {
      return (
        <EmptyState
          icon={CalendarDays}
          title={hasError ? 'Không tải được lịch hoạt động' : 'Lịch mới đang được cập nhật'}
          description={hasError ? 'Vui lòng thử lại sau ít phút.' : 'CLB sẽ sớm công bố các hoạt động tiếp theo.'}
          action={
            hasError && (
              <Button variant="soft" size="cta" onClick={() => queries.forEach((query) => query.reload())}>
                Thử lại
              </Button>
            )
          }
        />
      )
    }

    return (
      <div className="grid grid-cols-1 gap-space-lg md:grid-cols-2 lg:grid-cols-3" aria-busy={isLoading}>
        {isLoading
          ? Array.from({ length: 3 }, (_, index) => <EventCardSkeleton key={index} />)
          : items.map((event) => <EventCard key={event.id} event={event} />)}
      </div>
    )
  }

  return (
    <section id="upcoming-fixtures" className="w-full scroll-mt-20 bg-surface-container-low py-space-xl lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          tone="secondary"
          badge="Lịch Hoạt Động CLB"
          title={title}
          description={description}
          action={{ label: 'Xem tất cả sự kiện', to: ROUTES.EVENTS, icon: 'trending_flat' }}
        />
        {renderContent()}
      </div>
    </section>
  )
}

export default UpcomingEventsSection