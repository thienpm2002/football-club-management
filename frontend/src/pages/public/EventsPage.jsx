import { useMemo, useRef } from 'react'
import { CalendarX, CircleDot, RefreshCw, RotateCcw } from 'lucide-react'

import EventCard from '@/components/events/EventCard'
import EventCardSkeleton from '@/components/events/EventCardSkeleton'
import EventFilters from '@/components/events/EventFilters'
import EmptyState from '@/components/shared/EmptyState'
import PageHeader from '@/components/shared/PageHeader'
import Pagination from '@/components/shared/Pagination'
import { Button } from '@/components/ui/button'
import useEventFilters from '@/hooks/useEventFilters'
import useEvents from '@/hooks/useEvents'
import { EVENTS_PAGE_SIZE, filterEvents } from '@/lib/events'

function EventsPage() {
  const { events, isLoading, error, reload } = useEvents()
  const filters = useEventFilters()
  const toolbarRef = useRef(null)

  const filtered = useMemo(
    () =>
      filterEvents(events, {
        category: filters.category,
        timing: filters.timing,
        search: filters.search,
      }),
    [events, filters.category, filters.timing, filters.search],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / EVENTS_PAGE_SIZE))
  const currentPage = Math.min(filters.page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * EVENTS_PAGE_SIZE, currentPage * EVENTS_PAGE_SIZE)

  function handlePageChange(page) {
    filters.setPage(page)
    toolbarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function renderContent() {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      )
    }

    if (error) {
      return (
        <EmptyState
          icon={CalendarX}
          title="Không tải được danh sách hoạt động"
          description="Đã có lỗi xảy ra khi tải dữ liệu. Vui lòng kiểm tra kết nối mạng và thử lại."
          action={
            <Button variant="soft" size="cta" onClick={reload}>
              <RefreshCw />
              Thử lại
            </Button>
          }
        />
      )
    }

    if (filtered.length === 0) {
      return (
        <EmptyState
          icon={CalendarX}
          title="Không tìm thấy sự kiện hoặc trận đấu phù hợp"
          description="Hiện tại không có hoạt động nào khớp với từ khóa hoặc bộ lọc bạn đã chọn. Vui lòng thử bộ lọc khác hoặc đặt lại."
          action={
            <Button variant="soft" size="cta" onClick={filters.reset}>
              <RotateCcw />
              Đặt lại bộ lọc tìm kiếm
            </Button>
          }
        />
      )
    }

    return (
      <>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {pageItems.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>

        <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} />
      </>
    )
  }

  return (
    <>
      <PageHeader
        icon={CircleDot}
        badge="Hoạt động sân cỏ & giao lưu phong trào"
        title="Sự kiện & Trận đấu"
        description="Nơi người hâm mộ và các thành viên dễ dàng theo dõi lịch thi đấu giao hữu phong trào, lịch tập luyện và các sự kiện sinh hoạt của CLB."
      />

      <section className="w-full py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div ref={toolbarRef} className="scroll-mt-24">
            <EventFilters
              category={filters.category}
              timing={filters.timing}
              search={filters.search}
              onCategoryChange={filters.setCategory}
              onTimingChange={filters.setTiming}
              onSearchChange={filters.setSearch}
            />
          </div>

          {!isLoading && !error && (
            <p aria-live="polite" className="text-body-sm text-on-surface-variant">
              {filtered.length > 0 ? `Hiển thị ${filtered.length} hoạt động` : 'Không có hoạt động nào'}
            </p>
          )}

          {renderContent()}
        </div>
      </section>
    </>
  )
}

export default EventsPage