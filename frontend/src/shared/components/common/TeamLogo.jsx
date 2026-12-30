import { cn } from '@/shared/lib/utils'

const SKIP_WORDS = ['clb', 'fc', 'doi', 'đội']

// "CLB Phú Mỹ" -> "PM", "Hà Nội FC" -> "HN", "Titan" -> "TI"
function getInitials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const meaningful = words.filter((word) => !SKIP_WORDS.includes(word.toLowerCase()))
  const source = meaningful.length > 0 ? meaningful : words

  if (source.length === 0) return '?'
  if (source.length === 1) return source[0].slice(0, 2).toUpperCase()

  return (source[0][0] + source[1][0]).toUpperCase()
}

// Logo mặc định của đội: huy hiệu có chữ cái đầu. side="a" là CLB (màu chính), "b" là đối thủ.
// Khi có ảnh logo thật thì truyền logoUrl.
function TeamLogo({ name, side = 'a', logoUrl, className }) {
  if (logoUrl) {
    return <img src={logoUrl} alt="" className={cn('size-11 object-contain sm:size-14', className)} />
  }

  return (
    <svg
      viewBox="0 0 64 72"
      role="img"
      aria-label={name ? `Huy hiệu ${name}` : 'Huy hiệu đội'}
      className={cn('size-11 drop-shadow-sm sm:size-14', className)}
    >
      <path
        d="M32 2 L58 12 V36 C58 52 46 64 32 70 C18 64 6 52 6 36 V12 Z"
        className={side === 'a' ? 'fill-primary' : 'fill-secondary'}
      />
      <path
        d="M32 8 L52 16 V36 C52 48 43 58 32 63 C21 58 12 48 12 36 V16 Z"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.4"
        strokeWidth="2"
      />
      <text
        x="32"
        y="42"
        textAnchor="middle"
        fontSize="20"
        fontWeight="700"
        fill="#ffffff"
        style={{ fontFamily: 'inherit' }}
      >
        {getInitials(name)}
      </text>
    </svg>
  )
}

export default TeamLogo