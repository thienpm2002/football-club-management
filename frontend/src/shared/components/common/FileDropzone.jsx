import { useRef, useState } from 'react'
import { FileImage, FileVideo, ImagePlus, Trash2 } from 'lucide-react'

import { formatFileSize } from '@/features/media/lib/media'
import { cn } from '@/shared/lib/utils'

// Chọn 1 tệp bằng cách bấm hoặc kéo thả. value: File | undefined, onChange(file | undefined).
// Chỉ chọn tệp, việc kiểm tra định dạng/dung lượng để schema (zod) lo.
function FileDropzone({ id, value, onChange, accept, error, hint, disabled }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const errorId = `${id}-error`

  function handleDrop(event) {
    event.preventDefault()
    setDragging(false)
    if (disabled) return

    const file = event.dataTransfer.files?.[0]
    if (file) onChange(file)
  }

  const FileIcon = value?.type?.startsWith('video/') ? FileVideo : FileImage

  return (
    <div>
      <input
        id={id}
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled}
        aria-describedby={error ? errorId : undefined}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onChange(file)
          event.target.value = '' // cho phép chọn lại đúng tệp đó
        }}
      />

      {value ? (
        <div className="flex items-center gap-3 rounded-xl bg-surface-container-low p-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm">
            <FileIcon size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-body-md font-semibold text-on-surface">{value.name}</p>
            <p className="text-xs text-on-surface-variant">{formatFileSize(value.size)}</p>
          </div>

          <button
            type="button"
            aria-label="Bỏ tệp đã chọn"
            disabled={disabled}
            onClick={() => onChange(undefined)}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-error"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'group flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors',
            dragging ? 'border-primary bg-primary-soft' : 'border-transparent bg-surface-container-low hover:bg-surface-container',
            error && 'border-destructive',
          )}
        >
          <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-card text-primary shadow-sm transition-transform group-hover:scale-105">
            <ImagePlus size={28} />
          </div>
          <span className="text-title-md font-bold text-on-surface">
            Kéo thả tệp vào đây, hoặc <span className="text-primary underline">bấm để chọn</span>
          </span>
          {hint && <span className="mt-1 text-body-sm text-on-surface-variant">{hint}</span>}
        </button>
      )}

      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export default FileDropzone