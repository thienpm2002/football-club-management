import { CalendarDays, MapPin, Users } from 'lucide-react'

import EventStatusBadge from '@/features/event/components/EventStatusBadge'
import { EVENT_CATEGORY, formatEventDate } from '@/features/event/lib/events'
import { formatEventTime } from '@/shared/lib/utils'
import { SITE } from '@/shared/lib/constants'

function MetaItem({ icon: MetaIcon, label, children }) {
  return (
    <div className="flex min-w-0 items-center gap-3.5">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm">
        <MetaIcon size={22} />
      </div>
      <div className="min-w-0">
        <dt className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</dt>
        <dd className="text-base font-bold text-on-surface">{children}</dd>
      </div>
    </div>
  )
}

// Banner đầu trang chi tiết: ảnh + tiêu đề + dải thông tin chính.
function EventHero({ event }) {
  const category = EVENT_CATEGORY[event.category] ?? EVENT_CATEGORY.event
  const matchCount = event.matches?.length ?? 0

  return (
    <section className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
      <div className="relative flex min-h-90 flex-col justify-between overflow-hidden bg-surface-dim sm:min-h-105 lg:min-h-115">
        <img src={event.image} alt={event.imageAlt} className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-on-background/85 via-on-background/50 to-on-background/30" />

        <div className="relative flex flex-wrap items-center justify-between gap-3 p-6">
          <span className={`rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm ${category.badgeClass}`}>
            {category.label}
          </span>
          <EventStatusBadge status={event.status} className="px-3.5 py-1.5" />
        </div>

        <div className="relative p-6 sm:p-8 lg:p-10">
          <div className="max-w-4xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-fixed-dim sm:text-sm">
              {SITE.name}
            </p>
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {event.title}
            </h1>
            {event.summary && (
              <p className="max-w-3xl text-sm leading-relaxed text-white/90 sm:text-base">{event.summary}</p>
            )}
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-5 border-t border-surface-dim/50 bg-surface-container-low px-6 py-5 sm:grid-cols-3 sm:px-8">
        <MetaItem icon={CalendarDays} label="Ngày tổ chức">
          {formatEventDate(event.startAt)} • {formatEventTime(event.startAt)}
        </MetaItem>

        <MetaItem icon={MapPin} label="Địa điểm">
          {event.location}
        </MetaItem>

        <MetaItem icon={Users} label={matchCount > 0 ? 'Quy mô hoạt động' : 'Hình thức'}>
          {matchCount > 0 ? `${matchCount} trận đấu` : (event.tag ?? category.label)}
        </MetaItem>
      </dl>
    </section>
  )
}

export default EventHero