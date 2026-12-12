const adminKeys = {
  all: ['admin'],

  users: () => [...adminKeys.all, 'users'],
  userLists: () => [...adminKeys.users(), 'list'],
  userList: (params) => [...adminKeys.userLists(), params],
  userDetails: () => [...adminKeys.users(), 'detail'],
  userDetail: (userId) => [...adminKeys.userDetails(), userId],

  dashboard: () => [...adminKeys.all, 'dashboard'],
  dashboardSummary: () => [...adminKeys.dashboard(), 'summary'],
}

export default adminKeys