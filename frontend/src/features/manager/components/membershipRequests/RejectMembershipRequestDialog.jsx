import { useState } from 'react'

import Modal from '@/shared/components/common/Modal'
import TextAreaField from '@/shared/components/common/TextAreaField'
import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function RejectMembershipRequestDialog({
  open,
  onClose,
  onSubmit,
  isSubmitting,
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  function handleClose() {
    if (isSubmitting) return

    setReason('')
    setError('')
    onClose()
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    setError('')

    try {
      await onSubmit(reason.trim())
      setReason('')
      setError('')
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Không thể từ chối yêu cầu lúc này. Vui lòng thử lại.',
        ),
      )
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && handleClose()}
      title="Từ chối yêu cầu tham gia"
      description="Bạn có thể ghi rõ lý do để người gửi hiểu quyết định của câu lạc bộ."
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <TextAreaField
          id="membership-rejection-reason"
          label="Lý do từ chối"
          hint={`${reason.length}/500`}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Nhập lý do từ chối (không bắt buộc)..."
          rows={4}
          maxLength={500}
          disabled={isSubmitting}
        />

        {error && <Alert>{error}</Alert>}

        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="soft"
            size="cta"
            disabled={isSubmitting}
            onClick={handleClose}
          >
            Hủy
          </Button>

          <Button
            type="submit"
            size="cta"
            variant="destructive"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Đang xử lý...' : 'Xác nhận từ chối'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default RejectMembershipRequestDialog