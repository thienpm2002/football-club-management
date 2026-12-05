// Khung chờ khi đang tải danh sách sự kiện.
function EventCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-md border border-surface-dim/60 bg-card shadow-sm"
    >
      <div className="aspect-video animate-pulse bg-surface-container" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-4/5 animate-pulse rounded bg-surface-container" />
        <div className="h-3 w-3/5 animate-pulse rounded bg-surface-container" />
        <div className="h-3 w-full animate-pulse rounded bg-surface-container" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-surface-container" />
      </div>
    </div>
  )
}

export default EventCardSkeleton