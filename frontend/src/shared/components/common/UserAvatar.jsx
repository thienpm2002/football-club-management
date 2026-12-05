import { useState } from 'react'
import { UserRound } from 'lucide-react'

import { getAvatarTone, getInitials } from '@/features/user/lib/user'
import { cn } from '@/shared/lib/utils'

const SIZES = {
  sm: { box: 'size-8 text-xs', icon: 16 },
  md: { box: 'size-10 text-sm', icon: 20 },
  lg: { box: 'size-12 text-base', icon: 24 },
  xl: { box: 'size-28 text-4xl', icon: 48 },
}

// Thứ tự ưu tiên: ảnh của người dùng -> chữ cái đầu trên nền màu (kiểu Google) -> icon người.
// Ảnh lỗi (link hỏng) cũng tự rơi xuống chữ cái đầu.
function UserAvatar({ name, src, size = 'md', className }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const showImage = Boolean(src) && failedSrc !== src
  const initials = getInitials(name)
  const { box, icon } = SIZES[size]

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold select-none',
        box,
        !showImage && (initials ? getAvatarTone(name) : 'bg-surface-container text-outline'),
        className,
      )}
    >
      {showImage ? (
        <img src={src} alt="" className="size-full object-cover" onError={() => setFailedSrc(src)} />
      ) : initials ? (
        initials
      ) : (
        <UserRound size={icon} />
      )}
    </span>
  )
}

export default UserAvatar