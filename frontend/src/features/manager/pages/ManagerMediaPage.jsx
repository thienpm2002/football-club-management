import { useEffect, useMemo, useState } from 'react'
import { ImageOff, Upload } from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import DataLoadError from '@/shared/components/common/DataLoadError'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import EmptyState from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'

import ManagerMediaFilters from '@/features/manager/components/media/ManagerMediaFilters'
import ManagerMediaTable from '@/features/manager/components/media/ManagerMediaTable'
import ManagerMediaEditModal from '@/features/manager/components/media/ManagerMediaEditModal'
import UploadMediaModal from '@/features/media/components/UploadMediaModal'
import ManagerMediaViewerActions from '@/features/manager/components/media/ManagerMediaViewerActions'
import MediaViewerModal from '@/features/media/components/MediaViewerModal'

import useEvents from '@/features/event/hooks/useEvents'
import useMediaActions from '@/features/media/hooks/useMediaActions'
import useMediaList from '@/features/media/hooks/useMediaList'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'
import useManagerEventActions from '@/features/manager/hooks/useManagerEventActions'
import useUrlFilters from '@/shared/hooks/useUrlFilters'

import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { toast } from '@/shared/stores/toast.store'

const PAGE_SIZES = [10, 20, 50]
const DEFAULTS = { type: 'ALL', visibility: 'ALL', status: 'ALL', event: 'ALL', page: 1, size: 10 }
const ALLOWED = {
  type: ['ALL', 'IMAGE', 'VIDEO'],
  visibility: ['ALL', 'PUBLIC', 'PRIVATE'],
  status: ['ALL', 'VISIBLE', 'HIDDEN'],
  size: PAGE_SIZES,
}

function ManagerMediaPage() {
  const [search, setSearch] = useState('')
  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const { type, visibility, status, event: eventId, page, size } = filters.values

  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [activeId, setActiveId] = useState(null)

  const debouncedSearch = useDebouncedValue(search)
  const { events } = useEvents()
  const actions = useMediaActions()
  const eventActions = useManagerEventActions()

  const list = useMediaList(
    {
      keyword: debouncedSearch,
      mediaType: type === 'ALL' ? undefined : type,
      visibility: visibility === 'ALL' ? undefined : visibility,
      moderationStatus: status === 'ALL' ? undefined : status,
      eventId: eventId === 'ALL' ? undefined : eventId,
      uploadStatus: 'READY',
      page: page - 1,
      size,
    },
    { managed: true },
  )

  useEffect(() => {
    if (!list.isFetching && list.totalPages > 0 && page > list.totalPages) {
      filters.set({ page: list.totalPages })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.isFetching, list.totalPages, page])

  const eventTitles = useMemo(
    () => Object.fromEntries(events.map((event) => [event.id, event.title])),
    [events],
  )
  const eventsById = useMemo(
    () => Object.fromEntries(events.map((event) => [event.id, event])),
    [events],
  )
  const filterEventOptions = useMemo(
    () => [
      { value: 'ALL', label: 'Tất cả sự kiện' },
      ...events.map((event) => ({ value: String(event.id), label: event.title })),
    ],
    [events],
  )
  const uploadEventOptions = useMemo(
    () => [
      { value: '', label: 'Không gắn sự kiện' },
      ...events.map((event) => ({ value: String(event.id), label: event.title })),
    ],
    [events],
  )

  const activeIndex = list.items.findIndex((item) => item.id === activeId)
  const activeItem = activeIndex >= 0 ? list.items[activeIndex] : null
  const position = {
    index: activeIndex,
    total: list.items.length,
    hasPrev: activeIndex > 0,
    hasNext: activeIndex >= 0 && activeIndex < list.items.length - 1,
  }

  const hasFilters = Boolean(search.trim()) || filters.isFiltered

  function handleSearchChange(value) {
    setSearch(value)
    if (page !== 1) filters.set({ page: 1 })
  }

  function handleReset() {
    setSearch('')
    filters.reset()
  }

  function openEdit(item) {
    setActiveId(null)
    setEditing(item)
  }

  function openDelete(item) {
    setActiveId(null)
    setDeleting(item)
  }

  async function run(task, successTitle, successMessage, errorTitle) {
    try {
      await task()
      toast.success(successTitle, successMessage)
    } catch (error) {
      toast.error(errorTitle, getErrorMessage(error))
    }
  }

  function handleToggleHidden(item) {
    return item.isHidden
      ? run(() => actions.restore({ mediaId: item.id }), 'Đã hiện lại', 'Tệp hiển thị lại với mọi người.', 'Không thể hiện lại')
      : run(() => actions.hide({ mediaId: item.id }), 'Đã ẩn', 'Tệp không còn hiển thị công khai.', 'Không thể ẩn')
  }

  function handleToggleHero(item) {
    return item.homeHero
      ? run(() => actions.unsetHomeHero(item.id), 'Đã bỏ khỏi trang chủ', 'Trang chủ dùng ảnh mặc định.', 'Không thể bỏ ảnh trang chủ')
      : run(() => actions.setHomeHero(item.id), 'Đã đặt ảnh trang chủ', 'Ảnh này sẽ hiển thị ở đầu trang chủ.', 'Không thể đặt ảnh trang chủ')
  }

  function handleToggleCover(item) {
    const isCover = eventsById[item.eventId]?.coverMediaId === item.id

    return isCover
      ? run(() => eventActions.clearEventCover(item.eventId), 'Đã bỏ ảnh bìa', 'Sự kiện dùng ảnh mặc định.', 'Không thể bỏ ảnh bìa')
      : run(
          () => eventActions.setEventCover({ eventId: item.eventId, mediaId: item.id }),
          'Đã đặt ảnh bìa',
          'Ảnh này hiển thị làm ảnh bìa sự kiện.',
          'Không thể đặt ảnh bìa',
        )
  }

  async function handleSaveEdit(values) {
    await actions.update({
      mediaId: editing.id,
      payload: { title: values.title, description: values.description ?? '' },
    })
    toast.success('Đã cập nhật', 'Thông tin đã được lưu.')
    setEditing(null)
  }

  async function handleDelete() {
    await run(() => actions.remove(deleting.id), 'Đã xóa', 'Tệp đã được gỡ khỏi thư viện.', 'Không thể xóa')
    setDeleting(null)
  }

  function renderList() {
    if (list.error && list.items.length === 0) {
      return (
        <div className="p-6">
          <DataLoadError onRetry={list.reload} message={getErrorMessage(list.error, 'Không thể tải thư viện.')} />
        </div>
      )
    }

    if (list.isLoading) {
      return (
        <div className="space-y-3 p-5" aria-busy="true">
          {[1, 2, 3].map((key) => (
            <div key={key} className="h-20 animate-pulse rounded-lg bg-surface-container-low" />
          ))}
        </div>
      )
    }

    if (list.items.length === 0) {
      return (
        <div className="p-6">
          <EmptyState
            icon={ImageOff}
            title={hasFilters ? 'Không tìm thấy ảnh hoặc video' : 'Thư viện chưa có nội dung'}
            description={
              hasFilters
                ? 'Không có tệp nào phù hợp với bộ lọc hiện tại.'
                : 'Tải ảnh hoặc video đầu tiên lên để bắt đầu.'
            }
            action={
              hasFilters ? (
                <Button variant="soft" size="cta" onClick={handleReset}>Đặt lại bộ lọc</Button>
              ) : (
                <Button size="cta" onClick={() => setIsUploadOpen(true)}><Upload /> Tải lên</Button>
              )
            }
          />
        </div>
      )
    }

    return (
      <>
        <ManagerMediaTable
          items={list.items}
          eventTitles={eventTitles}
          isFetching={list.isFetching}
          onOpen={(item) => setActiveId(item.id)}
          onEdit={setEditing}
          isEventCover={(item) => eventsById[item.eventId]?.coverMediaId === item.id}
          onToggleCover={handleToggleCover}
          onToggleHidden={handleToggleHidden}
          onToggleHero={handleToggleHero}
          onDelete={setDeleting}
        />
        <DataTablePagination
          page={page}
          pageSize={size}
          total={list.totalElements}
          pageSizes={PAGE_SIZES}
          noun="tệp"
          onPageChange={(value) => filters.set({ page: value })}
          onPageSizeChange={(value) => filters.set({ size: value })}
        />
      </>
    )
  }

  return (
    <>
      <ManagementPageHeader
        sectionLabel="Quản lý CLB"
        title="Thư viện ảnh"
        description="Tải lên, chỉnh sửa, ẩn hoặc xóa ảnh và video; chọn ảnh hiển thị ở trang chủ."
        actions={
          <Button type="button" size="cta" onClick={() => setIsUploadOpen(true)}>
            <Upload />
            Tải ảnh / video lên
          </Button>
        }
      />

      <ManagerMediaFilters
        search={search}
        onSearchChange={handleSearchChange}
        type={type}
        onTypeChange={(value) => filters.set({ type: value })}
        visibility={visibility}
        onVisibilityChange={(value) => filters.set({ visibility: value })}
        status={status}
        onStatusChange={(value) => filters.set({ status: value })}
        eventId={eventId}
        eventOptions={filterEventOptions}
        onEventChange={(value) => filters.set({ event: value })}
        canReset={hasFilters}
        onReset={handleReset}
        onRefresh={list.reload}
        isFetching={list.isFetching}
      />

      <section className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        {renderList()}
      </section>

      <MediaViewerModal
        item={activeItem}
        eventTitle={activeItem ? eventTitles[activeItem.eventId] : undefined}
        position={position}
        actions={
          activeItem && (
            <ManagerMediaViewerActions
              item={activeItem}
              onEdit={openEdit}
              onToggleHidden={handleToggleHidden}
              onToggleHero={handleToggleHero}
              isEventCover={eventsById[activeItem.eventId]?.coverMediaId === activeItem.id}
              onToggleCover={handleToggleCover}
              onDelete={openDelete}
            />
          )
        }
        onPrev={() => setActiveId(list.items[activeIndex - 1].id)}
        onNext={() => setActiveId(list.items[activeIndex + 1].id)}
        onClose={() => setActiveId(null)}
      />

      <UploadMediaModal
        open={isUploadOpen}
        eventOptions={uploadEventOptions}
        onUpload={actions.upload}
        onClose={() => setIsUploadOpen(false)}
      />

      <ManagerMediaEditModal media={editing} onSubmit={handleSaveEdit} onClose={() => setEditing(null)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xóa ảnh/video"
        description={deleting ? `Xóa "${deleting.title}" khỏi thư viện? Tệp sẽ không còn hiển thị với mọi người.` : ''}
        confirmLabel="Xóa"
        destructive
        isLoading={actions.isRemoving}
        onConfirm={handleDelete}
      />
    </>
  )
}

export default ManagerMediaPage