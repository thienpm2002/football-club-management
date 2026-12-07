import { ChevronRight } from 'lucide-react'

// Tiêu đề dùng chung cho các trang quản trị.
// sectionLabel cho phép mỗi khu vực có breadcrumb riêng.
function ManagementPageHeader({
  title,
  description,
  actions,
  sectionLabel = 'Quản trị hệ thống',
}) {
  return (
    <div className="mb-6 flex w-full min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex min-w-0 flex-wrap items-center gap-1 text-body-sm text-on-surface-variant">
          <span>{sectionLabel}</span>
          <ChevronRight size={14} className="shrink-0" />
          <span className="font-semibold text-primary">{title}</span>
        </div>

        <h1 className="wrap-break-word text-headline-lg font-bold tracking-tight text-on-surface">
          {title}
        </h1>

        {description && (
          <p className="mt-1 wrap-break-word text-body-md text-on-surface-variant">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex w-full min-w-0 shrink-0 flex-wrap items-center gap-3 sm:w-auto">
          {actions}
        </div>
      )}
    </div>
  )
}

export default ManagementPageHeader
