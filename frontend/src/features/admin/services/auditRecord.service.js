import api from '@/api/axios'

import {
  AUDIT_ACTIONS,
  formatAuditTargetType,
} from '@/features/admin/lib/admin'

function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function normalizeChangeField(field) {
  const aliases = {
    accountstatus: 'accountStatus',
    periodmonth: 'periodMonth',
    periodyear: 'periodYear',
    startat: 'startAt',
    endat: 'endAt',
    paymentstatus: 'paymentStatus',
    contributionstatus: 'contributionStatus',
    paymentmethod: 'paymentMethod',
    paymentreference: 'paymentReference',
    providertransactionid: 'providerTransactionId',
    expectedamount: 'expectedAmount',
    receivedamount: 'receivedAmount',
    expensedate: 'expenseDate',
    paidbyid: 'paidById',
    evidenceid: 'evidenceId',
    contenttype: 'contentType',
    sizebytes: 'sizeBytes',
    storagekey: 'storageKey',
  }

  return aliases[field.toLowerCase()] ?? field
}

function isObject(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  )
}

/**
 * Chuẩn hóa changeSummary.
 *
 * Hỗ trợ:
 * { amount: { before: 100, after: 200 } }
 *
 * { status: { old: 'PENDING', new: 'CONFIRMED' } }
 *
 * { amount: 200, note: 'Ghi chú mới' }
 *
 * { description: { changed: true } }
 */
function mapChanges(changeSummary) {
  if (!isObject(changeSummary)) return []

  return Object.entries(changeSummary).map(([rawField, value]) => {
    const field = normalizeChangeField(rawField)

    if (isObject(value)) {
      const hasBeforeAfter =
        Object.hasOwn(value, 'before') ||
        Object.hasOwn(value, 'after')

      const hasOldNew =
        Object.hasOwn(value, 'old') ||
        Object.hasOwn(value, 'new')

      if (hasBeforeAfter || hasOldNew) {
        return {
          field,

          before: Object.hasOwn(value, 'before')
            ? value.before
            : Object.hasOwn(value, 'old')
              ? value.old
              : null,

          after: Object.hasOwn(value, 'after')
            ? value.after
            : Object.hasOwn(value, 'new')
              ? value.new
              : null,
        }
      }

      if (value.changed === true) {
        return {
          field,
          before: null,
          after: 'Đã thay đổi',
        }
      }

      return {
        field,
        before: null,
        after: JSON.stringify(value),
      }
    }

    return {
      field,
      before: null,
      after: value,
    }
  })
}

function getTargetName(record) {
  return (
    record.target?.displayName ??
    record.target?.email ??
    (
      record.targetId != null
        ? `${formatAuditTargetType(record.targetType)} #${record.targetId}`
        : 'Không xác định'
    )
  )
}

function mapAuditRecord(record = {}) {
  const actor = record.actor ?? {}
  const target = record.target ?? {}

  const changes = mapChanges(record.changeSummary)

  const actionLabel =
    AUDIT_ACTIONS[record.action]?.label ??
    record.action ??
    'Hoạt động quản trị'

  const targetName = getTargetName(record)

  return {
    ...record,

    actor: {
      ...actor,
      displayName: actor.displayName ?? 'Không xác định',
    },

    target: {
      ...target,
      displayName: target.displayName ?? targetName,
    },

    summary: changes.length
      ? changes
          .map((change) => {
            const before = change.before ?? '—'
            const after = change.after ?? '—'

            return `${change.field}: ${before} → ${after}`
          })
          .join('; ')
      : `${actionLabel} — ${targetName}`,

    changes,
  }
}

function unwrapData(response) {
  return response?.data ?? response
}

const auditRecordService = {
  /**
   * Danh sách nhật ký.
   */
  async list({
    search = '',
    action = 'ALL',
    targetType = 'ALL',
    range = '7d',
    page = 1,
    pageSize = 10,
    targetId,
    fromDate: customFromDate,
    toDate: customToDate,
  } = {}) {
    let fromDate = customFromDate
    let toDate = customToDate

    if (
      !fromDate &&
      !toDate &&
      (range === '7d' || range === '30d')
    ) {
      const today = new Date()
      const from = new Date(today)

      const days = range === '7d' ? 7 : 30

      from.setDate(from.getDate() - days + 1)

      fromDate = formatDate(from)
      toDate = formatDate(today)
    }

    const response = await api.get('/audit-records', {
      params: {
        keyword: search.trim() || undefined,

        action:
          action === 'ALL'
            ? undefined
            : action,

        targetType:
          targetType === 'ALL'
            ? undefined
            : targetType,

        fromDate,
        toDate,
        targetId,

        page: page - 1,
        size: pageSize,
      },
    })

    const result = unwrapData(response)

    return {
      items: (result?.items ?? []).map(mapAuditRecord),

      total: result?.pagination?.totalElements ?? 0,

      totalPages: result?.pagination?.totalPages ?? 0,

      hasNext: result?.pagination?.hasNext ?? false,

      hasPrevious: result?.pagination?.hasPrevious ?? false,
    }
  },

  /**
   * Nhật ký gần nhất cho Dashboard.
   */
  async recent(limit = 5) {
    const result = await this.list({
      range: 'all',
      page: 1,
      pageSize: limit,
    })

    return result.items
  },

  /**
   * Lịch sử tác động lên một đối tượng.
   * User Detail sử dụng targetType = USER.
   */
  async listByTarget(
    targetId,
    limit = 3,
    targetType = 'USER',
  ) {
    const result = await this.list({
      targetId,
      targetType,
      range: 'all',
      page: 1,
      pageSize: limit,
    })

    return result.items
  },

  /**
   * Chi tiết nhật ký.
   */
  async getById(id) {
    const response = await api.get(`/audit-records/${id}`)

    return mapAuditRecord(unwrapData(response))
  },
}

export default auditRecordService