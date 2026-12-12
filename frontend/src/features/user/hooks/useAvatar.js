import { useState } from 'react'

import userService from '@/features/user/services/user.service'
import useAuthStore from '@/features/auth/stores/auth.store'

function useAvatar() {
  const [isUploading, setIsUploading] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)

  async function uploadAvatar(file) {
    if (!file || isUploading) return

    setIsUploading(true)

    try {
      const avatarUrl = await userService.uploadAvatar(file)

      const currentUser = useAuthStore.getState().user

      if (currentUser) {
        useAuthStore.getState().setUser({
          ...currentUser,
          avatarUrl,
        })
      }

      return avatarUrl
    } finally {
      setIsUploading(false)
    }
  }

  async function removeAvatar() {
    if (isRemoving) return

    setIsRemoving(true)

    try {
      const avatarUrl = await userService.removeAvatar()

      const currentUser = useAuthStore.getState().user

      if (currentUser) {
        useAuthStore.getState().setUser({
          ...currentUser,
          avatarUrl,
        })
      }

      return avatarUrl
    } finally {
      setIsRemoving(false)
    }
  }

  return {
    isUploading,
    isRemoving,
    uploadAvatar,
    removeAvatar,
  }
}

export default useAvatar
