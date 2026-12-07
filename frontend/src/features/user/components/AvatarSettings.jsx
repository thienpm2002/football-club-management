import { useEffect, useMemo, useState } from 'react'
import { CloudUpload, LoaderCircle, Trash2 } from 'lucide-react'

import ConfirmDialog from '@/shared/components/common/ConfirmDialog'
import FileDropzone from '@/shared/components/common/FileDropzone'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { Button } from '@/shared/components/ui/button'
import { AVATAR_ACCEPTED_TYPES, AVATAR_MAX_MB, validateAvatarFile } from '@/features/user/lib/account'
import userService from '@/features/user/services/user.service'
import useAuthStore from '@/features/auth/stores/auth.store'
import { toast } from '@/shared/stores/toast.store'

// Chọn ảnh -> xem trước ngay (chưa lưu) -> "Lưu ảnh đại diện". Chưa có ảnh thì header hiện chữ cái đầu theo tên.
function AvatarSettings() {
  const user = useAuthStore((state) => state.user)
  const name = user?.displayName ?? 'Thành viên'

  const [file, setFile] = useState(undefined)
  const [fileError, setFileError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  function handleSelect(selected) {
    if (!selected) {
      setFile(undefined)
      setFileError('')
      return
    }

    const message = validateAvatarFile(selected)
    setFileError(message)
    setFile(message ? undefined : selected)
  }

  async function handleSave() {
    if (!file || isSaving) return
    setIsSaving(true)

    try {
      const avatarUrl = await userService.uploadAvatar(file);
      useAuthStore.getState().setUser({ ...user, avatarUrl })
      setFile(undefined)
      toast.success('Thành công', 'Đã cập nhật ảnh đại diện.')
    } catch (error) {
      toast.error('Tải ảnh thất bại', error?.apiError?.message || 'Không thể cập nhật ảnh lúc này. Vui lòng thử lại sau.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleRemove() {
    setIsRemoving(true)

    try {
      const avatarUrl = await userService.removeAvatar()
      useAuthStore.getState().setUser({ ...user, avatarUrl })
      setIsConfirmOpen(false)
      toast.success('Đã gỡ ảnh', 'Hệ thống sẽ hiển thị ảnh mặc định theo tên của bạn.')
    } catch (error) {
      toast.error('Gỡ ảnh thất bại', error?.apiError?.message || 'Không thể gỡ ảnh lúc này. Vui lòng thử lại sau.')
    } finally {
      setIsRemoving(false)
    }
  }

  const hasAvatar = Boolean(user?.avatarUrl)

  return (
    <section className="rounded-xl border border-outline-variant bg-card p-6 shadow-sm sm:p-8">
      <header className="mb-6 border-b border-outline-variant pb-6">
        <h2 className="text-headline-md font-semibold tracking-tight text-on-surface">Ảnh đại diện</h2>
        <p className="mt-1 text-body-md text-on-surface-variant">
          Dùng ảnh rõ khuôn mặt để mọi người dễ nhận ra bạn trong các trận đấu và bình luận.
        </p>
      </header>

      <div className="space-y-6">
        <div className="flex flex-col items-center gap-6 rounded-xl border border-outline-variant bg-surface-container-low p-5 sm:flex-row sm:items-start">
          <UserAvatar
            name={name}
            src={preview ?? user?.avatarUrl}
            size="xl"
            className="border-4 border-card shadow-md"
          />

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h3 className="text-title-md font-bold text-on-surface">{name}</h3>
            {user?.email && <p className="text-body-sm text-on-surface-variant">{user.email}</p>}

            <p className="mt-2 text-body-sm font-medium text-primary">
              {preview
                ? 'Ảnh mới (chưa lưu)'
                : hasAvatar
                  ? 'Ảnh đại diện hiện tại'
                  : 'Chưa có ảnh - đang dùng ảnh mặc định theo tên'}
            </p>

            {hasAvatar && !preview && (
              <Button
                type="button"
                variant="destructive"
                size="lg"
                className="mt-4"
                onClick={() => setIsConfirmOpen(true)}
              >
                <Trash2 />
                Gỡ ảnh
              </Button>
            )}
          </div>
        </div>

        <FileDropzone
          id="avatar-file"
          value={file}
          onChange={handleSelect}
          accept={AVATAR_ACCEPTED_TYPES.join(',')}
          disabled={isSaving}
          hint={`Định dạng JPG, PNG, WebP. Dung lượng tối đa ${AVATAR_MAX_MB}MB.`}
          error={fileError}
        />

        {file && (
          <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-4">
            <Button type="button" variant="soft" size="cta" disabled={isSaving} onClick={() => handleSelect(undefined)}>
              Hủy bỏ
            </Button>
            <Button type="button" size="cta" disabled={isSaving} onClick={handleSave}>
              {isSaving ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Đang tải lên...
                </>
              ) : (
                <>
                  <CloudUpload />
                  Lưu ảnh đại diện
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title="Gỡ ảnh đại diện?"
        description="Ảnh hiện tại sẽ bị xóa và hệ thống hiển thị ảnh mặc định theo tên của bạn. Bạn có thể tải ảnh mới bất cứ lúc nào."
        confirmLabel="Gỡ ảnh"
        destructive
        isLoading={isRemoving}
        onConfirm={handleRemove}
      />
    </section>
  )
}

export default AvatarSettings