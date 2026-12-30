import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import mediaService from '@/features/media/services/media.service'
import { mediaKeys } from '@/features/media/queries/media.keys'
import { COMMENT_PAGE_SIZE } from '@/features/media/lib/media'
import useAuthStore from '@/features/auth/stores/auth.store'

function useCursorComments({ queryKey, fetchPage, enabled }) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage({ size: COMMENT_PAGE_SIZE, cursor: pageParam }),
    initialPageParam: null,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    enabled,
  })

  return {
    comments: query.data?.pages.flatMap((page) => page.content) ?? [],
    isLoading: query.isLoading,
    error: query.error,
    reload: query.refetch,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
  }
}

function useMediaComments(mediaId) {
  const viewerId = useAuthStore((state) => state.user?.id ?? null)

  return useCursorComments({
    queryKey: mediaKeys.commentRoots(mediaId, viewerId),
    fetchPage: (params) => mediaService.listComments(mediaId, params),
    enabled: Boolean(mediaId),
  })
}

export function useCommentReplies(mediaId, rootId, enabled) {
  const viewerId = useAuthStore((state) => state.user?.id ?? null)

  return useCursorComments({
    queryKey: mediaKeys.commentReplies(mediaId, viewerId, rootId),
    fetchPage: (params) => mediaService.listReplies(rootId, params),
    enabled,
  })
}

export function useCommentActions(mediaId) {
  const queryClient = useQueryClient()

  // Làm mới cả bình luận gốc lẫn trả lời (kể cả khi lỗi, vì trạng thái có thể đã đổi).
  const refresh = () => queryClient.invalidateQueries({ queryKey: mediaKeys.comments(mediaId) })

  const add = useMutation({
    mutationFn: (payload) => mediaService.addComment(mediaId, payload),
    onSettled: refresh,
  })
  const moderate = useMutation({
    mutationFn: ({ action, commentId }) => mediaService[`${action}Comment`](commentId),
    onSettled: refresh,
  })

  return {
    addComment: add.mutateAsync,
    moderateComment: moderate.mutateAsync,
    isModerating: moderate.isPending,
  }
}

export default useMediaComments