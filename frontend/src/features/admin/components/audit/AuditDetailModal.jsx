import { ArrowRight } from 'lucide-react'

import { AuditActionBadge } from '@/features/admin/components/audit/AuditActionIcon'
import DataLoadError from '@/shared/components/common/DataLoadError'
import Modal from '@/shared/components/common/Modal'
import useAsyncData from '@/shared/hooks/useAsyncData'
import {
  CHANGE_FIELD_LABELS,
  formatChangeValue,
  formatDateTime,
} from '@/features/admin/lib/admin'
import auditRecordService from '@/features/admin/services/auditRecord.service'

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-label-sm font-semibold tracking-wider text-on-surface-variant uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-body-md text-on-surface">{children}</dd>
    </div>
  )
}

function AuditDetailModal({ log, onClose }) {
  const detail = useAsyncData(
    () =>
      log
        ? auditRecordService.getById(log.id)
        : Promise.resolve(null),
    log?.id ?? 'closed',
  )

  const hasCurrentDetail = detail.data?.id === log?.id
  const record = hasCurrentDetail ? detail.data : log
  const isDetailLoading = detail.isFetching && !hasCurrentDetail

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
            <DataLoadError onRetry={detail.reload} />
          ) : isDetailLoading || detail.isLoading ? (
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
                  {formatDateTime(record.occurredAt)}
                </Field>

                <Field label="Hành động">
                  <AuditActionBadge action={record.action} />
                </Field>

                <Field label="Người thực hiện">
                  <span className="font-semibold">
                    {record.actor?.displayName ?? 'Không xác định'}
                  </span>
                  <span className="block text-xs text-on-surface-variant">
                    {record.actor?.email ?? '—'}
                  </span>
                </Field>

                <Field label="Đối tượng bị tác động">
                  <span className="font-semibold">
                    {record.target?.displayName ??
                      record.target?.email ??
                      `${record.targetType} #${record.targetId}`}
                  </span>
                  <span className="block text-xs text-on-surface-variant">
                    {record.targetId}
                  </span>
                </Field>
              </dl>

              <section>
                <h3 className="mb-2 text-label-md font-bold tracking-wider text-on-surface uppercase">
                  Nội dung thay đổi
                </h3>

                {record.changes?.length > 0 ? (
                  <ul className="space-y-2">
                    {record.changes.map((change, index) => (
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
                          {formatChangeValue(change.field, change.before)}
                        </span>

                        <ArrowRight size={16} className="text-outline" />

                        <span className="rounded bg-primary-soft px-2 py-0.5 font-semibold text-primary">
                          {formatChangeValue(change.field, change.after)}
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

              {record.reason && (
                <section>
                  <h3 className="mb-2 text-label-md font-bold tracking-wider text-on-surface uppercase">
                    Lý do / ghi chú
                  </h3>

                  <p className="rounded-lg bg-surface-container-low p-3 text-body-md text-on-surface">
                    {record.reason}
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
