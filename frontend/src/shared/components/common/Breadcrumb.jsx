import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

// items: [{ label, to?, icon? }] - phần tử cuối là trang hiện tại (không có link).
function Breadcrumb({ items }) {
  return (
    <nav aria-label="Đường dẫn" className="w-full border-b border-surface-dim/50 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-md text-on-surface-variant">
          {items.map((item, index) => {
            const isLast = index === items.length - 1
            const ItemIcon = item.icon

            return (
              <li key={`${item.label}-${index}`} className="flex max-w-full min-w-0 items-center gap-2">
                {index > 0 && <ChevronRight size={16} className="shrink-0 text-outline" />}

                {isLast || !item.to ? (
                  <span aria-current={isLast ? 'page' : undefined} className="truncate font-semibold text-on-surface">
                    {item.label}
                  </span>
                ) : (
                  <Link to={item.to} className="flex min-w-0 items-center gap-1.5 transition-colors hover:text-primary">
                    {ItemIcon && <ItemIcon size={18} className="shrink-0" />}
                    <span className="truncate">{item.label}</span>
                  </Link>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </nav>
  )
}

export default Breadcrumb