import { useState } from 'react'
import {
  CalendarDays,
  CircleDot,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'

import MatchCard from '@/features/event/components/MatchCard'
import MatchDetailModal from '@/features/event/components/MatchDetailModal'

import useEventMatches from '@/features/event/hooks/useEventMatches'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

import {
  MATCH_PAGE_SIZE,
  MATCH_STATUS_FILTERS,
} from '@/features/event/lib/matches'

import SearchField from '@/shared/components/common/SearchField'
import SegmentedControl from '@/shared/components/common/SegmentedControl'
import EmptyState from '@/shared/components/common/EmptyState'
import Pagination from '@/shared/components/common/Pagination'

import { Button } from '@/shared/components/ui/button'

function MatchSkeleton() {
  return (
    <div className="animate-pulse space-y-4 rounded-xl border border-surface-dim/60 bg-card p-5">
      <div className="h-4 w-1/3 rounded bg-surface-container" />
      <div className="h-28 rounded-lg bg-surface-container" />
      <div className="h-4 w-1/2 rounded bg-surface-container" />
    </div>
  )
}

function EventMatchesSection({ event }) {
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedMatchId, setSelectedMatchId] = useState(null)

  const debouncedSearch = useDebouncedValue(search)

  const {
    matches,
    totalElements,
    totalPages: apiTotalPages,
    isLoading,
    error,
    reload,
  } = useEventMatches(event.id, {
    keyword: debouncedSearch,
    status: status === 'ALL' ? undefined : status,
    page: page - 1,
    size: MATCH_PAGE_SIZE,
    sortBy: 'startAt',
    sortDirection: 'ASC',
  })

  const totalPages = Math.max(1, apiTotalPages)
  const currentPage = Math.min(page, totalPages)

  if (apiTotalPages > 0 && page > apiTotalPages) {
    setPage(apiTotalPages)
  }

  function handleSearchChange(value) {
    setSearch(value)
    setPage(1)
  }

  function handleStatusChange(value) {
    setStatus(value)
    setPage(1)
  }

  function resetFilters() {
    setSearch('')
    setStatus('ALL')
    setPage(1)
  }

  function renderContent() {
    if (isLoading) {
      return (
        <div className="space-y-4" aria-busy="true">
          {Array.from({ length: 3 }, (_, index) => (
            <MatchSkeleton key={index} />
          ))}
        </div>
      )
    }

    if (error && matches.length === 0) {
      return (
        <EmptyState
          icon={CircleDot}
          title="Không tải được danh sách trận đấu"
          description="Đã có lỗi xảy ra khi tải dữ liệu. Vui lòng kiểm tra kết nối và thử lại."
          action={
            <Button
              variant="soft"
              size="cta"
              onClick={reload}
            >
              <RefreshCw size={16} />
              Thử lại
            </Button>
          }
        />
      )
    }

    if (matches.length === 0) {
      return (
        <EmptyState
          icon={CalendarDays}
          title="Chưa có trận đấu phù hợp"
          description="Sự kiện này chưa có trận đấu hoặc không có trận đấu nào khớp với bộ lọc hiện tại."
          action={
            (search || status !== 'ALL') && (
              <Button
                variant="soft"
                size="cta"
                onClick={resetFilters}
              >
                <RotateCcw size={16} />
                Đặt lại bộ lọc
              </Button>
            )
          }
        />
      )
    }

    return (
      <div className="space-y-4">
        {matches.map((match) => (
          <MatchCard
            key={match.id}
            match={match}
            onViewDetails={setSelectedMatchId}
          />
        ))}

        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onChange={setPage}
        />
      </div>
    )
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-surface-dim/60 pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-primary">
            <CircleDot size={20} />
            <span className="text-xs font-bold uppercase tracking-wider">
              Lịch thi đấu
            </span>
          </div>

          <h2 className="text-xl font-bold text-on-surface sm:text-2xl">
            Danh sách trận đấu
          </h2>

          <p className="mt-1 text-sm text-on-surface-variant">
            Theo dõi lịch thi đấu và kết quả các trận của CLB.
          </p>
        </div>

        {!isLoading && !error && (
          <span className="text-sm font-medium text-on-surface-variant">
            {totalElements} trận đấu
          </span>
        )}
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-surface-dim/60 bg-card p-4 shadow-sm">
        <SegmentedControl
          label="Trạng thái trận đấu"
          options={MATCH_STATUS_FILTERS}
          value={status}
          onChange={handleStatusChange}
        />

        <SearchField
          label="Tìm kiếm trận đấu"
          placeholder="Tìm theo tên đội..."
          value={search}
          onChange={handleSearchChange}
        />
      </div>

      {renderContent()}

      <MatchDetailModal
        matchId={selectedMatchId}
        event={event}
        onClose={() => setSelectedMatchId(null)}
      />
    </section>
  )
}

export default EventMatchesSection
