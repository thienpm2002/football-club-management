import { ReceiptText, WalletCards } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/routes/paths'

import FundBalanceCard from '@/features/finance/components/FundBalanceCard'
import ContributionCampaignSection from '@/features/finance/components/campign/ContributionCampaignSection'
import ExpenseList from '@/features/finance/components/expense/ExpenseList'

import useFinanceSummary from '@/features/finance/hooks/useFinanceSummary'

function FinancePage() {

  const {
    summary,
    isLoading,
    error,
    reload,
  } = useFinanceSummary()

  return (
    <main className="mx-auto w-full max-w-7xl space-y-9 px-4 py-8 sm:px-6 lg:px-8">
      
      <header>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-primary">
              <WalletCards size={18} />
              Tài chính CLB
            </div>

            <h1 className="mt-2 text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-headline-lg">
              Tài chính CLB
            </h1>

            <p className="mt-2 max-w-2xl text-body-md leading-relaxed text-on-surface-variant">
              Theo dõi số dư quỹ, lịch sử thu – chi và các đợt đóng góp của CLB.
            </p>
          </div>

          <Link
            to={ROUTES.FINANCE_CONTRIBUTIONS}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-surface-dim bg-card px-4 text-sm font-semibold text-on-surface transition hover:border-primary hover:bg-primary-soft hover:text-primary"
          >
            <ReceiptText size={17} />
            Khoản đóng góp của tôi
          </Link>
        </div>
      </header>

      <FundBalanceCard
        summary={summary}
        isLoading={isLoading}
        error={error}
        onRetry={reload}
      />

      <ContributionCampaignSection />

      <ExpenseList />
    </main>
  )
}

export default FinancePage