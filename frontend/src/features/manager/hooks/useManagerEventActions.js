import { useMutation, useQueryClient } from '@tanstack/react-query'

import managerEventService from '@/features/manager/services/managerEvent.service'

import { eventKeys } from '@/features/event/queries/event.keys'
import { matchKeys } from '@/features/event/queries/match.keys'

function useManagerEventActions() {
  const queryClient = useQueryClient()

  function refresh() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: eventKeys.all }),
      queryClient.invalidateQueries({ queryKey: matchKeys.all }),
    ])
  }

  // onSettled: lỗi do trạng thái đã đổi thì vẫn tải lại dữ liệu mới
  const createEvent = useMutation({
    mutationFn: (payload) => managerEventService.createEvent(payload),
    onSettled: refresh,
  })
  const updateEvent = useMutation({
    mutationFn: ({ eventId, payload }) => managerEventService.updateEvent(eventId, payload),
    onSettled: refresh,
  })
  const cancelEvent = useMutation({
    mutationFn: ({ eventId, reason }) => managerEventService.cancelEvent(eventId, reason),
    onSettled: refresh,
  })
  const completeEvent = useMutation({
    mutationFn: (eventId) => managerEventService.completeEvent(eventId),
    onSettled: refresh,
  })
  const setEventCover = useMutation({
    mutationFn: ({ eventId, mediaId }) => managerEventService.setEventCover(eventId, mediaId),
    onSettled: refresh,
  })
  const clearEventCover = useMutation({
    mutationFn: (eventId) => managerEventService.clearEventCover(eventId),
    onSettled: refresh,
  })
  const createMatch = useMutation({
    mutationFn: ({ eventId, payload }) => managerEventService.createMatch(eventId, payload),
    onSettled: refresh,
  })
  const updateMatch = useMutation({
    mutationFn: ({ matchId, payload }) => managerEventService.updateMatch(matchId, payload),
    onSettled: refresh,
  })
  const updateMatchResult = useMutation({
    mutationFn: ({ matchId, payload }) => managerEventService.updateMatchResult(matchId, payload),
    onSettled: refresh,
  })
  const cancelMatch = useMutation({
    mutationFn: ({ matchId, reason }) => managerEventService.cancelMatch(matchId, reason),
    onSettled: refresh,
  })

  return {
    createEvent: createEvent.mutateAsync,
    updateEvent: updateEvent.mutateAsync,
    cancelEvent: cancelEvent.mutateAsync,
    completeEvent: completeEvent.mutateAsync,
    setEventCover: setEventCover.mutateAsync,
    clearEventCover: clearEventCover.mutateAsync,

    createMatch: createMatch.mutateAsync,
    updateMatch: updateMatch.mutateAsync,
    updateMatchResult: updateMatchResult.mutateAsync,
    cancelMatch: cancelMatch.mutateAsync,

    isCreatingEvent: createEvent.isPending,
    isUpdatingEvent: updateEvent.isPending,
    isCancellingEvent: cancelEvent.isPending,
    isCompletingEvent: completeEvent.isPending,
    isSettingCover: setEventCover.isPending || clearEventCover.isPending,

    isCreatingMatch: createMatch.isPending,
    isUpdatingMatch: updateMatch.isPending,
    isUpdatingResult: updateMatchResult.isPending,
    isCancellingMatch: cancelMatch.isPending,
  }
}

export default useManagerEventActions

