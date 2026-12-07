import { Link } from 'react-router-dom'
import { CalendarDays, Clock, MapPin, ArrowRight } from 'lucide-react'

import EventStatusBadge from '@/features/event/components/EventStatusBadge'
import { EVENT_CATEGORY, formatEventDate, getStatusGroup } from '@/features/event/lib/events'
import { ROUTES } from '@/routes/paths'
import { cn, formatEventTime } from '@/shared/lib/utils'

// event: { id, category, status, title, summary?, description, startAt, location, tag, image, imageAlt }
// Dùng ở HomePage và EventsPage. Cả thẻ bấm được (link "Xem chi tiết" phủ toàn bộ thẻ).
function EventCard({ event }) {
  const category = EVENT_CATEGORY[event.category] ?? EVENT_CATEGORY.event
  const isPast = getStatusGroup(event.status) === 'completed'
  const blurb = event.summary ?? event.description

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-md border border-surface-dim/60 bg-card shadow-sm transition-shadow hover:shadow-md">
      {/* Ảnh + huy hiệu */}
      <div className="relative aspect-video w-full overflow-hidden bg-surface-container">
        <img
          src={event.image}
          alt={event.imageAlt}
          loading="lazy"
          className={cn(
            'size-full object-cover transition-transform duration-500 group-hover:scale-105',
            isPast && 'grayscale-15',
          )}
        />
        <div className="absolute inset-0 bg-linear-to-t from-on-background/70 via-transparent to-transparent" />

        <div className="absolute top-3 left-3">
          <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold text-white shadow-sm', category.badgeClass)}>
            {category.label}
          </span>
        </div>

        <div className="absolute top-3 right-3">
          <EventStatusBadge status={event.status} />
        </div>

        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-xs font-medium text-white">
          <span className="flex min-w-0 items-center gap-1.5">
            <CalendarDays size={14} className="shrink-0" />
            <span className="truncate">{formatEventDate(event.startAt)}</span>
            <Clock size={14} className="ml-1 shrink-0" />
            <span>{formatEventTime(event.startAt)}</span>
          </span>

          {event.tag && (
            <span className="shrink-0 rounded bg-black/40 px-2 py-0.5 font-semibold backdrop-blur-sm">{event.tag}</span>
          )}
        </div>
      </div>

      {/* Nội dung */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="mb-2 line-clamp-2 text-base font-bold text-on-surface transition-colors group-hover:text-primary">
            {event.title}
          </h3>

          <p className="mb-2.5 flex items-start gap-1.5 text-xs text-on-surface-variant">
            <MapPin size={15} className={cn('mt-px shrink-0', isPast ? 'text-outline' : 'text-primary')} />
            <span>{event.location}</span>
          </p>

          {blurb && <p className="mb-4 line-clamp-3 text-body-md leading-relaxed text-on-surface-variant">{blurb}</p>}
        </div>

        <div className="flex items-center justify-between border-t border-surface-dim/50 pt-3">
          <Link
            to={ROUTES.EVENT_DETAIL(event.id)}
            className="inline-flex items-center gap-1 text-body-md font-medium text-primary after:absolute after:inset-0 hover:underline"
          >
            Xem chi tiết thông tin
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default EventCard