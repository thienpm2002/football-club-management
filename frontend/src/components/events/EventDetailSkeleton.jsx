function Bar({ className }) {
  return <div className={`animate-pulse rounded bg-surface-container ${className}`} />
}

// Khung chờ khi đang tải trang chi tiết.
function EventDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải sự kiện" className="space-y-8">
      <div className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card">
        <div className="h-90 animate-pulse bg-surface-container sm:h-105" />
        <div className="grid grid-cols-1 gap-5 bg-surface-container-low px-6 py-5 sm:grid-cols-3">
          <Bar className="h-10" />
          <Bar className="h-10" />
          <Bar className="h-10" />
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-surface-dim/60 bg-card p-6">
        <Bar className="h-5 w-48" />
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-4/5" />
      </div>
    </div>
  )
}

export default EventDetailSkeleton