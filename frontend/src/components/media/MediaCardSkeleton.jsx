// Khung chờ khi đang tải thư viện.
function MediaCardSkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
      <div className="aspect-16/10 animate-pulse bg-surface-container" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-surface-container" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-surface-container" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-surface-container" />
      </div>
    </div>
  )
}

export default MediaCardSkeleton