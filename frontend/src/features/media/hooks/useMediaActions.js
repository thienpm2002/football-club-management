import { useMutation, useQueryClient } from '@tanstack/react-query'

import mediaService from '@/features/media/services/media.service'
import { mediaKeys } from '@/features/media/queries/media.keys'

function useMediaActions() {
  const queryClient = useQueryClient()

  function refresh() {
    return queryClient.invalidateQueries({ queryKey: mediaKeys.all })
  }

  const upload = useMutation({
    mutationFn: (payload) => mediaService.upload(payload),
    onSettled: refresh,
  })
  const update = useMutation({
    mutationFn: ({ mediaId, payload }) => mediaService.update(mediaId, payload),
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: (mediaId) => mediaService.remove(mediaId),
    onSettled: refresh,
  })
  const hide = useMutation({
    mutationFn: ({ mediaId, reason }) => mediaService.hide(mediaId, reason),
    onSettled: refresh,
  })
  const restore = useMutation({
    mutationFn: ({ mediaId, reason }) => mediaService.restore(mediaId, reason),
    onSettled: refresh,
  })
  const setHomeHero = useMutation({
    mutationFn: (mediaId) => mediaService.setHomeHero(mediaId),
    onSettled: refresh,
  })
  const unsetHomeHero = useMutation({
    mutationFn: (mediaId) => mediaService.unsetHomeHero(mediaId),
    onSettled: refresh,
  })

  return {
    upload: upload.mutateAsync,
    update: update.mutateAsync,
    remove: remove.mutateAsync,
    hide: hide.mutateAsync,
    restore: restore.mutateAsync,
    setHomeHero: setHomeHero.mutateAsync,
    unsetHomeHero: unsetHomeHero.mutateAsync,

    isUploading: upload.isPending,
    isUpdating: update.isPending,
    isRemoving: remove.isPending,
    isHiding: hide.isPending,
    isRestoring: restore.isPending,
    isSettingHero: setHomeHero.isPending || unsetHomeHero.isPending,
  }
}

export default useMediaActions