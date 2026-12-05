// Dùng cho "không có kết quả", "lỗi tải dữ liệu"... Truyền nút hành động qua `action`.
function EmptyState({ icon: StateIcon, title, description, action }) {
  return (
    <div className="flex w-full flex-col items-center justify-center rounded-xl border border-surface-dim/60 bg-card px-6 py-16 text-center shadow-sm">
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-surface-container-low text-outline">
        <StateIcon size={28} />
      </div>

      <h3 className="mb-2 text-headline-md font-bold text-on-surface">{title}</h3>

      {description && (
        <p className="mb-6 max-w-md text-body-md leading-relaxed text-on-surface-variant">{description}</p>
      )}

      {action}
    </div>
  )
}

export default EmptyState