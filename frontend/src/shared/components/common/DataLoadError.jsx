import { RefreshCw, ServerCrash } from 'lucide-react'

import EmptyState from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'

// Khối thông báo lỗi khi tải dữ liệu, hỗ trợ thử tải lại.
function DataLoadError({
  onRetry,
  message = 'Đã có lỗi xảy ra khi tải dữ liệu. Vui lòng thử lại.',
}) {
  return (
    <EmptyState
      icon={ServerCrash}
      title="Không tải được dữ liệu"
      description={message}
      action={
        <Button variant="soft" size="cta" onClick={onRetry}>
          <RefreshCw />
          Thử lại
        </Button>
      }
    />
  )
}

export default DataLoadError
