import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Users } from 'lucide-react'

import { createMembershipRequestSchema } from '@/features/membership/schemas/membershipRequest.schema'
import useAuthStore from '@/features/auth/stores/auth.store'
import { SITE } from '@/shared/lib/constants'

import Modal from '@/shared/components/common/Modal'
import UserAvatar from '@/shared/components/common/UserAvatar'
import TextAreaField from '@/shared/components/common/TextAreaField'
import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'

function CreateMembershipRequestDialog({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
}) {
  const user = useAuthStore((state) => state.user)

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createMembershipRequestSchema),
    defaultValues: { message: '' },
  })

  const message = useWatch({
    control,
    name: 'message',
    defaultValue: '',
  })

  async function submit(data) {
    const success = await onSubmit(data.message)

    if (success) {
        reset()
    }
  }

  function handleOpenChange(nextOpen) {
    if (!isSubmitting) {
      if (!nextOpen) reset()
      onOpenChange(nextOpen)
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Gửi yêu cầu tham gia CLB"
      description={`Đăng ký trở thành thành viên của ${SITE.name}.`}
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-5" noValidate>
        <div className="flex items-center gap-3 border-b border-outline-variant pb-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users size={24} />
          </div>
          <div>
            <h3 className="font-bold text-on-surface">{SITE.name}</h3>
            <p className="text-body-sm text-on-surface-variant">
              Kết nối đam mê, rèn luyện sức khỏe và giao lưu thể thao.
            </p>
          </div>
        </div>

        <section>
          <h3 className="mb-3 text-label-md font-semibold text-on-surface">
            Thông tin tài khoản đăng ký
          </h3>

          <div className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface-container-low p-4 sm:flex-row sm:items-center">
            <UserAvatar
              name={user?.displayName}
              src={user?.avatarUrl ?? user?.avatar}
              size="xl"
              className="size-14 text-lg"
            />

            <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-label-sm text-on-surface-variant">Họ và tên</p>
                <p className="wrap-break-word text-body-sm font-medium text-on-surface">
                  {user?.displayName || 'Chưa cập nhật'}
                </p>
              </div>

              <div>
                <p className="text-label-sm text-on-surface-variant">Số điện thoại</p>
                <p className="wrap-break-word text-body-sm text-on-surface">
                  {user?.phone || 'Chưa cập nhật'}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-label-sm text-on-surface-variant">Email</p>
                <p className="break-all text-body-sm text-on-surface">
                  {user?.email || 'Chưa cập nhật'}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-2 text-xs text-on-surface-variant">
            Thông tin được lấy từ tài khoản hiện tại và không thể chỉnh sửa tại đây.
          </p>
        </section>

        <section>
          <TextAreaField
            id="message"
            label="Lời nhắn"
            hint="Không bắt buộc"
            rows={4}
            maxLength={1000}
            placeholder="Giới thiệu đôi chút về bản thân hoặc chia sẻ lý do bạn muốn tham gia câu lạc bộ..."
            error={errors.message?.message}
            {...register('message')}
          />

          <p className="mt-1.5 text-right text-xs text-on-surface-variant">
            {message.length}/1000 ký tự
          </p>
        </section>

        <Alert tone="info" showIcon>
          Yêu cầu sẽ được Ban quản lý câu lạc bộ xem xét. Bạn chỉ có thể có một yêu cầu đang chờ xét duyệt tại một thời điểm.
        </Alert>

        <div className="flex flex-col-reverse justify-end gap-2 border-t border-outline-variant pt-4 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            size="cta"
            disabled={isSubmitting}
            onClick={() => handleOpenChange(false)}
          >
            Đóng
          </Button>

          <Button type="submit" size="cta" disabled={isSubmitting}>
            {isSubmitting ? 'Đang gửi...' : 'Gửi yêu cầu tham gia'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default CreateMembershipRequestDialog