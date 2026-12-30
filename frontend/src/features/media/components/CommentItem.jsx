import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, LoaderCircle, Trash2 } from 'lucide-react'

import CommentForm from '@/features/media/components/CommentForm'
import { useCommentReplies } from '@/features/media/hooks/useMediaComments'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { Button } from '@/shared/components/ui/button'
import { cn, formatRelativeTime } from '@/shared/lib/utils'

const PLACEHOLDERS = {
  HIDDEN: 'Bình luận đã bị ẩn.',
  DELETED: 'Bình luận đã bị xóa.',
}

// Một nhánh của luồng: nét cong nối vào avatar/nút, nét dọc chạy tiếp nếu chưa phải nhánh cuối.
function Branch({ children }) {
  return (
    <li className="relative pt-3 before:absolute before:top-0 before:-left-7 before:h-7 before:w-6 before:rounded-bl-xl before:border-b before:border-l before:border-outline/40 after:absolute after:inset-y-0 after:-left-7 after:border-l after:border-outline/40 last:after:hidden">
      {children}
    </li>
  )
}

// Một bình luận. Chỉ bình luận gốc mới có danh sách trả lời (backend gộp 1 cấp).
function CommentItem({ comment, isReply = false, focus, onFocusDone, permissions, onReply, onModerate, disabled }) {
  const [isReplying, setIsReplying] = useState(false)
  const [toggled, setToggled] = useState(false) // null = người dùng chưa bấm đóng/mở
  const [hadFocus, setHadFocus] = useState(false)
  const rowRef = useRef(null)

  const isRoot = !isReply && comment.parentCommentId == null
  // Mở từ thông báo: tự mở luồng chứa bình luận cần xem.
  const containsFocus = isRoot && focus?.parentCommentId === comment.id
  if (containsFocus !== hadFocus) {
    setHadFocus(containsFocus)
    if (containsFocus) setToggled(true)
  }
  const showReplies = toggled
  const highlighted = focus?.id === comment.id
  const replies = useCommentReplies(comment.mediaId, comment.id, isRoot && showReplies)

  const isHidden = comment.status === 'HIDDEN'
  const name = comment.author?.displayName ?? 'Thành viên'

  const { hasNextPage, isFetchingNextPage, fetchNextPage, error } = replies
  const focusMissing = containsFocus && showReplies && !replies.comments.some((reply) => reply.id === focus.id)

  useEffect(() => {
    if (focusMissing && hasNextPage && !isFetchingNextPage && !error) fetchNextPage()
  }, [focusMissing, hasNextPage, isFetchingNextPage, error, fetchNextPage])

  useEffect(() => {
    if (highlighted) rowRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [highlighted])

  const hasThread = isRoot && (comment.replyCount > 0 || showReplies)
  const hasBranches = isReplying || hasThread

  async function submitReply(content) {
    await onReply({ content, parentCommentId: comment.id })
    setIsReplying(false)
    if (isRoot) setToggled(true)
  }

  const content = (
    <>
      <div
        ref={rowRef}
        onAnimationEnd={(event) => event.target === event.currentTarget && onFocusDone?.()}
        className={cn(
            'relative flex gap-3',
            highlighted && 'animate-[comment-focus_3s_ease-out_forwards] rounded-lg outline-2 outline-offset-4 outline-transparent',
        )}
      >
        {hasBranches && <span aria-hidden="true" className="absolute top-9 bottom-0 left-4 border-l border-outline/40" />}

        <UserAvatar name={comment.author?.displayName} src={comment.author?.avatarUrl} size="sm" />

        <div className="min-w-0 flex-1">
          {comment.author && (
            <div className="flex items-center justify-between gap-2 text-label-sm font-bold text-on-surface">
              <span className="truncate">{name}</span>
              <span className="shrink-0 text-[11px] font-normal text-on-surface-variant">
                {formatRelativeTime(comment.createdAt)}
              </span>
            </div>
          )}

          {/* Manager vẫn nhận được nội dung của bình luận đã ẩn */}
          {comment.content ? (
            <p className={cn('mt-0.5 wrap-break-word whitespace-pre-line text-body-sm text-on-surface', isHidden && 'opacity-60')}>
              {comment.replyTo && <span className="font-semibold text-primary">@{comment.replyTo.displayName} </span>}
              {comment.content}
            </p>
          ) : (
            <p className="text-body-sm italic text-on-surface-variant">{PLACEHOLDERS[comment.status]}</p>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-on-surface-variant">
            {isHidden && comment.content && <span className="text-error">ĐÃ ẨN</span>}

            {permissions.canComment && comment.status === 'VISIBLE' && (
              <button type="button" className="cursor-pointer hover:text-primary" onClick={() => setIsReplying((v) => !v)}>
                {isReplying ? 'Hủy' : 'Trả lời'}
              </button>
            )}

            {permissions.isManager && comment.status !== 'DELETED' && (
              <button
                type="button"
                disabled={disabled}
                className="flex cursor-pointer items-center gap-1 hover:text-primary disabled:opacity-50"
                onClick={() => onModerate(isHidden ? 'restore' : 'hide', comment.id)}
              >
                {isHidden ? <Eye size={13} /> : <EyeOff size={13} />}
                {isHidden ? 'Khôi phục' : 'Ẩn'}
              </button>
            )}

            {comment.canDelete && (
              <button
                type="button"
                disabled={disabled}
                className="flex cursor-pointer items-center gap-1 hover:text-error disabled:opacity-50"
                onClick={() => onModerate('remove', comment.id)}
              >
                <Trash2 size={13} /> Xóa
              </button>
            )}
          </div>
        </div>
      </div>

      {hasBranches && (
        <ul className="pl-11">
          {isReplying && (
            <Branch>
              <CommentForm canComment autoFocus label={`Trả lời ${name}`} onSubmit={submitReply} />
            </Branch>
          )}

          {hasThread && (
            <Branch>
              <button
                type="button"
                className="flex h-8 cursor-pointer items-center gap-2 text-label-sm font-semibold text-primary hover:underline"
                onClick={() => setToggled(!showReplies)}
              >
                {showReplies ? 'Ẩn trả lời' : `Xem ${comment.replyCount} trả lời`}
                {replies.isLoading && <LoaderCircle className="size-4 animate-spin" />}
              </button>
            </Branch>
          )}

          {showReplies && replies.comments.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              isReply
              focus={focus}
              onFocusDone={onFocusDone}
              permissions={permissions}
              onReply={onReply}
              onModerate={onModerate}
              disabled={disabled}
            />
          ))}

          {showReplies && (replies.error || hasNextPage) && (
            <Branch>
              <Button
                type="button"
                variant="soft"
                size="sm"
                disabled={isFetchingNextPage}
                onClick={() => (hasNextPage ? fetchNextPage() : replies.reload())}
              >
                {hasNextPage ? 'Xem thêm trả lời' : 'Không tải được trả lời. Thử lại'}
              </Button>
            </Branch>
          )}
        </ul>
      )}
    </>
  )

  return isReply ? <Branch>{content}</Branch> : <li>{content}</li>
}

export default CommentItem
