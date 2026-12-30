import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'

import Alert from '@/shared/components/common/Alert'
import Modal from '@/shared/components/common/Modal'
import TextAreaField from '@/shared/components/common/TextAreaField'
import TextField from '@/shared/components/common/TextField'
import { Button } from '@/shared/components/ui/button'
import { updateMediaSchema } from '@/features/media/schemas/media.schema'
import { getErrorMessage } from '@/shared/lib/errors/api-error'

function EditForm({ media, onSubmit, onClose }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(updateMediaSchema),
    mode: 'onTouched',
    defaultValues: {
      title: media.title ?? '',
      description: media.description ?? '',
    },
  })

  async function submit(values) {
    try {
      await onSubmit(values)
    } catch (error) {
      setError('root.server', {
        type: 'server',
        message: getErrorMessage(error, 'Không thể lưu thay đổi. Vui lòng thử lại.'),
      })
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <TextField
        id="edit-media-title"
        label="Tiêu đề"
        required
        disabled={isSubmitting}
        error={errors.title?.message}
        {...register('title')}
      />

      <TextAreaField
        id="edit-media-description"
        label="Mô tả"
        rows={3}
        disabled={isSubmitting}
        error={errors.description?.message}
        {...register('description')}
      />

      {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}

      <div className="flex items-center justify-end gap-3 pt-1">
        <Button type="button" variant="soft" size="cta" onClick={onClose} disabled={isSubmitting}>
          Hủy bỏ
        </Button>
        <Button type="submit" size="cta" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle className="animate-spin" />}
          Lưu thay đổi
        </Button>
      </div>
    </form>
  )
}

// media = null thì đóng. Chỉ sửa được tiêu đề và mô tả (quyền xem cố định từ lúc tải lên).
function ManagerMediaEditModal({ media, onSubmit, onClose }) {
  return (
    <Modal
      open={Boolean(media)}
      onOpenChange={(next) => !next && onClose()}
      title="Sửa thông tin"
      description={media ? `${media.type === 'video' ? 'Video' : 'Hình ảnh'} #${media.id}` : ''}
      className="max-w-lg"
    >
      {media && <EditForm key={media.id} media={media} onSubmit={onSubmit} onClose={onClose} />}
    </Modal>
  )
}

export default ManagerMediaEditModal