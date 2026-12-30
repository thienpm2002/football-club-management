const root = ['matches']

export const matchKeys = {
  all: root,

  lists: () => [...root, 'list'],

  eventMatches: (eventId) => [
    ...matchKeys.lists(),
    'event',
    eventId,
  ],

  eventMatchList: (eventId, params) => [
    ...matchKeys.eventMatches(eventId),
    params,
  ],

  details: () => [...root, 'detail'],

  detail: (matchId) => [
    ...matchKeys.details(),
    matchId,
  ],
}
