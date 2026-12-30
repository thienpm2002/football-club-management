import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CircleCheck, FileVideo, LoaderCircle, Trash2, Upload } from 'lucide-react'

import Alert from '@/shared/components/common/Alert'
import Modal from '@/shared/components/common/Modal'
import MultiFileDropzone from '@/shared/components/common/MultiFileDropzone'
import SelectField from '@/shared/components/common/SelectField'
import TextAreaField from '@/shared/components/common/TextAreaField'
import { Button } from '@/shared/components/ui/button'
import {
  ACCEPTED_UPLOAD_TYPES,
  ACCEPTED_VIDEO_TYPES,
  IMAGE_MAX_MB,
  MAX_UPLOAD_FILES,
  MEDIA_VISIBILITY_OPTIONS,
  UPLOAD_CONCURRENCY,
  VIDEO_MAX_MB,
  fileTitle,
  formatFileSize,
  getMediaKind,
  runWithConcurrency,
} from '@/features/media/lib/media'
import { createUploadMediaSchema } from '@/features/media/schemas/media.schema'
import { cn } from '@/shared/lib/utils'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function newItem(file) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    file,
    title: fileTitle(file),
  }
}

function isSameFile(a, b) {
  return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
}

// Ảnh xem trước; object URL được thu hồi khi dòng bị gỡ.
function FilePreview({ file }) {
  const [url, setUrl] = useState(null)
  const isImage = getMediaKind(file) === 'IMAGE'

  useEffect(() => {
    if (!isImage) return undefined

    const objectUrl = URL.createObjectURL(file)
    // Đồng bộ với tài nguyên ngoài (object URL), phải tạo và thu hồi trong cùng effect.
    // oxlint-disable-next-line react/set-state-in-effect
    setUrl(objectUrl)

    return () => URL.revokeObjectURL(objectUrl)
  }, [file, isImage])

  return (
    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card text-primary shadow-sm">
      {url ? <img src={url} alt="" className="size-full object-cover" /> : <FileVideo size={24} />}
    </div>
  )
}

// status: undefined | { state: 'uploading' | 'done' | 'error', message? }
function FileRow({ item, index, status, error, disabled, onTitleChange, onRemove }) {
  const errorId = `upload-item-${item.id}-error`
  const message = error ?? (status?.state === 'error' ? status.message : null)

  return (
    <li className="flex items-start gap-3 rounded-xl bg-surface-container-low p-3">
      <FilePreview file={item.file} />

      <div className="min-w-0 flex-1 space-y-1.5">
        <input
          type="text"
          aria-label={`Tiêu đề tệp ${index + 1}`}
          aria-invalid={Boolean(message)}
          aria-describedby={message ? errorId : undefined}
          value={item.title}
          maxLength={120}
          disabled={disabled}
          onChange={(event) => onTitleChange(item.id, event.target.value)}
          className={cn(
            'block w-full rounded-lg border bg-white px-3 py-1.5 text-body-sm text-on-surface outline-none transition-all focus:ring-2 focus:ring-primary/20 disabled:opacity-60',
            message ? 'border-destructive focus:border-destructive' : 'border-surface-dim focus:border-primary',
          )}
        />

        <p className="truncate text-xs text-on-surface-variant">
          {item.file.name} • {formatFileSize(item.file.size)}
        </p>

        {message && (
          <p id={errorId} role="alert" className="text-xs text-destructive">
            {message}
          </p>
        )}
      </div>

      <div className="flex size-9 shrink-0 items-center justify-center">
        {status?.state === 'uploading' && <LoaderCircle size={20} className="animate-spin text-primary" />}
        {status?.state === 'done' && <CircleCheck size={20} className="text-primary" />}
        {status?.state !== 'uploading' && status?.state !== 'done' && (
          <button
            type="button"
            aria-label={`Bỏ tệp ${item.file.name}`}
            disabled={disabled}
            onClick={() => onRemove(item.id)}
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-error disabled:opacity-50"
          >
            <Trash2 size={18} />
          </button>
        )}
      </div>
    </li>
  )
}

// Nằm trong Modal nên mỗi lần mở là một form mới (state tự reset).
function UploadForm({ eventOptions, context, onUpload, onClose }) {
  const [uploadedCount, setUploadedCount] = useState(0)
  const [isDone, setIsDone] = useState(false)
  const [notice, setNotice] = useState('')
  const [statuses, setStatuses] = useState({})
  const videoOnly = Boolean(context?.videoOnly)

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createUploadMediaSchema({ videoOnly })),
    mode: 'onTouched',
    defaultValues: {
      items: [],
      visibility: 'PUBLIC',
      eventId: '',
      description: '',
    },
  })

  function setItems(items) {
    setValue('items', items, { shouldDirty: true })
    if (items.length > 0) clearErrors('items')
  }

  function handleAdd(files) {
    const current = getValues('items')
    const fresh = files.filter((file) => !current.some((item) => isSameFile(item.file, file)))
    const room = MAX_UPLOAD_FILES - current.length
    const accepted = fresh.slice(0, Math.max(0, room))

    setNotice(
      fresh.length > accepted.length
        ? `Chỉ thêm được ${accepted.length} tệp, tối đa ${MAX_UPLOAD_FILES} tệp mỗi lần.`
        : '',
    )

    if (accepted.length > 0) setItems([...current, ...accepted.map(newItem)])
  }

  function handleTitleChange(id, title) {
    setItems(getValues('items').map((item) => (item.id === id ? { ...item, title } : item)))
  }

  function handleRemove(id) {
    setNotice('')
    setItems(getValues('items').filter((item) => item.id !== id))
  }

  async function onSubmit(values) {
    const failed = []
    let succeeded = 0

    setStatuses({})

    await runWithConcurrency(values.items, UPLOAD_CONCURRENCY, async (item) => {
      setStatuses((prev) => ({ ...prev, [item.id]: { state: 'uploading' } }))

      try {
        await onUpload({
          file: item.file,
          title: item.title,
          description: values.description,
          visibility: values.visibility,
          eventId: context?.eventId ?? values.eventId,
          matchId: context?.matchId,
        })

        succeeded += 1
        setStatuses((prev) => ({ ...prev, [item.id]: { state: 'done' } }))
      } catch (error) {
        failed.push(item)
        setStatuses((prev) => ({
          ...prev,
          [item.id]: {
            state: 'error',
            message: getErrorMessage(error, 'Không thể tải lên tệp này.'),
          },
        }))
      }
    })

    setUploadedCount(uploadedCount + succeeded)

    if (failed.length === 0) {
      setIsDone(true)
      return
    }

    // Giữ lại các tệp lỗi để người dùng sửa và thử lại; tệp đã xong thì bỏ khỏi danh sách.
    setValue('items', failed)
    setError('root.server', {
      type: 'server',
      message: `${succeeded} tệp đã tải lên, ${failed.length} tệp lỗi. Kiểm tra từng dòng rồi bấm thử lại.`,
    })
  }

  if (isDone) {
    return (
      <div className="flex flex-col items-center py-4 text-center">
        <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary-fixed text-primary shadow-sm">
          <CircleCheck size={34} />
        </div>
        <h3 className="text-headline-md font-bold text-on-surface">Tải lên thành công!</h3>
        <p className="mt-2 mb-6 max-w-sm text-body-md text-on-surface-variant">
          Đã thêm {uploadedCount} tệp vào thư viện của CLB.
        </p>
        <Button size="cta" className="w-full sm:w-auto" onClick={onClose}>
          Đóng
        </Button>
      </div>
    )
  }

  const itemsError = errors.items?.message ?? errors.items?.root?.message

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Controller
        name="items"
        control={control}
        render={({ field }) => (
          <div className="space-y-3">
            <MultiFileDropzone
              id="upload-files"
              onAdd={handleAdd}
              accept={(videoOnly ? ACCEPTED_VIDEO_TYPES : ACCEPTED_UPLOAD_TYPES).join(',')}
              disabled={isSubmitting}
              hint={
                videoOnly
                  ? `Video MP4, MOV, WebM tối đa ${VIDEO_MAX_MB}MB • Tối đa ${MAX_UPLOAD_FILES} tệp mỗi lần`
                  : `Ảnh JPG, PNG, WebP tối đa ${IMAGE_MAX_MB}MB • Video MP4, MOV, WebM tối đa ${VIDEO_MAX_MB}MB • Tối đa ${MAX_UPLOAD_FILES} tệp mỗi lần`
              }
              error={itemsError}
            />

            {notice && <p className="text-xs text-on-surface-variant">{notice}</p>}

            {field.value.length > 0 && (
              <>
                <p className="text-body-sm font-semibold text-on-surface">
                  Đã chọn {field.value.length}/{MAX_UPLOAD_FILES} tệp
                </p>

                <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {field.value.map((item, index) => (
                    <FileRow
                      key={item.id}
                      item={item}
                      index={index}
                      status={statuses[item.id]}
                      error={errors.items?.[index]?.file?.message ?? errors.items?.[index]?.title?.message}
                      disabled={isSubmitting}
                      onTitleChange={handleTitleChange}
                      onRemove={handleRemove}
                    />
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      />

      {context ? (
        <p className="rounded-lg bg-surface-container-low px-3.5 py-2.5 text-body-sm text-on-surface-variant">
          Gắn với: <strong className="text-on-surface">{context.label}</strong>
        </p>
      ) : (
        <SelectField
          id="upload-event"
          label="Gắn với sự kiện"
          options={eventOptions}
          disabled={isSubmitting}
          error={errors.eventId?.message}
          {...register('eventId')}
        />
      )}

      <SelectField
        id="upload-visibility"
        label="Ai được xem"
        options={MEDIA_VISIBILITY_OPTIONS}
        disabled={isSubmitting}
        error={errors.visibility?.message}
        {...register('visibility')}
      />

      <TextAreaField
        id="upload-description"
        label="Mô tả chung (áp dụng cho tất cả tệp)"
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
// context: { eventId | matchId, label, videoOnly } khi tải từ một sự kiện / trận đấu cụ thể.
function UploadMediaModal({ open, eventOptions = [], context, onUpload, onClose }) {
  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={context?.videoOnly ? 'Tải video trận đấu' : 'Tải ảnh hoặc video mới'}
      description="Chỉ quản lý CLB mới có thể tải lên"
      className="max-w-xl"
    >
      <UploadForm
        eventOptions={eventOptions}
        context={context}
        onUpload={onUpload}
        onClose={onClose}
      />
    </Modal>
  )
}

export default UploadMediaModal