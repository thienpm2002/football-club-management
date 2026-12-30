import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LoaderCircle, PenLine, Send } from 'lucide-react'

import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'
import { buttonVariants } from '@/shared/components/ui/button-variants'
import { COMMENT_MAX_LENGTH } from '@/features/media/lib/media'
import { ROUTES } from '@/routes/paths'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

// Khách chưa đăng nhập chỉ thấy lời mời đăng nhập. onSubmit(content) trả Promise.
function CommentForm({ canComment, onSubmit, label = 'Đóng góp ý kiến', autoFocus = false }) {
  const [content, setContent] = useState('')
  const [isPosting, setIsPosting] = useState(false)
  const [error, setError] = useState('')

  if (!canComment) {
    return (
      <div className="rounded-lg bg-surface-container-low p-4 text-center">
        <p className="mb-3 text-body-sm text-on-surface-variant">Đăng nhập để tham gia bình luận cùng cộng đồng.</p>
        <Link to={ROUTES.LOGIN} className={buttonVariants({ variant: 'soft', size: 'lg' })}>
          Đăng nhập
        </Link>
      </div>
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const value = content.trim()
    if (!value || isPosting) return

    setIsPosting(true)
    setError('')

    try {
      await onSubmit(value)
      setContent('')
    } catch (error) {
      setError(
        getErrorMessage(
          error,
          'Không thể gửi bình luận lúc này. Vui lòng thử lại.',
        ),
      )
    } finally {
      setIsPosting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      <div className="flex items-center gap-1.5 text-label-sm font-bold text-on-surface">
        <PenLine size={16} className="text-primary" />
        {label}
      </div>

      <textarea
        aria-label="Nội dung bình luận"
        autoFocus={autoFocus}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={COMMENT_MAX_LENGTH}
        rows={2}
        placeholder="Viết bình luận của bạn..."
        className="block w-full resize-none rounded-lg border border-surface-dim bg-white p-2.5 text-body-sm text-on-surface outline-none transition-all placeholder:text-outline/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
      />

      {error && <Alert>{error}</Alert>}

      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] text-on-surface-variant">
          {content.length}/{COMMENT_MAX_LENGTH}
        </span>

        <Button type="submit" size="sm" disabled={!content.trim() || isPosting}>
          {isPosting ? <LoaderCircle className="animate-spin" /> : <Send />}
          Gửi bình luận
        </Button>
      </div>
    </form>
  )
}

export default CommentForm