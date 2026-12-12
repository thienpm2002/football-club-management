import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle, Lock, Mail, Phone, RotateCcw, Save, UserRound } from 'lucide-react'

import Alert from '@/shared/components/common/Alert'
import TextField from '@/shared/components/common/TextField'
import { Button } from '@/shared/components/ui/button'
import { updateProfileSchema } from '@/features/user/schemas/user.schema'
import useUpdateProfile from '@/features/user/hooks/useUpdateProfile'
import useAuthStore from '@/features/auth/stores/auth.store'
import { toast } from '@/shared/stores/toast.store'

import {
  applyApiValidationErrors,
  getApiErrorCode,
  getErrorMessage,
} from '@/shared/lib/errors/api-error'

function ProfileForm() {

  const user = useAuthStore((state) => state.user)
  const { updateProfile } = useUpdateProfile()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(updateProfileSchema),
    mode: 'onTouched',
    defaultValues: {
      newDisplayName: user?.displayName ?? '',
      newPhone: user?.phone ?? '',
    },
  })

  async function onSubmit(data) {
    try {
      const payload = {
        newDisplayName: data.newDisplayName,
        newPhone: data.newPhone,
      }

      const updatedUser = await updateProfile(payload)

      reset({
        newDisplayName: updatedUser.displayName,
        newPhone: updatedUser.phone,
      })

      toast.success('Thành công', 'Đã cập nhật thông tin cá nhân.')
    } catch (error) {
      if (getApiErrorCode(error) === 'VALIDATION_ERROR') {
        applyApiValidationErrors(error, setError, {
          allowedFields: ['newDisplayName', 'newPhone'],
        })

        return
      }

      setError('root.server', {
        type: 'server',
        message: getErrorMessage(
          error,
          'Không thể lưu thay đổi lúc này. Vui lòng thử lại sau.',
        ),
      })
    }
  }


  return (
    <section className="rounded-xl border border-outline-variant bg-card p-6 shadow-sm sm:p-8">
      <header className="mb-6 border-b border-outline-variant pb-6">
        <h2 className="text-headline-md font-semibold tracking-tight text-on-surface">Thông tin cá nhân</h2>
        <p className="mt-1 text-body-md text-on-surface-variant">
          Cập nhật họ tên hiển thị và số điện thoại liên lạc cho ban quản lý đội bóng.
        </p>
      </header>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <TextField
          id="account-email"
          type="email"
          label="Địa chỉ Email"
          hint="(Dùng để đăng nhập)"
          icon={Mail}
          value={user?.email ?? ''}
          readOnly
          endAdornment={<Lock size={18} className="text-outline" />}
          helper="Email dùng để đăng nhập và nhận thông báo quan trọng từ hệ thống, không thể tự thay đổi."
          className="cursor-not-allowed bg-surface-container-low text-on-surface-variant select-none"
        />

        <TextField
          id="account-display-name"
          label="Họ và tên / Tên hiển thị"
          required
          icon={UserRound}
          autoComplete="name"
          placeholder="Nhập họ và tên của bạn..."
          disabled={isSubmitting}
          error={errors.newDisplayName?.message}
          {...register('newDisplayName')}
        />

        <TextField
          id="account-phone"
          type="tel"
          label="Số điện thoại liên hệ"
          hint="(Tùy chọn)"
          icon={Phone}
          autoComplete="tel"
          placeholder="Ví dụ: 0912 345 678"
          disabled={isSubmitting}
          helper="Ban điều hành sẽ liên hệ số này để xác nhận điểm danh thi đấu và đồ tập."
          error={errors.newPhone?.message}
          {...register('newPhone')}
        />

        {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}

        <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-4">
          <Button type="button" variant="soft" size="cta" disabled={!isDirty || isSubmitting} onClick={() => reset()}>
            <RotateCcw />
            Đặt lại
          </Button>

          <Button type="submit" size="cta" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" />
                Đang lưu...
              </>
            ) : (
              <>
                <Save />
                Lưu thay đổi
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  )
}

export default ProfileForm