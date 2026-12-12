const auditKeys = {
  all: ['admin-audit'],

  lists: () => [...auditKeys.all, 'list'],
  list: (params) => [...auditKeys.lists(), params],
  recent: (limit) => [...auditKeys.all, 'recent', limit],

  details: () => [...auditKeys.all, 'detail'],
  detail: (id) => [...auditKeys.details(), id],

  userHistory: (userId) => [
    ...auditKeys.all,
    'user-history',
    userId,
  ],
}

export default auditKeys