import { useMutation } from '@tanstack/react-query'

import authService from '@/features/auth/services/auth.service'

function useAuthActions() {
  const registerMutation = useMutation({
    mutationFn: authService.register,
  })

  const verifyEmailMutation = useMutation({
    mutationFn: authService.verifyEmail,
  })

  const resendVerificationMutation = useMutation({
    mutationFn: authService.resendVerificationEmail,
  })

  const loginMutation = useMutation({
    mutationFn: authService.login,
  })

  const forgotPasswordMutation = useMutation({
    mutationFn: authService.forgotPassword,
  })

  const resetPasswordMutation = useMutation({
    mutationFn: authService.resetPassword,
  })

  return {
    register: registerMutation.mutateAsync,
    verifyEmail: verifyEmailMutation.mutateAsync,
    resendVerificationEmail: resendVerificationMutation.mutateAsync,
    login: loginMutation.mutateAsync,
    forgotPassword: forgotPasswordMutation.mutateAsync,
    resetPassword: resetPasswordMutation.mutateAsync,
  }
}

export default useAuthActions
