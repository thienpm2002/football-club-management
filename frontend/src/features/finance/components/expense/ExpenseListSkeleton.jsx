function ExpenseListSkeleton({ count = 5 }) {
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="animate-pulse space-y-4 rounded-xl border border-surface-dim/60 p-4"
        >
          <div className="h-5 w-2/3 rounded bg-surface-container" />
          <div className="h-4 w-full rounded bg-surface-container-low" />
          <div className="h-4 w-1/2 rounded bg-surface-container-low" />
          <div className="h-10 rounded bg-surface-container-low" />
        </div>
      ))}
    </div>
  )
}

export default ExpenseListSkeleton
