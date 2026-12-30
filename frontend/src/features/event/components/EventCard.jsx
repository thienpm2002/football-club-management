import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, CalendarCheck, MapPin } from 'lucide-react'

import EventStatusBadge from '@/features/event/components/EventStatusBadge'
import { formatEventDateTime } from '@/features/event/lib/events'
import { DEFAULT_COVER } from '@/shared/lib/defaultImages'
import { ROUTES } from '@/routes/paths'

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <Icon size={17} className="mt-0.5 shrink-0 text-primary" />
      <div className="min-w-0">
        <dt className="text-xs text-on-surface-variant">{label}</dt>
        <dd className="mt-0.5 line-clamp-2 text-sm font-semibold text-on-surface">{value}</dd>
      </div>
    </div>
  )
}

function EventCard({ event }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm transition-shadow hover:shadow-md">
      <div className="relative flex aspect-video flex-col items-start justify-between p-5">
        <img
          src={event.coverImageUrl || DEFAULT_COVER}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />

        <EventStatusBadge event={event} className="relative" />

        <h3 className="relative mt-3 line-clamp-2 text-lg font-bold text-white">
          {event.name}
        </h3>
      </div>

      <dl className="flex-1 space-y-4 p-5">
        <InfoRow icon={CalendarDays} label="Bắt đầu" value={formatEventDateTime(event.startAt)} />
        <InfoRow
          icon={CalendarCheck}
          label="Kết thúc"
          value={event.endAt ? formatEventDateTime(event.endAt) : 'Chưa xác định'}
        />
        <InfoRow icon={MapPin} label="Địa điểm" value={event.location} />
      </dl>

      <div className="mx-5 border-t border-surface-dim/50 py-4">
        <Link
          to={ROUTES.EVENT_DETAIL(event.id)}
          className="inline-flex items-center gap-1 text-body-md font-semibold text-primary after:absolute after:inset-0 hover:underline"
        >
          Xem chi tiết
          <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  )
}

export default EventCard