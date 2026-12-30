const root = ['media']

export const mediaKeys = {
  all: root,

  lists: () => [...root, 'list'],
  list: (params) => [...mediaKeys.lists(), params],

  managed: (params) => [...root, 'managed', params],

  comments: (mediaId) => [...root, 'comments', mediaId],
  commentRoots: (mediaId, viewerId) => [...mediaKeys.comments(mediaId), viewerId, 'roots'],
  commentReplies: (mediaId, viewerId, rootId) => [...mediaKeys.comments(mediaId), viewerId, 'replies', rootId],
  commentDetail: (mediaId, viewerId, commentId) => [...mediaKeys.comments(mediaId), viewerId, 'detail', commentId],

  homeHero: () => [...root, 'home-hero'],
}