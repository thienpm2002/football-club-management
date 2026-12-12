
const root = ['membership']

export const membershipKeys = {
  all: root,

  // Yêu cầu tham gia
  requests: () => [...root, 'requests'],

  myRequests: () => [
    ...membershipKeys.requests(),
    'me',
  ],

  myRequestList: (params) => [
    ...membershipKeys.myRequests(),
    'list',
    params,
  ],

  managerRequests: () => [
    ...membershipKeys.requests(),
    'manager',
  ],

  managerRequestLists: () => [
    ...membershipKeys.managerRequests(),
    'list',
  ],

  managerRequestList: (params) => [
    ...membershipKeys.managerRequestLists(),
    params,
  ],

  managerRequestSummary: () => [
    ...membershipKeys.managerRequests(),
    'summary',
  ],

  managerRequestDetails: () => [
    ...membershipKeys.managerRequests(),
    'detail',
  ],

  managerRequestDetail: (requestId) => [
    ...membershipKeys.managerRequestDetails(),
    requestId,
  ],

  // Danh sách thành viên công khai
  publicMembers: () => [
    ...root,
    'public-members',
  ],

  publicMemberList: (params) => [
    ...membershipKeys.publicMembers(),
    'list',
    params,
  ],

  // Thành viên đang hoạt động - màn hình manager
  managerMembers: () => [
    ...root,
    'manager-members',
  ],

  managerMemberLists: () => [
    ...membershipKeys.managerMembers(),
    'list',
  ],

  managerMemberList: (params) => [
    ...membershipKeys.managerMemberLists(),
    params,
  ],

  managerMemberSummary: () => [
    ...membershipKeys.managerMembers(),
    'summary',
  ],

  managerMemberDetails: () => [
    ...membershipKeys.managerMembers(),
    'detail',
  ],

  managerMemberDetail: (membershipId) => [
    ...membershipKeys.managerMemberDetails(),
    membershipId,
  ],

  // Lịch sử thành viên
  managerMemberHistory: () => [
    ...root,
    'manager-member-history',
  ],

  managerMemberHistoryLists: () => [
    ...membershipKeys.managerMemberHistory(),
    'list',
  ],

  managerMemberHistoryList: (params) => [
    ...membershipKeys.managerMemberHistoryLists(),
    params,
  ],

  managerMemberHistorySummary: () => [
    ...membershipKeys.managerMemberHistory(),
    'summary',
  ],

  managerMemberHistoryDetails: () => [
    ...membershipKeys.managerMemberHistory(),
    'detail',
  ],

  managerMemberHistoryDetail: (membershipId) => [
    ...membershipKeys.managerMemberHistoryDetails(),
    membershipId,
  ],
}
