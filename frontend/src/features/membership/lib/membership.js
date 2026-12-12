export const MEMBERSHIP_REQUEST_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
}

export function canCreateMembershipRequest(user, requests) {
  return (
    user?.membershipStatus !== 'ACTIVE' &&
    !requests.some(
      (request) => request.status === MEMBERSHIP_REQUEST_STATUS.PENDING,
    )
  )
}

export function normalizeMembershipRequestPage(response) {
  const payload = response?.data ?? response
  const pagination = payload?.pagination

  return {
    items: Array.isArray(payload?.items) ? payload.items : [],
    page: pagination?.page ?? 0,
    size: pagination?.size ?? 10,
    totalElements: pagination?.totalElements ?? 0,
    totalPages: pagination?.totalPages ?? 0,
    hasNext: pagination?.hasNext ?? false,
    hasPrevious: pagination?.hasPrevious ?? false,
  }
}