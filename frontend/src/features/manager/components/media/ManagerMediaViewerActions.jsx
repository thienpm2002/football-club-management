import { Edit, ExternalLink, Eye, EyeOff, Home, Star, Trash2 } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'

// Thao tác của manager ngay trong cửa sổ xem lớn.
function ManagerMediaViewerActions({ item, isEventCover, onEdit, onToggleHidden, onToggleHero, onToggleCover, onDelete }) {
  const canBeHero = item.type === 'photo' && !item.isPrivate && !item.isHidden
  const originalUrl = item.type === 'video' ? item.videoUrl : item.url

  return (
    <div className="flex flex-wrap gap-2 border-t border-surface-dim/60 pt-4">
      <Button type="button" variant="soft" size="md" onClick={() => onEdit(item)}>
        <Edit /> Sửa thông tin
      </Button>

      {(canBeHero || item.homeHero) && (
        <Button type="button" variant="soft" size="md" onClick={() => onToggleHero(item)}>
          <Home /> {item.homeHero ? 'Bỏ khỏi trang chủ' : 'Đặt làm ảnh trang chủ'}
        </Button>
      )}

      {canBeHero && item.eventId && (
        <Button type="button" variant="soft" size="md" onClick={() => onToggleCover(item)}>
          <Star /> {isEventCover ? 'Bỏ ảnh bìa sự kiện' : 'Đặt làm ảnh bìa sự kiện'}
        </Button>
      )}

      <Button type="button" variant="soft" size="md" onClick={() => onToggleHidden(item)}>
        {item.isHidden ? <Eye /> : <EyeOff />}
        {item.isHidden ? 'Hiện lại' : 'Ẩn'}
      </Button>

      {originalUrl && (
        <a
          href={originalUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-muted px-4 text-sm font-medium text-muted-foreground transition-all hover:bg-muted/80"
        >
          <ExternalLink size={16} /> Mở bản gốc
        </a>
      )}

      <Button type="button" variant="destructive" size="md" onClick={() => onDelete(item)}>
        <Trash2 /> Xóa
      </Button>
    </div>
  )
}

export default ManagerMediaViewerActions