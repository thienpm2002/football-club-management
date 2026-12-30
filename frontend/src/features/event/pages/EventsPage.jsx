import { useEffect, useRef } from 'react'
import {
  CalendarX,
  CircleDot,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'

import EventCard from '@/features/event/components/EventCard'
import EventCardSkeleton from '@/features/event/components/EventCardSkeleton'
import EventFilters from '@/features/event/components/EventFilters'

import EmptyState from '@/shared/components/common/EmptyState'
import PageHeader from '@/shared/components/common/PageHeader'
import Pagination from '@/shared/components/common/Pagination'
import { Button } from '@/shared/components/ui/button'

import useEventFilters from '@/features/event/hooks/useEventFilters'
import useEvents from '@/features/event/hooks/useEvents'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'

import { EVENTS_PAGE_SIZE } from '@/features/event/lib/events'

function EventsPage() {
  const filters = useEventFilters()
  const toolbarRef = useRef(null)

  const debouncedSearch = useDebouncedValue(
    filters.search,
  )

  const {
    events,
    totalElements,
    totalPages: apiTotalPages,
    isLoading,
    error,
    reload,
  } = useEvents({
    keyword: debouncedSearch,
    status:
      filters.status === 'ALL'
        ? undefined
        : filters.status,
    page: filters.page - 1,
    size: EVENTS_PAGE_SIZE,
    sortBy: 'startAt',
    sortDirection: 'DESC',
  })

  const totalPages = Math.max(1, apiTotalPages)
  const currentPage = Math.min(
    filters.page,
    totalPages,
  )

  useEffect(() => {
    if (!isLoading && apiTotalPages > 0 && filters.page > apiTotalPages) {
      filters.setPage(apiTotalPages)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, apiTotalPages, filters.page])

  function handlePageChange(page) {
    filters.setPage(page)

    toolbarRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  function renderContent() {
    if (isLoading) {
      return (
        <div
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
        >
          {Array.from(
            { length: 3 },
            (_, index) => (
              <EventCardSkeleton key={index} />
            ),
          )}
        </div>
      )
    }

    if (error && events.length === 0) {
      return (
        <EmptyState
          icon={CalendarX}
          title="Không tải được danh sách sự kiện"
          description="Đã có lỗi xảy ra khi tải dữ liệu. Vui lòng kiểm tra kết nối mạng và thử lại."
          action={
            <Button
              variant="soft"
              size="cta"
              onClick={reload}
            >
              <RefreshCw />
              Thử lại
            </Button>
          }
        />
      )
    }

    if (events.length === 0) {
      return (
        <EmptyState
          icon={CalendarX}
          title="Không tìm thấy sự kiện phù hợp"
          description="Hiện tại không có sự kiện nào khớp với bộ lọc hoặc từ khóa bạn đã chọn."
          action={
            <Button
              variant="soft"
              size="cta"
              onClick={filters.reset}
            >
              <RotateCcw />
              Đặt lại bộ lọc
            </Button>
          }
        />
      )
    }

    return (
      <>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
            />
          ))}
        </div>

        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onChange={handlePageChange}
        />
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
          <div
            ref={toolbarRef}
            className="scroll-mt-24"
          >
            <EventFilters
              status={filters.status}
              search={filters.search}
              onStatusChange={filters.setStatus}
              onSearchChange={filters.setSearch}
            />
          </div>

          {!isLoading && !error && (
            <p
              aria-live="polite"
              className="text-body-sm text-on-surface-variant"
            >
              {totalElements > 0
                ? `Tìm thấy ${totalElements} sự kiện`
                : 'Không có sự kiện nào'}
            </p>
          )}

          {renderContent()}
        </div>
      </section>
    </>
  )
}

export default EventsPage
