import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Images, ImageOff, LogIn, RefreshCw, RotateCcw, Upload } from 'lucide-react'

import MediaCard from '@/features/media/components/MediaCard'
import MediaCardSkeleton from '@/features/media/components/MediaCardSkeleton'
import MediaFilters from '@/features/media/components/MediaFilters'
import MediaViewerModal from '@/features/media/components/MediaViewerModal'
import UploadMediaModal from '@/features/media/components/UploadMediaModal'
import EmptyState from '@/shared/components/common/EmptyState'
import PageHeader from '@/shared/components/common/PageHeader'
import Pagination from '@/shared/components/common/Pagination'
import { Button } from '@/shared/components/ui/button'
import { buttonVariants } from '@/shared/components/ui/button-variants'
import useEvents from '@/features/event/hooks/useEvents'
import useMedia from '@/features/media/hooks/useMedia'
import useMediaFilters from '@/features/media/hooks/useMediaFilters'
import { SITE } from '@/shared/lib/constants'
import { MEDIA_PAGE_SIZE, countByType, filterMedia } from '@/features/media/lib/media'
import { ROUTES } from '@/routes/paths'
import useAuthStore from '@/features/auth/stores/auth.store'

function MediaPage() {
  const { items, isLoading, error, reload, addComment, upload } = useMedia()
  const { events } = useEvents()
  const filters = useMediaFilters()
  const toolbarRef = useRef(null)

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const displayName = useAuthStore((state) => state.user?.displayName) ?? 'Thành viên'

  const [activeId, setActiveId] = useState(null)
  const [isUploadOpen, setIsUploadOpen] = useState(false)

  const eventTitles = useMemo(() => Object.fromEntries(events.map((event) => [event.id, event.title])), [events])

  // Chỉ liệt kê sự kiện đã có ảnh/video để tránh chọn ra danh sách trống.
  const eventOptions = useMemo(() => {
    const withMedia = new Set(items.map((item) => item.eventId))
    return [
      { value: 'all', label: 'Tất cả sự kiện & trận đấu' },
      ...events.filter((event) => withMedia.has(event.id)).map((event) => ({ value: String(event.id), label: event.title })),
    ]
  }, [events, items])

  const uploadEventOptions = useMemo(
    () => [
      { value: '', label: 'Chọn sự kiện hoặc trận đấu (không bắt buộc)' },
      ...events.map((event) => ({ value: String(event.id), label: event.title })),
    ],
    [events],
  )

  // Số lượng ở từng tab tính theo sự kiện + từ khóa đang chọn, không phụ thuộc tab.
  const scoped = useMemo(
    () => filterMedia(items, { type: 'all', eventId: filters.eventId, search: filters.search }, eventTitles),
    [items, filters.eventId, filters.search, eventTitles],
  )
  const counts = useMemo(() => countByType(scoped), [scoped])
  const filtered = useMemo(
    () => (filters.type === 'all' ? scoped : scoped.filter((item) => item.type === filters.type)),
    [scoped, filters.type],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / MEDIA_PAGE_SIZE))
  const currentPage = Math.min(filters.page, totalPages)
  const start = (currentPage - 1) * MEDIA_PAGE_SIZE
  const pageItems = filtered.slice(start, start + MEDIA_PAGE_SIZE)

  const activeIndex = filtered.findIndex((item) => item.id === activeId)
  const activeItem = activeIndex >= 0 ? filtered[activeIndex] : null
  const position = {
    index: activeIndex,
    total: filtered.length,
    hasPrev: activeIndex > 0,
    hasNext: activeIndex >= 0 && activeIndex < filtered.length - 1,
  }

  function handlePageChange(page) {
    filters.setPage(page)
    toolbarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleUpload(values) {
    return upload({ ...values, authorName: displayName })
  }

  function handleAddComment(mediaId, content) {
    return addComment(mediaId, content, displayName)
  }

  const actions = isAuthenticated ? (
    <Button size="cta" onClick={() => setIsUploadOpen(true)}>
      <Upload />
      Tải ảnh / video lên
    </Button>
  ) : (
    <Link to={ROUTES.LOGIN} className={buttonVariants({ variant: 'soft', size: 'cta' })}>
      <LogIn />
      Đăng nhập để đóng góp
    </Link>
  )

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

    if (error) {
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

    if (filtered.length === 0) {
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
          {pageItems.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              eventTitle={eventTitles[item.eventId]}
              onOpen={(selected) => setActiveId(selected.id)}
            />
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-4 pt-2 sm:flex-row">
          <p aria-live="polite" className="text-body-sm text-on-surface-variant">
            Hiển thị <span className="font-bold text-on-surface">{start + 1}–{start + pageItems.length}</span> trên tổng
            số <span className="font-bold text-on-surface">{filtered.length}</span> khoảnh khắc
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
        actions={actions}
      />

      <section className="w-full py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div ref={toolbarRef} className="scroll-mt-24">
            <MediaFilters
              type={filters.type}
              eventId={filters.eventId}
              search={filters.search}
              counts={counts}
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
        canComment={isAuthenticated}
        onAddComment={handleAddComment}
        onPrev={() => setActiveId(filtered[activeIndex - 1].id)}
        onNext={() => setActiveId(filtered[activeIndex + 1].id)}
        onClose={() => setActiveId(null)}
      />

      <UploadMediaModal
        open={isUploadOpen}
        eventOptions={uploadEventOptions}
        onUpload={handleUpload}
        onClose={() => setIsUploadOpen(false)}
      />
    </>
  )
}

export default MediaPage