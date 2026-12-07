import Pagination from '@/shared/components/common/Pagination'
import SelectField from '@/shared/components/common/SelectField'

// Chân bảng dùng chung:
// - Thông tin số bản ghi
// - Chọn số bản ghi mỗi trang
// - Điều hướng phân trang
function DataTablePagination({
  page,
  pageSize,
  total,
  pageSizes,
  noun = 'bản ghi',
  onPageChange,
  onPageSizeChange,
}) {
  if (total === 0) return null

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const currentPage = Math.min(page, totalPages)

  const from = (currentPage - 1) * pageSize + 1
  const to = Math.min(currentPage * pageSize, total)

  return (
    <div className="flex w-full min-w-0 flex-col items-center justify-between gap-4 border-t border-surface-dim/50 bg-surface-container-low/50 px-3 py-3 sm:px-4 xl:flex-row">
      <div className="flex min-w-0 flex-wrap items-center justify-center gap-4 text-center text-body-sm text-on-surface-variant">
        <span aria-live="polite">
          Hiển thị{' '}
          <strong className="text-on-surface">{from}–{to}</strong> trên{' '}
          <strong className="text-on-surface">{total}</strong> {noun}
        </span>

        <div className="flex items-center gap-2">
          <span>Số hàng:</span>

          <SelectField
            id="data-table-page-size"
            label="Số hàng mỗi trang"
            hideLabel
            options={pageSizes.map((size) => ({
              value: String(size),
              label: `${size} / trang`,
            }))}
            value={String(pageSize)}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="w-32 py-1.5"
          />
        </div>
      </div>

      <Pagination
        page={currentPage}
        totalPages={totalPages}
        onChange={onPageChange}
      />
    </div>
  )
}

export default DataTablePagination
