import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CircleCheck, LoaderCircle, Upload } from 'lucide-react'

import Alert from '@/shared/components/common/Alert'
import FileDropzone from '@/shared/components/common/FileDropzone'
import Modal from '@/shared/components/common/Modal'
import SelectField from '@/shared/components/common/SelectField'
import TextAreaField from '@/shared/components/common/TextAreaField'
import TextField from '@/shared/components/common/TextField'
import { Button } from '@/shared/components/ui/button'
import { ACCEPTED_UPLOAD_TYPES, MAX_UPLOAD_MB } from '@/features/media/lib/media'
import { uploadMediaSchema } from '@/features/media/schemas/media.schema'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

// Nằm trong Modal nên mỗi lần mở là một form mới (state tự reset).
function UploadForm({ eventOptions, onUpload, onClose }) {
  const [isDone, setIsDone] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(uploadMediaSchema),
    mode: 'onTouched',
    defaultValues: { file: undefined, title: '', eventId: '', description: '' },
  })

  async function onSubmit(values) {
    try {
      await onUpload(values)
      setIsDone(true)
    } catch (error) {
      setError('root.server', {
        type: 'server',
        message: getErrorMessage(
          error,
          'Không thể tải lên lúc này. Vui lòng thử lại sau.',
        ),
      })
    }
  }

  if (isDone) {
    return (
      <div className="flex flex-col items-center py-4 text-center">
        <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary-fixed text-primary shadow-sm">
          <CircleCheck size={34} />
        </div>
        <h3 className="text-headline-md font-bold text-on-surface">Tải lên thành công!</h3>
        <p className="mt-2 mb-6 max-w-sm text-body-md text-on-surface-variant">
          Khoảnh khắc của bạn đã được thêm vào thư viện của CLB.
        </p>
        <Button size="cta" className="w-full sm:w-auto" onClick={onClose}>
          Đóng
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Controller
        name="file"
        control={control}
        render={({ field }) => (
          <FileDropzone
            id="upload-file"
            value={field.value}
            onChange={field.onChange}
            accept={ACCEPTED_UPLOAD_TYPES.join(',')}
            disabled={isSubmitting}
            hint={`Hỗ trợ định dạng JPG, PNG, MP4 dung lượng tối đa ${MAX_UPLOAD_MB}MB`}
            error={errors.file?.message}
          />
        )}
      />

      <TextField
        id="upload-title"
        label="Tiêu đề khoảnh khắc"
        required
        placeholder="Ví dụ: Pha phối hợp ghi bàn hiệp 2"
        disabled={isSubmitting}
        error={errors.title?.message}
        {...register('title')}
      />

      <SelectField
        id="upload-event"
        label="Gắn với Sự kiện / Trận đấu"
        options={eventOptions}
        disabled={isSubmitting}
        error={errors.eventId?.message}
        {...register('eventId')}
      />

      <TextAreaField
        id="upload-description"
        label="Mô tả bổ sung"
        rows={2}
        placeholder="Ghi chú thêm về bối cảnh, cầu thủ tham gia hoặc kết quả..."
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
          {isSubmitting ? (
            <>
              <LoaderCircle className="animate-spin" />
              Đang tải lên...
            </>
          ) : (
            <>
              <Upload />
              Đăng lên thư viện
            </>
          )}
        </Button>
      </div>
    </form>
  )
}

// eventOptions: [{ value, label }] - mục đầu là "không gắn sự kiện" (value '').
function UploadMediaModal({ open, eventOptions, onUpload, onClose }) {
  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Tải ảnh hoặc video mới"
      description="Chia sẻ khoảnh khắc của bạn với cộng đồng CLB"
      className="max-w-xl"
    >
      <UploadForm eventOptions={eventOptions} onUpload={onUpload} onClose={onClose} />
    </Modal>
  )
}

export default UploadMediaModal