import { Wallet } from 'lucide-react'

import { formatCurrency } from '@/features/finance/lib/finance'

import DataLoadError from '@/shared/components/common/DataLoadError'

function FundBalanceCard({
  summary,
  isLoading,
  error,
  onRetry,
}) {
  if (error) {
    return (
      <DataLoadError
        onRetry={onRetry}
        message="Không thể tải tổng quan số dư quỹ CLB."
      />
    )
  }

  return (
    <section className="overflow-hidden rounded-2xl bg-primary px-6 py-7 text-white shadow-card sm:px-8 sm:py-8">
      <div className="flex items-center gap-2 text-sm font-medium text-white/80">
        <Wallet size={18} />
        Số dư quỹ hiện tại
      </div>

      <p className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
        {isLoading
          ? 'Đang tải...'
          : formatCurrency(summary?.currentBalance)}
      </p>

      <p className="mt-2 text-sm text-white/75">
        Số dư quỹ của CLB tại thời điểm hiện tại
      </p>

      {!isLoading && summary && (
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-5 sm:grid-cols-4">
          <div>
            <p className="text-xs text-white/65">
              Số dư đầu kỳ
            </p>

            <p className="mt-1 text-sm font-semibold sm:text-base">
              {formatCurrency(summary.openingBalance)}
            </p>
          </div>

          <div>
            <p className="text-xs text-white/65">
              Tổng thu
            </p>

            <p className="mt-1 text-sm font-semibold sm:text-base">
              {formatCurrency(summary.totalIncome)}
            </p>
          </div>

          <div>
            <p className="text-xs text-white/65">
              Tổng chi
            </p>

            <p className="mt-1 text-sm font-semibold sm:text-base">
              {formatCurrency(summary.totalExpense)}
            </p>
          </div>

          <div>
            <p className="text-xs text-white/65">
              Thu đóng góp
            </p>

            <p className="mt-1 text-sm font-semibold sm:text-base">
              {formatCurrency(summary.contributionIncome)}
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

export default FundBalanceCard