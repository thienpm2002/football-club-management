import { ArrowLeft, ReceiptText } from 'lucide-react'
import { Link } from 'react-router-dom'

import ContributionPaymentStatus from '@/features/finance/components/contribution/ContributionPaymentStatus'

import { ROUTES } from '@/routes/paths'

function ContributionDetailHeader({ contribution }) {
  return (
    <div className="mb-6">
      <Link
        to={ROUTES.FINANCE_CONTRIBUTIONS}
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-on-surface-variant transition hover:text-primary"
      >
        <ArrowLeft size={17} />
        Quay lại danh sách khoản đóng
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary-fixed px-2.5 py-1 text-xs font-semibold text-secondary">
              <ReceiptText size={14} />
              Khoản đóng góp
            </span>

            <ContributionPaymentStatus
              status={contribution.status}
              type="contribution"
            />
          </div>

          <h1 className="mt-3 wrap-break-word text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
            Chi tiết khoản đóng góp
          </h1>

          <p className="mt-1 text-sm text-on-surface-variant">
            Mã khoản đóng: #{contribution.id}
          </p>
        </div>
      </div>
    </div>
  )
}

export default ContributionDetailHeader
