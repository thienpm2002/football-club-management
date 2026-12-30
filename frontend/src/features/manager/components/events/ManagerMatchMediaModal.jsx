import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, ExternalLink, Lock, Plus, Trash2, Video } from 'lucide-react'

import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import DataLoadError from '@/shared/components/common/DataLoadError'
import EmptyState from '@/shared/components/common/EmptyState'
import Modal from '@/shared/components/common/Modal'
import { Button } from '@/shared/components/ui/button'
import UploadMediaModal from '@/features/media/components/UploadMediaModal'
import useMediaActions from '@/features/media/hooks/useMediaActions'
import useMediaList from '@/features/media/hooks/useMediaList'
import { formatFileSize } from '@/features/media/lib/media'
import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { formatShortDate } from '@/shared/lib/utils'
import { toast } from '@/shared/stores/toast.store'
import { ROUTES } from '@/routes/paths'

function MatchMediaPanel({ match }) {
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const { items, isLoading, error, reload } = useMediaList(
    { matchId: match.id, mediaType: 'VIDEO', size: 50 },
    { managed: true },
  )
  const actions = useMediaActions()

  const matchLabel = `${match.teamAName} vs ${match.teamBName}`

  async function handleToggleHidden(item) {
    try {
      if (item.isHidden) {
        await actions.restore({ mediaId: item.id })
        toast.success('Đã hiện video', 'Video đã hiển thị lại với mọi người.')
      } else {
        await actions.hide({ mediaId: item.id })
        toast.success('Đã ẩn video', 'Video không còn hiển thị công khai.')
      }
    } catch (err) {
      toast.error('Không thể cập nhật video', getErrorMessage(err))
    }
  }

  async function handleDelete() {
    try {
      await actions.remove(deleting.id)
      toast.success('Đã xóa video', 'Video đã được gỡ khỏi trận đấu.')
      setDeleting(null)
    } catch (err) {
      toast.error('Không thể xóa video', getErrorMessage(err))
    }
  }

  function renderList() {
    if (isLoading) {
      return (
        <div className="space-y-3">
          {[1, 2].map((key) => (
            <div key={key} className="h-16 animate-pulse rounded-lg bg-surface-container-low" />
          ))}
        </div>
      )
    }

    if (error && items.length === 0) {
      return <DataLoadError onRetry={reload} message={getErrorMessage(error, 'Không thể tải danh sách video.')} />
    }

    if (items.length === 0) {
      return (
        <EmptyState
          icon={Video}
          title="Chưa có video"
          description="Trận đấu này chưa có video nào. Hãy tải video đầu tiên lên."
        />
      )
    }

    return (
      <ul className="divide-y divide-surface-dim/50 rounded-xl border border-surface-dim/60">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold text-on-surface">
                <span className="truncate">{item.title}</span>
                {item.isHidden && (
                  <span className="shrink-0 rounded bg-surface-container px-2 py-0.5 text-[10px] font-bold text-on-surface-variant">ĐÃ ẨN</span>
                )}
                {item.isPrivate && <Lock size={14} className="shrink-0 text-outline" />}
              </p>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                {[item.duration, formatFileSize(item.sizeBytes), formatShortDate(item.createdAt)].filter(Boolean).join(' • ')}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Link
                to={`${ROUTES.MATCH_VIDEOS(match.id)}?v=${item.id}`}
                target="_blank"
                aria-label="Mở trang xem video"
                className="flex size-9 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container"
              >
                <ExternalLink size={18} />
              </Link>
              <button
                type="button"
                aria-label={item.isHidden ? 'Hiện video' : 'Ẩn video'}
                disabled={actions.isHiding || actions.isRestoring}
                onClick={() => handleToggleHidden(item)}
                className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container disabled:opacity-50"
              >
                {item.isHidden ? <Eye size={18} /> : <EyeOff size={18} />}
              </button>
              <button
                type="button"
                aria-label="Xóa video"
                onClick={() => setDeleting(item)}
                className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-error hover:bg-surface-container"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
      <div className="flex justify-end">
        <Button type="button" size="cta" onClick={() => setIsUploadOpen(true)}>
          <Plus /> Tải video lên
        </Button>
      </div>

      {renderList()}

      <UploadMediaModal
        open={isUploadOpen}
        context={{ matchId: match.id, label: `Trận đấu ${matchLabel}`, videoOnly: true }}
        onUpload={actions.upload}
        onClose={() => setIsUploadOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xóa video"
        description={deleting ? `Xóa video "${deleting.title}" khỏi trận đấu? Thao tác này không thể hoàn tác.` : ''}
        confirmLabel="Xóa video"
        destructive
        isLoading={actions.isRemoving}
        onConfirm={handleDelete}
      />
    </>
  )
}

// match = null thì đóng.
function ManagerMatchMediaModal({ match, onClose }) {
  return (
    <Modal
      open={Boolean(match)}
      onOpenChange={(next) => !next && onClose()}
      title="Video trận đấu"
      description={match ? `${match.teamAName} vs ${match.teamBName}` : ''}
      className="max-w-2xl"
    >
      {match && <MatchMediaPanel key={match.id} match={match} />}
    </Modal>
  )
}

export default ManagerMatchMediaModal