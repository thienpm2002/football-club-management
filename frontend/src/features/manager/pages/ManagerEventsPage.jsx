import { useEffect, useState } from 'react'
import { Plus, SearchX } from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import EmptyState from '@/shared/components/common/EmptyState'
import DataLoadError from '@/shared/components/common/DataLoadError'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'

import { Button } from '@/shared/components/ui/button'

import ManagerEventFilters from '@/features/manager/components/events/ManagerEventFilters'
import ManagerEventTable from '@/features/manager/components/events/ManagerEventTable'
import ManagerEventFormModal from '@/features/manager/components/events/ManagerEventFormModal'
import ManagerCancelReasonModal from '@/features/manager/components/events/ManagerCancelReasonModal'

import useManagerEvents from '@/features/manager/hooks/useManagerEvents'
import useDebouncedValue from '@/shared/hooks/useDebouncedValue'
import useUrlFilters from '@/shared/hooks/useUrlFilters'

import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { toast } from '@/shared/stores/toast.store'

const PAGE_SIZES = [10, 20, 50]
const DEFAULTS = { status: 'ALL', page: 1, size: 10 }
const ALLOWED = {
  status: ['ALL', 'UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED'],
  size: PAGE_SIZES,
}

function ManagerEventsPage() {
  const [search, setSearch] = useState('')
  const filters = useUrlFilters(DEFAULTS, ALLOWED)
  const { status, page, size } = filters.values

  const [editingEvent, setEditingEvent] = useState(null)
  const [cancelEvent, setCancelEvent] = useState(null)
  const [completeEvent, setCompleteEvent] = useState(null)
  const [isCompleting, setIsCompleting] = useState(false)

  const debouncedSearch = useDebouncedValue(search)

  const manager = useManagerEvents({
    keyword: debouncedSearch,
    status: status === 'ALL' ? undefined : status,
    page: page - 1,
    size,
    sortBy: 'startAt',
    sortDirection: 'DESC',
  })

  useEffect(() => {
    if (!manager.isFetching && manager.totalPages > 0 && page > manager.totalPages) {
      filters.set({ page: manager.totalPages })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manager.isFetching, manager.totalPages, page])

  const hasFilters =
    Boolean(search.trim()) || status !== 'ALL'

  function handleSearchChange(value) {
    setSearch(value)
    if (page !== 1) filters.set({ page: 1 })
  }

  function handleStatusChange(value) {
    filters.set({ status: value })
  }

  function handleReset() {
    setSearch('')
    filters.reset()
  }

  function handleCreate() {
    setEditingEvent({})
  }

  function handleCloseForm(open) {
    if (!open) {
      setEditingEvent(null)
    }
  }

  async function handleSaveEvent(payload) {
    if (editingEvent?.id) {
      // PATCH giữ nguyên endAt nếu không đổi; gửi clearEndAt để xóa rõ ràng.
      const updatePayload = {
        ...payload,
        endAt: payload.endAt || undefined,
        clearEndAt: !payload.endAt,
      }

      await manager.updateEvent({
        eventId: editingEvent.id,
        payload: updatePayload,
      })

      toast.success(
        'Đã cập nhật sự kiện',
        'Thông tin sự kiện đã được lưu.',
      )
    } else {
      await manager.createEvent({
        ...payload,
        endAt: payload.endAt || null,
      })

      toast.success(
        'Đã tạo sự kiện',
        'Sự kiện mới đã được tạo thành công.',
      )
    }

    setEditingEvent(null)
  }

  async function handleCancelEvent(reason) {
    if (!cancelEvent?.id) return

    await manager.cancelEvent({
      eventId: cancelEvent.id,
      reason,
    })

    toast.success(
      'Đã hủy sự kiện',
      'Các trận chưa kết thúc trong sự kiện cũng đã được hủy.',
    )

    setCancelEvent(null)
  }

  async function handleCompleteEvent() {
    if (!completeEvent?.id || isCompleting) return

    setIsCompleting(true)

    try {
      await manager.completeEvent(completeEvent.id)

      toast.success(
        'Đã hoàn thành sự kiện',
        `${completeEvent.name} đã được chuyển sang trạng thái hoàn thành.`,
      )

      setCompleteEvent(null)
    } catch (error) {
      toast.error(
        'Không thể hoàn thành sự kiện',
        getErrorMessage(
          error,
          'Vui lòng kiểm tra các trận đấu chưa hoàn thành và thử lại.',
        ),
      )
    } finally {
      setIsCompleting(false)
    }
  }

  return (
    <>
      <ManagementPageHeader
        sectionLabel="Quản lý CLB"
        title="Quản lý sự kiện"
        description="Tạo và quản lý các sự kiện, theo dõi lịch hoạt động của câu lạc bộ."
        actions={
          <Button
            type="button"
            size="cta"
            onClick={handleCreate}
          >
            <Plus />
            Tạo sự kiện
          </Button>
        }
      />

      <section className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        <div className="p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-on-surface">
              Danh sách sự kiện
            </h2>

            <p className="mt-1 text-sm text-on-surface-variant">
              Xem thông tin, chỉnh sửa và quản lý trạng thái các sự kiện.
              Danh sách trận đấu được quản lý tại trang chi tiết.
            </p>
          </div>

          <ManagerEventFilters
            search={search}
            onSearchChange={handleSearchChange}
            status={status}
            onStatusChange={handleStatusChange}
            canReset={hasFilters}
            onReset={handleReset}
            onRefresh={manager.reload}
            isFetching={manager.isFetching}
          />
        </div>

        {manager.error && manager.items.length === 0 ? (
          <div className="p-6">
            <DataLoadError
              onRetry={manager.reload}
              message={getErrorMessage(
                manager.error,
                'Không thể tải danh sách sự kiện.',
              )}
            />
          </div>
        ) : manager.items.length === 0 && !manager.isLoading ? (
          <div className="px-5 pb-6">
            <EmptyState
              icon={SearchX}
              title={
                hasFilters
                  ? 'Không tìm thấy sự kiện'
                  : 'Chưa có sự kiện nào'
              }
              description={
                hasFilters
                  ? 'Không có sự kiện phù hợp với bộ lọc hiện tại.'
                  : 'Tạo sự kiện đầu tiên để bắt đầu quản lý lịch hoạt động của CLB.'
              }
              action={
                hasFilters ? (
                  <Button
                    type="button"
                    variant="soft"
                    size="cta"
                    onClick={handleReset}
                  >
                    Đặt lại bộ lọc
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="cta"
                    onClick={handleCreate}
                  >
                    <Plus />
                    Tạo sự kiện
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            <ManagerEventTable
              items={manager.items}
              isLoading={manager.isLoading}
              isFetching={manager.isFetching}
              onEdit={setEditingEvent}
              onComplete={setCompleteEvent}
              onCancel={setCancelEvent}
            />

            <DataTablePagination
              page={page}
              pageSize={size}
              total={manager.total}
              pageSizes={PAGE_SIZES}
              noun="sự kiện"
              onPageChange={(next) => filters.set({ page: next })}
              onPageSizeChange={(next) => filters.set({ size: next })}
            />
          </>
        )}
      </section>

      <ManagerEventFormModal
        open={Boolean(editingEvent)}
        event={editingEvent?.id ? editingEvent : null}
        onOpenChange={handleCloseForm}
        onSubmit={handleSaveEvent}
        isSubmitting={
          manager.isCreatingEvent || manager.isUpdatingEvent
        }
      />

      <ManagerCancelReasonModal
        open={Boolean(cancelEvent)}
        onOpenChange={(open) => {
          if (!open) setCancelEvent(null)
        }}
        title="Hủy sự kiện"
        description={cancelEvent?.name}
        onSubmit={handleCancelEvent}
        isSubmitting={manager.isCancellingEvent}
      />

      <ConfirmDialog
        open={Boolean(completeEvent)}
        onOpenChange={(open) => {
          if (!open && !isCompleting) {
            setCompleteEvent(null)
          }
        }}
        title="Hoàn thành sự kiện?"
        description={
          <>
            Sự kiện <strong>{completeEvent?.name}</strong> sẽ chuyển
            sang trạng thái đã hoàn thành.

            <p className="mt-2">
              Hệ thống sẽ kiểm tra điều kiện hoàn thành trước khi lưu.
            </p>
          </>
        }
        confirmLabel="Hoàn thành sự kiện"
        isLoading={isCompleting}
        onConfirm={handleCompleteEvent}
      />
    </>
  )
}

export default ManagerEventsPage
