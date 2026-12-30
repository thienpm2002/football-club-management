import { useState } from 'react'
import { Plus, SearchX } from 'lucide-react'

import EmptyState from '@/shared/components/common/EmptyState'
import DataLoadError from '@/shared/components/common/DataLoadError'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import { Button } from '@/shared/components/ui/button'
import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { toast } from '@/shared/stores/toast.store'

import useEventDisplayStatus from '@/features/event/hooks/useEventDisplayStatus'
import useManagerEventActions from '@/features/manager/hooks/useManagerEventActions'
import useManagerEventMatches, { MATCH_PAGE_SIZES } from '@/features/manager/hooks/useManagerEventMatches'

import ManagerMatchTable from './ManagerMatchTable'
import ManagerMatchFormModal from './ManagerMatchFormModal'
import ManagerMatchResultModal from './ManagerMatchResultModal'
import ManagerCancelReasonModal from './ManagerCancelReasonModal'
import ManagerMatchFilters from './ManagerMatchFilters'
import ManagerMatchMediaModal from './ManagerMatchMediaModal'

function ManagerEventMatches({ event }) {
  const [formMatch, setFormMatch] = useState(null)
  const [resultMatch, setResultMatch] = useState(null)
  const [cancelMatch, setCancelMatch] = useState(null)
  const [mediaMatch, setMediaMatch] = useState(null)

  const manager = useManagerEventActions()
  const eventStatus = useEventDisplayStatus(event)
  const canCreate = ['upcoming', 'ongoing'].includes(eventStatus)

  const query = useManagerEventMatches(event.id)
  
  async function handleSave(payload) {
    if (formMatch.id) {
      await manager.updateMatch({ matchId: formMatch.id, payload })
      toast.success('Đã cập nhật trận đấu', 'Thông tin trận đấu đã được lưu.')
    } else {
      await manager.createMatch({ eventId: event.id, payload })
      toast.success('Đã thêm trận đấu', 'Trận đấu mới đã được tạo.')
    }
    setFormMatch(null)
  }

  async function handleResult(payload) {
    await manager.updateMatchResult({ matchId: resultMatch.id, payload })
    toast.success('Đã lưu tỷ số', 'Trận đấu đã kết thúc.')
    setResultMatch(null)
  }

  async function handleCancel(reason) {
    await manager.cancelMatch({ matchId: cancelMatch.id, reason })
    toast.success('Đã hủy trận đấu', 'Trạng thái trận đấu đã được cập nhật.')
    setCancelMatch(null)
  }

  const createButton = canCreate && (
    <Button type="button" size="cta" onClick={() => setFormMatch({})}>
      <Plus /> Thêm trận đấu
    </Button>
  )

  function renderList() {
    if (query.error && query.matches.length === 0) {
      return (
        <div className="p-6">
          <DataLoadError onRetry={query.reload} message={getErrorMessage(query.error, 'Không thể tải danh sách trận đấu.')} />
        </div>
      )
    }
    if (query.isLoading) {
      return (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((key) => (
            <div key={key} className="h-16 animate-pulse rounded-lg bg-surface-container-low" />
          ))}
        </div>
      )
    }
    if (query.matches.length === 0) {
      return (
        <div className="p-6">
          <EmptyState
            icon={SearchX}
            title={query.isFiltered ? 'Không tìm thấy trận đấu' : 'Chưa có trận đấu'}
            description={query.isFiltered ? 'Không có trận đấu phù hợp với bộ lọc hiện tại.' : 'Sự kiện này chưa có trận đấu nào.'}
            action={query.isFiltered ? <Button variant="soft" size="cta" onClick={query.resetFilters}>Đặt lại bộ lọc</Button> : createButton}
          />
        </div>
      )
    }
    return (
      <>
        <ManagerMatchTable
          items={query.matches}
          isFetching={query.isFetching}
          eventStatus={eventStatus}
          onEdit={setFormMatch}
          onResult={setResultMatch}
          onCancel={setCancelMatch}
          onMedia={setMediaMatch}
        />
        <DataTablePagination
          page={query.page}
          pageSize={query.size}
          total={query.totalElements}
          pageSizes={MATCH_PAGE_SIZES}
          noun="trận đấu"
          onPageChange={query.changePage}
          onPageSizeChange={query.changePageSize}
        />
      </>
    )
  }

  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-on-surface">Danh sách trận đấu</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Theo dõi lịch thi đấu và kết quả trong sự kiện này.</p>
        </div>
        {createButton}
      </div>

      <ManagerMatchFilters
        search={query.keyword}
        onSearchChange={query.setKeyword}
        status={query.status}
        onStatusChange={query.setStatus}
        canReset={query.isFiltered}
        onReset={query.resetFilters}
        onRefresh={query.reload}
        isFetching={query.isFetching}
      />

      <div className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        {renderList()}
      </div>

      <ManagerMatchFormModal
        open={Boolean(formMatch)}
        match={formMatch?.id ? formMatch : null}
        event={event}
        onOpenChange={(open) => !open && setFormMatch(null)}
        onSubmit={handleSave}
        isSubmitting={manager.isCreatingMatch || manager.isUpdatingMatch}
      />
      
      <ManagerMatchResultModal
        open={Boolean(resultMatch)}
        match={resultMatch}
        onOpenChange={(open) => !open && setResultMatch(null)}
        onSubmit={handleResult}
        isSubmitting={manager.isUpdatingResult}
      />

      <ManagerCancelReasonModal
        open={Boolean(cancelMatch)}
        onOpenChange={(open) => !open && setCancelMatch(null)}
        title="Hủy trận đấu"
        description={cancelMatch ? `${cancelMatch.teamAName} vs ${cancelMatch.teamBName}` : ''}
        onSubmit={handleCancel}
        isSubmitting={manager.isCancellingMatch}
      />

      <ManagerMatchMediaModal match={mediaMatch} onClose={() => setMediaMatch(null)} />
    </section>
  )
}

export default ManagerEventMatches
