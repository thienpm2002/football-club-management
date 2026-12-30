function EventCardSkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
      <div className="space-y-3 border-b border-surface-dim/60 bg-surface-container-low p-5">
        <div className="h-6 w-24 animate-pulse rounded-full bg-surface-container" />
        <div className="h-14 w-4/5 animate-pulse rounded bg-surface-container" />
      </div>
      <div className="space-y-4 p-5">
        {[1, 2, 3].map((key) => (
          <div key={key} className="h-10 animate-pulse rounded bg-surface-container" />
        ))}
      </div>
    </div>
  )
}

export default EventCardSkeleton