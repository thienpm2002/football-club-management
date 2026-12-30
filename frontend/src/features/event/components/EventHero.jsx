import {
  CalendarDays,
  MapPin,
} from 'lucide-react'

import EventStatusBadge from '@/features/event/components/EventStatusBadge'
import { DEFAULT_COVER } from '@/shared/lib/defaultImages'
import { formatEventDateTime } from '@/features/event/lib/events'
import { SITE } from '@/shared/lib/constants'

function MetaItem({ icon: MetaIcon, label, children }) {
  return (
    <div className="flex min-w-0 items-center gap-3.5">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm">
        <MetaIcon size={22} />
      </div>

      <div className="min-w-0">
        <dt className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
          {label}
        </dt>

        <dd className="wrap-break-word text-base font-bold text-on-surface">
          {children}
        </dd>
      </div>
    </div>
  )
}

function EventHero({ event }) {
  return (
    <section className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
      <div className="relative flex min-h-90 flex-col justify-between overflow-hidden bg-on-background sm:min-h-105 lg:min-h-115">
        <img
          src={event.coverImageUrl || DEFAULT_COVER}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/25" />

        <div className="relative flex flex-wrap items-center justify-between gap-3 p-6">
          <span className="rounded-full bg-card px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm">
            Sự kiện CLB
          </span>

          <EventStatusBadge event={event} />
        </div>

        <div className="relative p-6 sm:p-8 lg:p-10">
          <div className="max-w-4xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-fixed sm:text-sm">
              {SITE.name}
            </p>

            <h1 className="text-2xl leading-tight font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {event.name}
            </h1>
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-5 border-t border-surface-dim/50 bg-surface-container-low px-6 py-5 sm:grid-cols-2 sm:px-8">
        <MetaItem icon={CalendarDays} label="Thời gian bắt đầu">
          {formatEventDateTime(event.startAt)}
        </MetaItem>

        <MetaItem icon={CalendarDays} label="Thời gian kết thúc">
          {formatEventDateTime(event.endAt)}
        </MetaItem>

        <MetaItem icon={MapPin} label="Địa điểm">
          {event.location}
        </MetaItem>
      </dl>
    </section>
  )
}

export default EventHero
