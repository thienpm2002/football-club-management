import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { LoaderCircle, MessageCircle } from 'lucide-react'

import CommentForm from '@/features/media/components/CommentForm'
import CommentItem from '@/features/media/components/CommentItem'
import useMediaComments, { useCommentActions } from '@/features/media/hooks/useMediaComments'
import mediaService from '@/features/media/services/media.service'
import { mediaKeys } from '@/features/media/queries/media.keys'
import useAuthStore from '@/features/auth/stores/auth.store'
import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'
import { getErrorMessage } from '@/shared/lib/errors/api-error'
import { toast } from '@/shared/stores/toast.store'

const CONFIRMS = {
  remove: { title: 'Xóa bình luận?', label: 'Xóa', error: 'Không thể xóa bình luận', destructive: true },
  hide: { title: 'Ẩn bình luận?', label: 'Ẩn', error: 'Không thể ẩn bình luận', destructive: true },
  restore: { title: 'Khôi phục bình luận?', label: 'Khôi phục', error: 'Không thể khôi phục bình luận' },
}

// focusCommentId: bình luận cần làm nổi bật (mở từ thông báo).
function MediaComments({ mediaId, focusCommentId, onFocusDone }) {
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isManager = user?.role === 'CLUB_MANAGER'
  const canComment = isAuthenticated && (isManager || user?.membershipStatus === 'ACTIVE')
  const permissions = { isManager, canComment }

  const { 
    comments, 
    isLoading, 
    error, 
    reload, 
    hasNextPage, 
    isFetchingNextPage, 
    fetchNextPage 
  } = useMediaComments(mediaId)

  const { addComment, moderateComment, isModerating } = useCommentActions(mediaId)
  const [pending, setPending] = useState(null) // { action, commentId }

  // Bình luận từ thông báo có thể nằm ở trang sau nên lấy riêng.
  const focused = useQuery({
    queryKey: mediaKeys.commentDetail(mediaId, user?.id ?? null, focusCommentId),
    queryFn: () => mediaService.getComment(focusCommentId),
    enabled: Boolean(focusCommentId),
  }).data

  const focus = focused && String(focused.mediaId) === String(mediaId) ? focused : null
  const focusRootId = focus ? focus.parentCommentId ?? focus.id : null
  const rootMissing = focusRootId != null && !comments.some((comment) => comment.id === focusRootId)

  // Luồng cần xem nằm ở trang sau thì tải tiếp cho đến khi thấy.
  useEffect(() => {
    if (rootMissing && hasNextPage && !isFetchingNextPage && !error) fetchNextPage()
  }, [rootMissing, hasNextPage, isFetchingNextPage, error, fetchNextPage])

  const confirm = CONFIRMS[pending?.action]

  async function handleConfirm() {
    try {
      await moderateComment(pending)
    } catch (err) {
      toast.error(confirm.error, getErrorMessage(err))
    } finally {
      setPending(null)
    }
  }

  const itemProps = {
    focus,
    onFocusDone,
    permissions,
    onReply: addComment,
    onModerate: (action, commentId) => setPending({ action, commentId }),
    disabled: isModerating,
  }

  function renderList() {
    if (isLoading) {
      return (
        <div className="space-y-2" aria-busy="true">
          {[1, 2].map((key) => (
            <div key={key} className="h-14 animate-pulse rounded-lg bg-surface-container-low" />
          ))}
        </div>
      )
    }

    if (error && comments.length === 0) {
      return (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-container-low p-3 text-body-sm text-on-surface-variant">
          Không tải được bình luận.
          <Button type="button" variant="soft" size="sm" onClick={reload}>Thử lại</Button>
        </div>
      )
    }

    if (comments.length === 0) {
      return (
        <p className="rounded-lg bg-surface-container-low p-3 text-body-sm text-on-surface-variant">
          Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ cảm nhận!
        </p>
      )
    }

    return (
      <>
        <ul className="space-y-2">
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} {...itemProps} />
          ))}
        </ul>

        {hasNextPage && (
          <Button
            type="button"
            variant="soft"
            size="cta"
            className="w-full"
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
          >
            {isFetchingNextPage && <LoaderCircle className="animate-spin" />}
            Xem thêm bình luận
          </Button>
        )}
      </>
    )
  }

    return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-label-md font-bold tracking-wider text-on-surface uppercase">
        <MessageCircle size={18} className="text-primary" />
        Bình luận
      </h3>

      {canComment || !isAuthenticated ? (
        <CommentForm canComment={canComment} onSubmit={(content) => addComment({ content })} />
      ) : (
        <p className="rounded-lg bg-surface-container-low p-3 text-body-sm text-on-surface-variant">
          Chỉ thành viên CLB mới được bình luận.
        </p>
      )}

      {renderList()}

      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(open) => !open && setPending(null)}
        title={confirm?.title}
        confirmLabel={confirm?.label}
        destructive={confirm?.destructive}
        isLoading={isModerating}
        onConfirm={handleConfirm}
      />
    </section>
  )
}

export default MediaComments