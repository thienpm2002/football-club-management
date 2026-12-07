import api from '@/api/axios'
import { AUDIT_ACTIONS } from '@/features/admin/lib/admin'

function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// Chuẩn hóa tên field trong changeSummary về tên frontend sử dụng.
function normalizeChangeField(field) {
  if (field === 'role') return 'role'

  if (
    field === 'status' ||
    field === 'accountStatus' ||
    field === 'accountstatus'
  ) {
    return 'accountStatus'
  }

  return field.charAt(0).toLowerCase() + field.slice(1)
}

// Chuyển { oldRole, newRole, oldStatus, newStatus }
// thành mảng thay đổi để modal hiển thị.
function mapChanges(changeSummary = {}) {
  if (!changeSummary || typeof changeSummary !== 'object') return []

  const changes = []
  const consumedKeys = new Set()

  Object.entries(changeSummary).forEach(([key, before]) => {
    if (!key.startsWith('old')) return

    const suffix = key.slice(3)
    const newKey = `new${suffix}`

    if (!Object.prototype.hasOwnProperty.call(changeSummary, newKey)) {
      return
    }

    changes.push({
      field: normalizeChangeField(suffix),
      before,
      after: changeSummary[newKey],
    })

    consumedKeys.add(key)
    consumedKeys.add(newKey)
  })

  // Giữ lại những trường không nằm trong cặp old/new,
  // tránh làm mất dữ liệu nếu backend bổ sung field.
  Object.entries(changeSummary).forEach(([field, value]) => {
    if (consumedKeys.has(field)) return

    changes.push({
      field: normalizeChangeField(field),
      before: null,
      after: value,
    })
  })

  return changes
}

function getTargetName(record) {
  return (
    record.target?.displayName ??
    record.target?.email ??
    (record.targetId != null
      ? `${record.targetType ?? 'Đối tượng'} #${record.targetId}`
      : 'Không xác định')
  )
}

// DTO danh sách và DTO chi tiết được chuẩn hóa cùng một cấu trúc.
function mapAuditRecord(record = {}) {
  const actor = record.actor ?? {}
  const target = record.target ?? {}
  const changes = mapChanges(record.changeSummary)

  const actionLabel =
    AUDIT_ACTIONS[record.action]?.label ?? record.action ?? 'Hoạt động quản trị'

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

    // Tạo mô tả mặc định cho DTO danh sách,
    // vì AuditRecordResponse không chứa changeSummary.
    summary: changes.length
      ? changes
          .map(
            (change) =>
              `${change.field}: ${change.before ?? '—'} → ${change.after ?? '—'}`,
          )
          .join('; ')
      : `${actionLabel} — ${targetName}`,

    changes,
  }
}

const auditRecordService = {
  // Lấy danh sách nhật ký quản trị.
  async list({
    search = '',
    action = 'ALL',
    range = '7d',
    page = 1,
    pageSize = 10,
    targetId,
  } = {}) {
    let fromDate
    let toDate

    if (range === '7d' || range === '30d') {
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
        action: action === 'ALL' ? undefined : action,
        fromDate,
        toDate,
        targetId,
        page: page - 1,
        size: pageSize,
      },
    })

    const result = response.data

    return {
      items: (result.items ?? []).map(mapAuditRecord),
      total: result.pagination.totalElements,
      totalPages: result.pagination.totalPages,
      hasNext: result.pagination.hasNext,
      hasPrevious: result.pagination.hasPrevious,
    }
  },

  // Lấy các hoạt động quản trị gần nhất cho Dashboard.
  async recent(limit = 5) {
    const result = await this.list({
      range: 'all',
      page: 1,
      pageSize: limit,
    })

    return result.items
  },

  // Lấy lịch sử tác động lên một tài khoản.
  async listByTarget(userId, limit = 3) {
    const result = await this.list({
      targetId: userId,
      range: 'all',
      page: 1,
      pageSize: limit,
    })

    return result.items
  },

  // Lấy chi tiết một bản ghi.
  async getById(id) {
    const response = await api.get(`/audit-records/${id}`)

    return mapAuditRecord(response.data)
  },
}

export default auditRecordService
