import {
  CalendarCheck,
  Clock3,
  Info,
  UserRound,
} from 'lucide-react'

import RequestStatusBadge from '@/features/membership/components/RequestStatusBadge'
import {
  MEMBERSHIP_REQUEST_MESSAGE_STYLE,
  MEMBERSHIP_REQUEST_STYLES,
} from '@/features/membership/constants/membershipRequestStyles'
import { MEMBERSHIP_REQUEST_STATUS } from '@/features/membership/lib/membership'
import { Button } from '@/shared/components/ui/button'

function formatDateTime(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

function MembershipRequestCard({ request, onCancel }) {
  const styles = MEMBERSHIP_REQUEST_STYLES[request.status]
  const isPending = request.status === MEMBERSHIP_REQUEST_STATUS.PENDING
  const isApproved = request.status === MEMBERSHIP_REQUEST_STATUS.APPROVED
  const isRejected = request.status === MEMBERSHIP_REQUEST_STATUS.REJECTED

  return (
    <article className="rounded-xl border border-outline-variant bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-title-md font-bold text-on-surface">
            Yêu cầu #{request.id}
          </h3>

          <p className="mt-1 flex items-center gap-1.5 text-body-sm text-on-surface-variant">
            <Clock3 size={15} />
            Gửi lúc: {formatDateTime(request.createdAt)}
          </p>
        </div>

        <RequestStatusBadge status={request.status} />
      </div>

      {request.message ? (
        <div className={`mb-4 rounded-lg border p-3.5 ${MEMBERSHIP_REQUEST_MESSAGE_STYLE}`}>
          <p className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Lời nhắn của bạn:
          </p>
          <p className="whitespace-pre-wrap text-body-sm leading-relaxed text-on-surface">
            {request.message}
          </p>
        </div>
      ) : (
        <div className={`mb-4 rounded-lg border p-3.5 ${MEMBERSHIP_REQUEST_MESSAGE_STYLE}`}>
          <p className="text-body-sm italic text-on-surface-variant">
            Bạn không gửi lời nhắn kèm theo yêu cầu này.
          </p>
        </div>
      )}

      {(isApproved || isRejected) && (
        <div className="space-y-3 border-t border-outline-variant/70 pt-3.5">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-body-sm text-on-surface-variant">
            <span className="flex items-center gap-1.5">
              <CalendarCheck size={15} />
              Ngày xét duyệt:
              <strong className="font-medium text-on-surface">
                {formatDateTime(request.reviewedAt)}
              </strong>
            </span>

            {request.reviewer && (
              <span className="flex items-center gap-1.5">
                <UserRound size={15} />
                Người duyệt:
                <strong className="font-medium text-on-surface">
                  {request.reviewer.displayName ?? request.reviewer.name}
                </strong>
              </span>
            )}
          </div>

          {isApproved && (
            <div className={`flex items-start gap-2.5 rounded-lg border p-3.5 ${styles.notice}`}>
              <Info className={`mt-0.5 size-5 shrink-0 ${styles.noticeIcon}`} />
              <p className="text-body-sm leading-relaxed text-on-surface">
                Chúc mừng! Yêu cầu tham gia của bạn đã được chấp nhận.
                Chào mừng bạn đến với CLB Bóng Đá Phú Mỹ.
              </p>
            </div>
          )}

          {isRejected && request.rejectionReason && (
            <div className={`rounded-lg border p-3 ${styles.notice}`}>
              <p className="mb-1 text-label-sm font-semibold text-red-800">
                Lý do từ chối:
              </p>
              <p className="text-body-sm leading-relaxed text-on-surface">
                {request.rejectionReason}
              </p>
            </div>
          )}
        </div>
      )}

      {isPending && (
        <div className="space-y-3">
          <div className={`flex items-start gap-2.5 rounded-lg border p-3.5 ${styles.notice}`}>
            <Info className={`mt-0.5 size-5 shrink-0 ${styles.noticeIcon}`} />
            <p className="text-body-sm leading-relaxed text-on-surface">
              Yêu cầu của bạn đang chờ Ban quản lý câu lạc bộ xét duyệt.
            </p>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={onCancel}
            >
              Hủy yêu cầu
            </Button>
          </div>
        </div>
      )}
    </article>
  )
}

export default MembershipRequestCard