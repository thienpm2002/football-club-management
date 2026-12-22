import { ArrowUpRight, Megaphone } from 'lucide-react'
import { Link } from 'react-router-dom'

import { ROUTES } from '@/routes/paths'

function ContributionCampaignInfo({ contribution }) {
  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-surface-dim/70 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2 border-b border-surface-dim/60 pb-4">
        <Megaphone size={19} className="text-primary" />

        <h2 className="font-bold text-on-surface">
          Đợt đóng góp liên quan
        </h2>
      </div>

      <div className="mt-5 flex-1">
        <p className="text-xs font-medium text-on-surface-variant">
          Tên đợt đóng góp
        </p>

        <h3 className="mt-2 text-lg font-bold leading-snug text-on-surface">
          {contribution.campaignName || 'Chưa cập nhật'}
        </h3>

        <div className="mt-5 rounded-xl bg-surface-container-low p-4">
          <p className="text-xs font-medium text-on-surface-variant">
            Mã đợt đóng góp
          </p>

          <p className="mt-1 font-semibold text-on-surface">
            #{contribution.campaignId}
          </p>
        </div>
      </div>

      <Link
        to={ROUTES.FINANCE_CAMPAIGN_DETAIL(
          contribution.campaignId,
        )}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-container"
      >
        Xem đợt đóng góp
        <ArrowUpRight size={16} />
      </Link>
    </section>
  )
}

export default ContributionCampaignInfo
