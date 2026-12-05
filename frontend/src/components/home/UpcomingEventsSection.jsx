import EventCard from '@/components/events/EventCard'
import EventCardSkeleton from '@/components/events/EventCardSkeleton'
import SectionHeader from '@/components/shared/SectionHeader'
import useEvents from '@/hooks/useEvents'
import { filterEvents } from '@/lib/events'
import { ROUTES } from '@/routes/paths'

function UpcomingEventsSection() {
  const { events, isLoading } = useEvents()
  const upcoming = filterEvents(events, { timing: 'upcoming' }).slice(0, 3)

  return (
    <section id="upcoming-fixtures" className="w-full scroll-mt-20 bg-surface-container-low py-space-xl lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          tone="secondary"
          badge="Lịch Hoạt Động CLB"
          title="Sự Kiện & Trận Đấu Sắp Tới"
          description="Các buổi sinh hoạt kỹ thuật định kỳ và trận giao hữu phong trào."
          action={{ label: 'Xem tất cả sự kiện', to: ROUTES.EVENTS, icon: 'trending_flat' }}
        />

        <div className="grid grid-cols-1 gap-space-lg md:grid-cols-2 lg:grid-cols-3" aria-busy={isLoading}>
          {isLoading
            ? Array.from({ length: 3 }, (_, index) => <EventCardSkeleton key={index} />)
            : upcoming.map((event) => <EventCard key={event.id} event={event} />)}
        </div>
      </div>
    </section>
  )
}

export default UpcomingEventsSection