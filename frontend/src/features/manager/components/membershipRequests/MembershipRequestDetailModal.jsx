import { Check, X } from 'lucide-react'

import RequestStatusBadge from '@/features/membership/components/RequestStatusBadge'
import DataLoadError from '@/shared/components/common/DataLoadError'
import Modal from '@/shared/components/common/Modal'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { Button } from '@/shared/components/ui/button'
import { formatEventTime, formatShortDate } from '@/shared/lib/utils'

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-label-sm font-semibold tracking-wide text-on-surface-variant uppercase">
        {label}
      </dt>
      <dd className="mt-1 wrap-break-word text-body-md text-on-surface">
        {children || '—'}
      </dd>
    </div>
  )
}

function MembershipRequestDetailModal({
  open,
  request,
  loading,
  error,
  isProcessing,
  onRetry,
  onClose,
  onApprove,
  onReject,
}) {
  const sender = request?.sender
  const reviewer = request?.reviewer
  const isPending = request?.status === 'PENDING'

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && !isProcessing && onClose()}
      title="Chi tiết yêu cầu tham gia"
      description={request ? `Mã yêu cầu: ${request.id}` : ''}
      className="max-w-2xl"
    >
      {error ? (
        <DataLoadError onRetry={onRetry} />
      ) : loading || !request ? (
        <div className="space-y-4" aria-busy="true">
          <div className="h-16 animate-pulse rounded-lg bg-surface-container" />
          <div className="h-28 animate-pulse rounded-lg bg-surface-container" />
          <div className="h-20 animate-pulse rounded-lg bg-surface-container" />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex min-w-0 items-center gap-3 rounded-lg bg-surface-container-low p-4">
            <UserAvatar
              src={sender?.avatarUrl}
              name={sender?.displayName}
              size="lg"
            />

            <div className="min-w-0 flex-1">
              <p className="wrap-break-word text-body-md font-bold text-on-surface">
                {sender?.displayName ?? 'Người dùng'}
              </p>
              <p className="break-all text-body-sm text-on-surface-variant">
                {sender?.email ?? '—'}
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Mã người dùng: {sender?.id ?? '—'}
              </p>
            </div>

            <RequestStatusBadge status={request.status} />
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailField label="Ngày gửi">
              {formatShortDate(request.createdAt)}{' '}
              {formatEventTime(request.createdAt)}
            </DetailField>

            <DetailField label="Trạng thái">
              <RequestStatusBadge status={request.status} />
            </DetailField>

            <DetailField label="Người xử lý">
              {reviewer?.displayName}
              {reviewer?.email && (
                <span className="block text-xs text-on-surface-variant">
                  {reviewer.email}
                </span>
              )}
            </DetailField>

            <DetailField label="Thời gian xử lý">
              {request.reviewedAt
                ? `${formatShortDate(request.reviewedAt)} ${formatEventTime(request.reviewedAt)}`
                : 'Chưa xử lý'}
            </DetailField>
          </dl>

          <section>
            <h3 className="mb-2 text-label-md font-bold tracking-wide text-on-surface uppercase">
              Lời nhắn của người gửi
            </h3>

            <p className="min-h-20 whitespace-pre-wrap wrap-break-word rounded-lg bg-surface-container-low p-4 text-body-md leading-relaxed text-on-surface">
              {request.message || 'Người gửi không để lại lời nhắn.'}
            </p>
          </section>

          {request.rejectionReason && (
            <section>
              <h3 className="mb-2 text-label-md font-bold tracking-wide text-on-surface uppercase">
                Lý do từ chối
              </h3>

              <p className="whitespace-pre-wrap wrap-break-word rounded-lg bg-error-container/40 p-4 text-body-md text-on-surface">
                {request.rejectionReason}
              </p>
            </section>
          )}

          {isPending && (
            <div className="flex flex-col-reverse justify-end gap-2 border-t border-surface-dim/50 pt-4 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={onReject}
                disabled={isProcessing}
              >
                <X />
                Từ chối
              </Button>

              <Button
                type="button"
                onClick={onApprove}
                disabled={isProcessing}
              >
                <Check />
                Chấp nhận yêu cầu
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

export default MembershipRequestDetailModal