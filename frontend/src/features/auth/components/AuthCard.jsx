import { cn } from '@/shared/lib/utils'

// Khung thẻ trắng dùng cho MỌI trang auth (form và trạng thái).
function AuthCard({ title, description, className, children }) {
  return (
    <div className="mx-auto w-full max-w-md lg:max-w-none">
      <div className={cn('rounded-xl border border-surface-dim/60 bg-card p-7 shadow-card sm:p-10', className)}>
        {(title || description) && (
          <div className="mb-7">
            {title && (
              <h2 className="text-2xl font-bold tracking-tight text-on-surface sm:text-[26px]">{title}</h2>
            )}
            {description && <p className="mt-1.5 text-body-md text-on-surface-variant">{description}</p>}
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

export default AuthCard