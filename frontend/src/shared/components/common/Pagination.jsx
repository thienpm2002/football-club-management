import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'

// [1, '…', 4, 5, 6, '…', 10]
function getPageItems(page, total) {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1)

  const items = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(total - 1, page + 1)

  if (start > 2) items.push('start-ellipsis')
  for (let current = start; current <= end; current += 1) items.push(current)
  if (end < total - 1) items.push('end-ellipsis')

  items.push(total)
  return items
}

function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Phân trang" className="flex items-center justify-center gap-2 pt-2">
      <Button variant="outline" size="lg" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft />
        Trước
      </Button>

      {getPageItems(page, totalPages).map((item) =>
        typeof item === 'string' ? (
          <span key={item} className="px-1 text-on-surface-variant" aria-hidden="true">
            …
          </span>
        ) : (
          <Button
            key={item}
            variant={item === page ? 'default' : 'outline'}
            size="icon-lg"
            aria-label={`Trang ${item}`}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onChange(item)}
          >
            {item}
          </Button>
        ),
      )}

      <Button variant="outline" size="lg" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Sau
        <ChevronRight />
      </Button>
    </nav>
  )
}

export default Pagination