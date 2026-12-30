import { Menu } from '@base-ui/react/menu'
import {
  Edit,
  EllipsisVertical,
  Eye,
  EyeOff,
  Home,
  Image as ImageIcon,
  Lock,
  Star,
  Trash2,
  Video,
} from 'lucide-react'

import { formatFileSize } from '@/features/media/lib/media'
import { formatShortDate } from '@/shared/lib/utils'

const ITEM =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface outline-none data-highlighted:bg-surface-container-low'

function Thumb({ item, onOpen }) {
  const Icon = item.type === 'video' ? Video : ImageIcon

  return (
    <button
      type="button"
      aria-label={`Xem ${item.title}`}
      onClick={() => onOpen(item)}
      className="flex size-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-surface-container text-outline transition-opacity hover:opacity-80"
    >
      {item.thumbnail ? (
        <img src={item.thumbnail} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <Icon size={22} />
      )}
    </button>
  )
}

function TitleButton({ item, onOpen, className }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={`cursor-pointer text-left font-semibold text-on-surface hover:text-primary ${className}`}
    >
      {item.title}
    </button>
  )
}  

function Badges({ item, isCover }) {
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5">
      {item.homeHero && (
        <span className="inline-flex items-center gap-1 rounded bg-primary-fixed px-2 py-0.5 text-[10px] font-bold text-on-primary-fixed">
          <Home size={11} /> ẢNH TRANG CHỦ
        </span>
      )}
      {isCover && (
        <span className="inline-flex items-center gap-1 rounded bg-primary-fixed px-2 py-0.5 text-[10px] font-bold text-on-primary-fixed">
          <Star size={11} /> ẢNH BÌA SỰ KIỆN
        </span>
      )}
      {item.isHidden && (
        <span className="rounded bg-surface-container px-2 py-0.5 text-[10px] font-bold text-on-surface-variant">ĐÃ ẨN</span>
      )}
      {item.isPrivate && (
        <span className="inline-flex items-center gap-1 rounded bg-surface-container px-2 py-0.5 text-[10px] font-bold text-on-surface-variant">
          <Lock size={11} /> CHỈ THÀNH VIÊN
        </span>
      )}
      {item.uploadStatus === 'PENDING' && (
        <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">ĐANG TẢI LÊN</span>
      )}
    </div>
  )
}

function contextLabel(item, eventTitles) {
  if (item.eventId) return eventTitles[item.eventId] ?? `Sự kiện #${item.eventId}`
  return 'Không gắn sự kiện'
}

function Actions({ item, isCover, onEdit, onToggleHidden, onToggleHero, onToggleCover, onDelete }) {
  const canBeHero =
    item.type === 'photo' && !item.isPrivate && !item.isHidden && item.uploadStatus === 'READY'

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Thao tác với ${item.title}`}
        className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container"
      >
        <EllipsisVertical size={20} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6} className="z-60">
          <Menu.Popup className="w-60 rounded-xl border border-surface-dim/60 bg-card p-1.5 shadow-xl outline-none">
            <Menu.Item onClick={() => onEdit(item)} className={ITEM}>
              <Edit size={17} className="text-outline" />
              Sửa thông tin
            </Menu.Item>

            {(canBeHero || item.homeHero) && (
              <Menu.Item onClick={() => onToggleHero(item)} className={ITEM}>
                <Home size={17} className="text-primary" />
                {item.homeHero ? 'Bỏ khỏi trang chủ' : 'Đặt làm ảnh trang chủ'}
              </Menu.Item>
            )}

            {((canBeHero && item.eventId) || isCover) && (
              <Menu.Item onClick={() => onToggleCover(item)} className={ITEM}>
                <Star size={17} className="text-primary" />
                {isCover ? 'Bỏ ảnh bìa sự kiện' : 'Đặt làm ảnh bìa sự kiện'}
              </Menu.Item>
            )}

            <Menu.Item onClick={() => onToggleHidden(item)} className={ITEM}>
              {item.isHidden ? (
                <Eye size={17} className="text-outline" />
              ) : (
                <EyeOff size={17} className="text-outline" />
              )}
              {item.isHidden ? 'Hiện lại' : 'Ẩn'}
            </Menu.Item>

            <Menu.Item onClick={() => onDelete(item)} className={`${ITEM} text-error`}>
              <Trash2 size={17} />
              Xóa
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

// eventTitles: { [eventId]: tên sự kiện }
function ManagerMediaTable({ items, eventTitles, isFetching, onOpen, isEventCover, ...actions }) {
  return (
    <div className={`w-full min-w-0 transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
      <div className="divide-y divide-surface-dim/50 xl:hidden">
        {items.map((item) => (
          <article key={item.id} className="flex items-start gap-3 p-4">
            <Thumb item={item} onOpen={onOpen} />

            <div className="min-w-0 flex-1">
              <TitleButton item={item} onOpen={onOpen} className="wrap-break-word" />
              <Badges item={item} isCover={isEventCover(item)} />
              <p className="mt-2 text-xs text-on-surface-variant">
                {contextLabel(item, eventTitles)} • {formatFileSize(item.sizeBytes)} • {formatShortDate(item.createdAt)}
              </p>
            </div>

            <Actions item={item} isCover={isEventCover(item)} {...actions} />
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full min-w-200 border-collapse text-left text-sm">
          <caption className="sr-only">Danh sách ảnh và video</caption>
          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {['Nội dung', 'Loại', 'Gắn với', 'Dung lượng', 'Ngày tải', ''].map((header, index) => (
                <th key={index} scope="col" className="px-4 py-3 text-label-md font-semibold text-on-surface-variant">
                  {header || <span className="sr-only">Thao tác</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-dim/40">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-surface-container-low/60">
                <td className="max-w-96 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Thumb item={item} onOpen={onOpen} />
                    <div className="min-w-0">
                      <TitleButton item={item} onOpen={onOpen} className="line-clamp-2" />
                      <Badges item={item} isCover={isEventCover(item)} />
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-on-surface-variant">{item.type === 'video' ? 'Video' : 'Hình ảnh'}</td>
                <td className="max-w-56 px-4 py-3 text-on-surface-variant">
                  <span className="line-clamp-2">{contextLabel(item, eventTitles)}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-on-surface-variant">{formatFileSize(item.sizeBytes)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-on-surface-variant">{formatShortDate(item.createdAt)}</td>
                <td className="px-4 py-3 text-right"><Actions item={item} isCover={isEventCover(item)} {...actions} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ManagerMediaTable