import { ArrowRight } from 'lucide-react'

import { AuditActionBadge } from '@/features/admin/components/audit/AuditActionIcon'

import DataLoadError from '@/shared/components/common/DataLoadError'
import Modal from '@/shared/components/common/Modal'

import useAuditRecordDetail from '@/features/admin/hooks/useAuditRecordDetail'

import {
  CHANGE_FIELD_LABELS,
  formatAuditTargetStatus,
  formatAuditTargetType,
  formatDateTime,
  formatChangeValue,
} from '@/features/admin/lib/admin'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-label-sm font-semibold tracking-wider text-on-surface-variant uppercase">
        {label}
      </dt>

      <dd className="mt-1 text-body-md text-on-surface">
        {children}
      </dd>
    </div>
  )
}

function AuditDetailModal({ log, onClose }) {
  const detail = useAuditRecordDetail(log)

  return (
    <Modal
      open={Boolean(log)}
      onOpenChange={(open) => !open && onClose()}
      title="Chi tiết nhật ký quản trị"
      description={log ? `Mã bản ghi: ${log.id}` : ''}
      className="max-w-2xl"
    >
      {log && (
        <div className="space-y-5">
          {detail.error ? (
            <DataLoadError
              onRetry={detail.reload}
              message={getErrorMessage(
                detail.error,
                'Không thể tải chi tiết nhật ký quản trị.',
              )}
            />
          ) : detail.isLoading ? (
            <div className="space-y-3" aria-busy="true">
              {[0, 1, 2].map((key) => (
                <div
                  key={key}
                  className="h-12 animate-pulse rounded-lg bg-surface-container"
                />
              ))}
            </div>
          ) : (
            <>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Thời gian">
                  {formatDateTime(detail.record.occurredAt)}
                </Field>

                <Field label="Hành động">
                  <AuditActionBadge
                    action={detail.record.action}
                  />
                </Field>

                <Field label="Người thực hiện">
                  <span className="font-semibold">
                    {detail.record.actor?.displayName ??
                      'Không xác định'}
                  </span>

                  <span className="block text-xs text-on-surface-variant">
                    {detail.record.actor?.email ?? '—'}
                  </span>
                </Field>

                <Field label="Đối tượng bị tác động">
                  <span className="font-semibold">
                    {detail.record.target?.displayName ??
                      detail.record.target?.email ??
                      `${formatAuditTargetType(detail.record.targetType)} #${detail.record.targetId}`}
                  </span>

                  <span className="block text-xs text-on-surface-variant">
                    {formatAuditTargetType(detail.record.targetType)}
                    {' · #'}
                    {detail.record.targetId}
                  </span>
                </Field>

                {detail.record.target?.status && (
                  <Field label="Trạng thái đối tượng">
                    {formatAuditTargetStatus(
                      detail.record.targetType,
                      detail.record.target.status,
                    )}
                  </Field>
                )}
              </dl>

              <section>
                <h3 className="mb-2 text-label-md font-bold tracking-wider text-on-surface uppercase">
                  Nội dung thay đổi
                </h3>

                {detail.record.changes?.length > 0 ? (
                  <ul className="space-y-2">
                    {detail.record.changes.map((change, index) => (
                      <li
                        key={`${change.field}-${index}`}
                        className="flex flex-wrap items-center gap-2 rounded-lg bg-surface-container-low p-3 text-body-md"
                      >
                        <span className="font-semibold text-on-surface">
                          {CHANGE_FIELD_LABELS[change.field] ??
                            change.field}
                          :
                        </span>

                        <span className="rounded bg-surface-container px-2 py-0.5 text-on-surface-variant">
                          {formatChangeValue(
                            change.field,
                            change.before,
                          )}
                        </span>

                        <ArrowRight
                          size={16}
                          className="text-outline"
                        />

                        <span className="rounded bg-primary-soft px-2 py-0.5 font-semibold text-primary">
                          {formatChangeValue(
                            change.field,
                            change.after,
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body-md text-on-surface-variant">
                    Không có thông tin thay đổi chi tiết.
                  </p>
                )}
              </section>

              {detail.record.reason && (
                <section>
                  <h3 className="mb-2 text-label-md font-bold tracking-wider text-on-surface uppercase">
                    Lý do / ghi chú
                  </h3>

                  <p className="rounded-lg bg-surface-container-low p-3 text-body-md text-on-surface">
                    {detail.record.reason}
                  </p>
                </section>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  )
}

export default AuditDetailModal