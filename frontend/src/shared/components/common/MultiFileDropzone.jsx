import { useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

// Vùng chọn nhiều tệp bằng cách bấm hoặc kéo thả. onAdd(files: File[]).
// Chỉ nhận tệp; việc kiểm tra định dạng/dung lượng và hiển thị danh sách để nơi dùng lo.
function MultiFileDropzone({ id, onAdd, accept, error, hint, disabled }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const errorId = `${id}-error`

  function handleDrop(event) {
    event.preventDefault()
    setDragging(false)
    if (disabled) return

    const files = Array.from(event.dataTransfer.files ?? [])
    if (files.length > 0) onAdd(files)
  }

  return (
    <div>
      <input
        id={id}
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        disabled={disabled}
        aria-describedby={error ? errorId : undefined}
        className="sr-only"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          if (files.length > 0) onAdd(files)
          event.target.value = '' // cho phép chọn lại đúng tệp đó
        }}
      />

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
          'group flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60',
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

      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export default MultiFileDropzone