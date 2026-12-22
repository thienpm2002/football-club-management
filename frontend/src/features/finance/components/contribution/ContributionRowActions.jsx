import { Menu } from '@base-ui/react/menu'

import {
  EllipsisVertical,
  Eye,
  Pencil,
  RotateCcw,
  XCircle,
} from 'lucide-react'

const itemClass =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface outline-none transition-colors data-highlighted:bg-surface-container-low data-highlighted:text-primary'

function ContributionRowActions({
  contribution,
  onView,
  onEdit,
  onReopen,
  onCancel,
}) {
  const isPending = contribution.status === 'PENDING'
  const isCancelled = contribution.status === 'CANCELLED'

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Thao tác khoản đóng góp ${contribution.id}`}
        className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface data-popup-open:bg-surface-container"
      >
        <EllipsisVertical size={20} />
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={6}
          className="z-60"
        >
          <Menu.Popup className="w-52 rounded-xl border border-surface-dim/60 bg-card p-1.5 shadow-xl outline-none animate-in fade-in zoom-in-95 duration-150">
            <Menu.Item
              onClick={() => onView(contribution)}
              className={itemClass}
            >
              <Eye size={18} className="text-outline" />
              Xem chi tiết
            </Menu.Item>

            {isPending && (
              <>
                <Menu.Separator className="my-1 h-px bg-surface-dim/60" />

                <Menu.Item
                  onClick={() => onEdit(contribution)}
                  className={itemClass}
                >
                  <Pencil size={18} className="text-outline" />
                  Sửa
                </Menu.Item>

                <Menu.Item
                  onClick={() => onCancel(contribution)}
                  className={`${itemClass} data-highlighted:text-error`}
                >
                  <XCircle size={18} className="text-error" />
                  Hủy khoản đóng
                </Menu.Item>
              </>
            )}

            {isCancelled && (
              <>
                <Menu.Separator className="my-1 h-px bg-surface-dim/60" />

                <Menu.Item
                  onClick={() => onReopen(contribution)}
                  className={itemClass}
                >
                  <RotateCcw size={18} className="text-outline" />
                  Mở lại
                </Menu.Item>
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

export default ContributionRowActions