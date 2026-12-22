
import { FileImage, ExternalLink } from 'lucide-react'

function ExpenseEvidenceGallery({ evidences = [] }) {
  if (!evidences.length) {
    return (
      <div className="rounded-lg bg-surface-container-low p-4 text-sm text-on-surface-variant">
        Khoản chi này chưa có chứng từ.
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {evidences.map((evidence) => (
        <a
          key={evidence.id}
          href={evidence.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group min-w-0 overflow-hidden rounded-xl border border-surface-dim/70 bg-card transition hover:border-primary"
        >
          <div className="aspect-square overflow-hidden bg-surface-container-low">
            {evidence.thumbnailUrl || evidence.url ? (
              <img
                src={evidence.thumbnailUrl || evidence.url}
                alt={`Chứng từ ${evidence.id}`}
                loading="lazy"
                className="size-full object-cover transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <FileImage size={28} />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 p-2.5">
            <span className="truncate text-xs text-on-surface-variant">
              {evidence.contentType || 'Hình ảnh'}
            </span>
            <ExternalLink size={14} className="shrink-0 text-primary" />
          </div>
        </a>
      ))}
    </div>
  )
}

export default ExpenseEvidenceGallery
