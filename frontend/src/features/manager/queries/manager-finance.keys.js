
const root = ['manager-finance']

export const managerFinanceKeys = {
  all: root,

  campaigns: () => [...root, 'campaigns'],

  lists: () => [
    ...managerFinanceKeys.campaigns(),
    'list',
  ],

  list: (params) => [
    ...managerFinanceKeys.lists(),
    params,
  ],

  details: () => [
    ...managerFinanceKeys.campaigns(),
    'detail',
  ],

  detail: (campaignId) => [
    ...managerFinanceKeys.details(),
    campaignId,
  ],
}
