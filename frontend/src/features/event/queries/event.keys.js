const root = ['events']

export const eventKeys = {
  all: root,

  lists: () => [...root, 'list'],

  list: (params) => [
    ...eventKeys.lists(),
    params,
  ],

  details: () => [...root, 'detail'],

  detail: (eventId) => [
    ...eventKeys.details(),
    eventId,
  ],
}
