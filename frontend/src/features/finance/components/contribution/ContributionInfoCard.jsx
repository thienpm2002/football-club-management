import {
  CalendarClock,
  CheckCircle2,
  FileText,
  Hash,
  Wallet,
} from 'lucide-react'

import ContributionPaymentStatus from '@/features/finance/components/contribution/ContributionPaymentStatus'

import {
  CONTRIBUTION_TYPE,
  formatCurrency,
  formatDateTime,
} from '@/features/finance/lib/finance'

function InfoRow({ label, children }) {
  return (
    <div className="flex flex-col justify-between gap-1 border-b border-surface-dim/50 py-3 last:border-0 sm:flex-row sm:items-center sm:gap-4">
      <span className="text-sm text-on-surface-variant">
        {label}
      </span>

      <div className="text-sm font-semibold text-on-surface sm:text-right">
        {children}
      </div>
    </div>
  )
}

function ContributionInfoCard({ contribution }) {
  return (
    <section className="min-w-0 rounded-2xl border border-surface-dim/70 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2 border-b border-surface-dim/60 pb-4">
        <FileText size={19} className="text-primary" />

        <h2 className="font-bold text-on-surface">
          Thông tin khoản đóng góp
        </h2>
      </div>

      <div className="mt-2">
        <InfoRow label="Mã khoản đóng góp">
          <span className="inline-flex items-center gap-1.5">
            <Hash size={14} />
            #{contribution.id}
          </span>
        </InfoRow>

        <InfoRow label="Tên đợt đóng góp">
          {contribution.campaignName || 'Chưa cập nhật'}
        </InfoRow>

        <InfoRow label="Loại đóng góp">
          {CONTRIBUTION_TYPE[contribution.contributionType] ||
            contribution.contributionType ||
            'Chưa cập nhật'}
        </InfoRow>

        <InfoRow label="Số tiền">
          <span className="inline-flex items-center gap-1.5 text-lg font-bold text-primary">
            <Wallet size={17} />
            {formatCurrency(contribution.amount)}
          </span>
        </InfoRow>

        <InfoRow label="Trạng thái">
          <ContributionPaymentStatus
            status={contribution.status}
            type="contribution"
          />
        </InfoRow>

        <InfoRow label="Ghi chú">
          <span className="whitespace-pre-line font-normal">
            {contribution.note || 'Không có ghi chú'}
          </span>
        </InfoRow>

        {contribution.status === 'CANCELLED' && (
          <InfoRow label="Lý do hủy">
            <span className="whitespace-pre-line font-normal text-error">
              {contribution.cancellationReason ||
                'Không có lý do hủy'}
            </span>
          </InfoRow>
        )}

        <InfoRow label="Thời gian tạo">
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock size={15} />
            {formatDateTime(contribution.createdAt)}
          </span>
        </InfoRow>

        <InfoRow label="Thời gian xác nhận">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 size={15} />
            {contribution.confirmedAt
              ? formatDateTime(contribution.confirmedAt)
              : 'Chưa xác nhận'}
          </span>
        </InfoRow>
      </div>
    </section>
  )
}

export default ContributionInfoCard
