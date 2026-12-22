import { CalendarDays, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  CAMPAIGN_STATUS,
  CAMPAIGN_TYPE,
  formatDate,
  getCampaignPeriod,
} from '@/features/finance/lib/finance'

import { ROUTES } from '@/routes/paths'

function ContributionCampaignCard({ campaign }) {
  const status = CAMPAIGN_STATUS[campaign.status]

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-surface-dim/70 bg-white p-5 shadow-sm transition hover:border-primary/40 hover:shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-secondary-fixed px-2 py-1 text-xs font-semibold text-secondary">
            {CAMPAIGN_TYPE[campaign.campaignType] ?? 'Đóng góp'}
          </span>

          {campaign.campaignType === 'MONTHLY' && (
            <span className="text-xs text-on-surface-variant">
              {getCampaignPeriod(campaign)}
            </span>
          )}
        </div>

        {status && (
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
          >
            {status.label}
          </span>
        )}
      </div>

      <div className="mt-4 flex-1">
        <h3 className="text-lg font-bold leading-snug text-on-surface">
          {campaign.name}
        </h3>

        <p className="mt-2 line-clamp-3 min-h-18 text-sm leading-relaxed text-on-surface-variant">
          {campaign.description || 'Chưa có mô tả cho đợt đóng góp này.'}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-surface-dim/60 pt-4 text-xs text-on-surface-variant">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={14} />
          {formatDate(campaign.startAt)}
        </span>

        {campaign.endAt && (
          <span>
            đến {formatDate(campaign.endAt)}
          </span>
        )}
      </div>

      <div className="mt-4 flex justify-end">
        <Link
          to={ROUTES.FINANCE_CAMPAIGN_DETAIL(campaign.id)}
          className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-container"
        >
          Xem chi tiết
          <ChevronRight size={16} />
        </Link>
      </div>
    </article>
  )
}

export default ContributionCampaignCard