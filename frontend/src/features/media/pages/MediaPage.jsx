import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Images, ImageOff, RefreshCw, RotateCcw } from 'lucide-react'

import MediaCard from '@/features/media/components/MediaCard'
import MediaCardSkeleton from '@/features/media/components/MediaCardSkeleton'
import MediaFilters from '@/features/media/components/MediaFilters'
import MediaViewerModal from '@/features/media/components/MediaViewerModal'
import EmptyState from '@/shared/components/common/EmptyState'
import PageHeader from '@/shared/components/common/PageHeader'
import Pagination from '@/shared/components/common/Pagination'
import { Button } from '@/shared/components/ui/button'
import useEvents from '@/features/event/hooks/useEvents'
import useMediaList from '@/features/media/hooks/useMediaList'
import useMediaFilters from '@/features/media/hooks/useMediaFilters'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'
import { SITE } from '@/shared/lib/constants'
import { MEDIA_PAGE_SIZE, MEDIA_TYPE_PARAMS } from '@/features/media/lib/media'
import { ROUTES } from '@/routes/paths'

function MediaPage() {
  const navigate = useNavigate()
  const filters = useMediaFilters()
  const toolbarRef = useRef(null)

  const { events } = useEvents()

  const debouncedSearch = useDebouncedValue(filters.search)

  const {
    items,
    totalElements,
    totalPages: apiTotalPages,
    isLoading,
    error,
    reload,
  } = useMediaList({
    keyword: debouncedSearch,
    mediaType: MEDIA_TYPE_PARAMS[filters.type],
    hasMatch: filters.type === 'match' || undefined,
    eventId: filters.eventId === 'all' ? undefined : filters.eventId,
    page: filters.page - 1,
    size: MEDIA_PAGE_SIZE,
  })

  const [activeId, setActiveId] = useState(null)

  const eventTitles = useMemo(
    () => Object.fromEntries(events.map((event) => [event.id, event.title])),
    [events],
  )

  const eventOptions = useMemo(
    () => [
      { value: 'all', label: 'Tất cả sự kiện & trận đấu' },
      ...events.map((event) => ({ value: String(event.id), label: event.title })),
    ],
    [events],
  )

  const totalPages = Math.max(1, apiTotalPages)
  const currentPage = Math.min(filters.page, totalPages)
  const start = (currentPage - 1) * MEDIA_PAGE_SIZE

  // Xóa media làm hết trang cuối thì lùi về trang cuối còn dữ liệu.
  useEffect(() => {
    if (apiTotalPages > 0 && filters.page > apiTotalPages) filters.setPage(apiTotalPages)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiTotalPages, filters.page])

  const activeIndex = items.findIndex((item) => item.id === activeId)
  const activeItem = activeIndex >= 0 ? items[activeIndex] : null
  const position = {
    index: activeIndex,
    total: items.length,
    hasPrev: activeIndex > 0,
    hasNext: activeIndex >= 0 && activeIndex < items.length - 1,
  }

  function handlePageChange(page) {
    filters.setPage(page)
    toolbarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Video của một trận -> trang video trận; còn lại mở modal xem.
  function handleOpen(item) {
    if (item.type === 'video' && item.matchId) {
      navigate(`${ROUTES.MATCH_VIDEOS(item.matchId)}?v=${item.id}`)
      return
    }
    setActiveId(item.id)
  }

  function renderContent() {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: MEDIA_PAGE_SIZE }, (_, index) => (
            <MediaCardSkeleton key={index} />
          ))}
        </div>
      )
    }

    if (error && items.length === 0) {
      return (
        <EmptyState
          icon={ImageOff}
          title="Không tải được thư viện"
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

    if (items.length === 0) {
      return (
        <EmptyState
          icon={ImageOff}
          title="Không tìm thấy khoảnh khắc phù hợp"
          description="Chưa có ảnh hoặc video nào khớp với bộ lọc hay từ khóa bạn chọn. Hãy thử bộ lọc khác hoặc đặt lại."
          action={
            <Button variant="soft" size="cta" onClick={filters.reset}>
              <RotateCcw />
              Đặt lại bộ lọc
            </Button>
          }
        />
      )
    }

    return (
      <>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              eventTitle={eventTitles[item.eventId]}
              onOpen={handleOpen}
            />
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-4 pt-2 sm:flex-row">
          <p aria-live="polite" className="text-body-sm text-on-surface-variant">
            Hiển thị <span className="font-bold text-on-surface">{start + 1}–{start + items.length}</span> trên tổng
            số <span className="font-bold text-on-surface">{totalElements}</span> khoảnh khắc
          </p>

          <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} />
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        icon={Images}
        badge="Khoảnh khắc sân cỏ & cộng đồng"
        title="Khoảnh khắc của chúng ta"
        description={`Lưu giữ những hình ảnh và video về các trận đấu, hoạt động sinh hoạt và kỷ niệm đáng nhớ của ${SITE.name}.`}
      />

      <section className="w-full py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div ref={toolbarRef} className="scroll-mt-24">
            <MediaFilters
              type={filters.type}
              eventId={filters.eventId}
              search={filters.search}
              eventOptions={eventOptions}
              onTypeChange={filters.setType}
              onEventChange={filters.setEventId}
              onSearchChange={filters.setSearch}
            />
          </div>

          {renderContent()}
        </div>
      </section>

      <MediaViewerModal
        item={activeItem}
        eventTitle={activeItem ? eventTitles[activeItem.eventId] : undefined}
        position={position}
        onPrev={() => setActiveId(items[activeIndex - 1].id)}
        onNext={() => setActiveId(items[activeIndex + 1].id)}
        onClose={() => setActiveId(null)}
      />
    </>
  )
}

export default MediaPage