// Đầu trang cho các trang public (Sự kiện, Thư viện ảnh, Giới thiệu...).
// actions: nút/hành động ở bên phải (vd: "Tải ảnh lên").
function PageHeader({ icon: BadgeIcon, badge, title, description, actions }) {
  return (
    <section className="w-full border-b border-surface-dim/60 bg-surface-container-low py-10 md:py-12">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-end lg:px-8">
        <div className="flex max-w-3xl flex-col items-start">
          {badge && (
            <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-label-sm font-bold uppercase tracking-wider text-primary">
              {BadgeIcon && <BadgeIcon size={14} />}
              {badge}
            </span>
          )}

          <h1 className="mb-3 text-headline-xl font-bold tracking-tight text-on-surface sm:text-[40px] sm:leading-12">
            {title}
          </h1>

          {description && <p className="text-body-lg text-on-surface-variant">{description}</p>}
        </div>

        {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </section>
  )
}

export default PageHeader