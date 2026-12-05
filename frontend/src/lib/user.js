// Hàm thuần cho thông tin người dùng (avatar mặc định kiểu Google...).

// "Nguyễn Văn Hùng" -> "NH" (chữ đầu của họ + chữ đầu của tên). Một từ thì lấy chữ đầu. Không có tên -> ''.
export function getInitials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ''

  const first = Array.from(words[0])[0]
  if (words.length === 1) return first.toUpperCase()

  const last = Array.from(words[words.length - 1])[0]
  return (first + last).toUpperCase()
}

// Bảng màu avatar: toàn màu của design system, chữ trắng đều đủ tương phản.
const AVATAR_TONES = [
  'bg-primary text-on-primary',
  'bg-primary-container text-on-primary',
  'bg-secondary text-on-secondary',
  'bg-on-secondary-fixed-variant text-on-secondary',
  'bg-tertiary-container text-on-tertiary',
  'bg-outline text-on-primary',
]

// Cùng một tên luôn ra cùng một màu (giống Google: mỗi người một màu riêng, ổn định).
export function getAvatarTone(name = '') {
  let hash = 0
  for (const char of name.trim().toLowerCase()) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return AVATAR_TONES[hash % AVATAR_TONES.length]
}