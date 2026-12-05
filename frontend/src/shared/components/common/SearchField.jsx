import { Search, X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

function SearchField({ value, onChange, placeholder, label = 'Tìm kiếm', className }) {
  return (
    <div className={cn('relative', className)}>
      <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-outline" />

      <input
        type="text"
        role="searchbox"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-surface-dim bg-surface pr-9 pl-10 text-body-md text-on-surface outline-none transition-all placeholder:text-outline/70 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
      />

      {value && (
        <button
          type="button"
          aria-label="Xóa từ khóa"
          onClick={() => onChange('')}
          className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer p-1 text-outline transition-colors hover:text-on-surface"
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}

export default SearchField