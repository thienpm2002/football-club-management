const root = ['finance']

export const financeKeys = {
  all: root,

   // Finance summary and opening balance
  summary: () => [...root, 'summary'],

  openingBalance: () => [...root, 'opening-balance'],

  // Campaign
  campaigns: () => [...root, 'campaigns'],

  campaignLists: () => [
    ...financeKeys.campaigns(),
    'list',
  ],

  campaignList: (params) => [
    ...financeKeys.campaignLists(),
    params,
  ],

  campaignDetails: () => [
    ...financeKeys.campaigns(),
    'detail',
  ],

  campaignDetail: (campaignId) => [
    ...financeKeys.campaignDetails(),
    campaignId,
  ],

  campaignMembers: (campaignId) => [
    ...financeKeys.campaignDetail(campaignId),
    'members',
  ],

  campaignMemberList: (campaignId, params) => [
    ...financeKeys.campaignMembers(campaignId),
    params,
  ],


  // Contribution
  contributions: () => [...root, 'contributions'],

  myContributionLists: () => [
    ...financeKeys.contributions(),
    'my-list',
  ],

  myContributionList: (params) => [
    ...financeKeys.myContributionLists(),
    params,
  ],

  contributionDetails: () => [
    ...financeKeys.contributions(),
    'detail',
  ],

  contributionDetail: (contributionId) => [
    ...financeKeys.contributionDetails(),
    contributionId,
  ],

  // Contribution payments
  contributionPayments: (id) => [
    ...financeKeys.contributionDetail(id),
    'payments',
  ],

  contributionPaymentList: (
    contributionId,
    params,
  ) => [
    ...financeKeys.contributionPayments(contributionId),
    params,
  ],

  // Payment detail
  paymentDetails: () => [
    ...root,
    'payment-detail',
  ],

  paymentDetail: (paymentId) => [
    ...financeKeys.paymentDetails(),
    paymentId,
  ],

  // Online payment
  onlinePayments: () => [
    ...root,
    'online-payment',
  ],

  onlinePayment: (paymentId) => [
    ...financeKeys.onlinePayments(),
    paymentId,
  ],


  // Expense
  expenses: () => [...root, 'expenses'],

  expenseLists: () => [
    ...financeKeys.expenses(),
    'list',
  ],

  expenseList: (params) => [
    ...financeKeys.expenseLists(),
    params,
  ],

  expenseDetails: () => [
    ...financeKeys.expenses(),
    'detail',
  ],

  expenseDetail: (expenseId) => [
    ...financeKeys.expenseDetails(),
    expenseId,
  ],


}