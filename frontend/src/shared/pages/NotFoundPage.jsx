import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, CalendarDays, ChevronRight, Home, Images } from 'lucide-react'

import { DEFAULT_COVER } from '@/shared/lib/defaultImages'
import { ROUTES } from '@/routes/paths'

// Nút nằm trên nền xanh đậm nên tự định kiểu, không dùng biến thể Button mặc định.
const BUTTON_BASE =
  'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold transition-all outline-none focus-visible:ring-3 focus-visible:ring-white/50 active:translate-y-px [&_svg]:size-4 [&_svg]:shrink-0'

const QUICK_LINKS = [
  {
    to: ROUTES.EVENTS,
    icon: CalendarDays,
    title: 'Sự kiện & trận đấu',
    description: 'Lịch thi đấu và kết quả của CLB',
  },
  {
    to: ROUTES.MEDIA,
    icon: Images,
    title: 'Thư viện ảnh & video',
    description: 'Khoảnh khắc đáng nhớ trên sân',
  },
]

// Điểm các đỉnh ngũ giác đều, đỉnh đầu hướng lên trên.
function pentagonPoints(cx, cy, radius, rotation = 0) {
  return Array.from({ length: 5 }, (_, index) => {
    const angle = ((-90 + rotation + index * 72) * Math.PI) / 180
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`
  }).join(' ')
}

function polar(radius, degrees) {
  const angle = (degrees * Math.PI) / 180
  return [radius * Math.cos(angle), radius * Math.sin(angle)]
}

// Quả bóng thay cho chữ "0" trong "404".
function Ball({ className }) {
  const spokes = Array.from({ length: 5 }, (_, index) => -90 + index * 72)

  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" className={className}>
      <defs>
        <clipPath id="not-found-ball-clip">
          <circle r="46" />
        </clipPath>
      </defs>

      <circle r="46" className="fill-white stroke-on-surface" strokeWidth="3" />

      <g clipPath="url(#not-found-ball-clip)" className="fill-on-surface stroke-on-surface" strokeLinejoin="round">
        <polygon points={pentagonPoints(0, 0, 14)} strokeWidth="1" />

        {spokes.map((degrees) => {
          const [startX, startY] = polar(14, degrees)
          const [endX, endY] = polar(31, degrees)
          const [leftX, leftY] = polar(52, degrees - 24)
          const [rightX, rightY] = polar(52, degrees + 24)

          return (
            <g key={degrees} fill="none" strokeWidth="2.2" strokeLinecap="round">
              <line x1={startX} y1={startY} x2={endX} y2={endY} />
              <line x1={endX} y1={endY} x2={leftX} y2={leftY} />
              <line x1={endX} y1={endY} x2={rightX} y2={rightY} />
            </g>
          )
        })}

        {spokes.map((degrees) => {
          const [patchX, patchY] = polar(45, degrees + 36)
          return (
            <polygon
              key={degrees}
              points={pentagonPoints(patchX, patchY, 11, degrees + 36 + 90)}
              strokeWidth="1"
            />
          )
        })}
      </g>
    </svg>
  )
}

function NotFoundPage() {
  const navigate = useNavigate()
  const { pathname, key } = useLocation()

  // key === 'default' nghĩa là vào thẳng trang này, không có trang trước trong ứng dụng.
  const canGoBack = key !== 'default'

    return (
        <section className="relative isolate -mb-20 flex min-h-[70vh] items-center justify-center overflow-hidden px-4 py-16 sm:px-6">
            <img
                src={DEFAULT_COVER}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 size-full object-cover"
            />

            <div className="flex w-full max-w-2xl flex-col items-center text-center">
                <span className="mb-6 inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-label-sm font-bold tracking-wider text-primary-fixed uppercase backdrop-blur-sm">
                    Lỗi 404 · Không tìm thấy trang
                </span>

                <div role="img" aria-label="404" className="mb-2 flex items-end justify-center gap-1 sm:gap-3">
                    <span aria-hidden="true" className="text-[6.5rem] leading-none font-extrabold tracking-tighter text-primary-fixed sm:text-[10rem]">
                        4
                    </span>

                    <div className="mb-3 flex flex-col items-center sm:mb-5">
                        <Ball className="size-24 motion-safe:animate-bounce sm:size-36" />
                        <div className="mt-1 h-2 w-16 rounded-full bg-black/30 blur-[2px] sm:w-24" />
                    </div>

                    <span aria-hidden="true" className="text-[6.5rem] leading-none font-extrabold tracking-tighter text-primary-fixed sm:text-[10rem]">
                        4
                    </span>
                </div>

                <h1 className="mb-3 text-headline-xl font-bold text-white">Bóng đã ra ngoài biên!</h1>

                <p className="mb-4 max-w-md text-body-lg text-white/80">
                    Trang bạn tìm không tồn tại hoặc đã được chuyển đi. Hãy quay lại sân chính để tiếp tục nhé.
                </p>

                <code className="mb-8 max-w-full truncate rounded-lg bg-white/10 px-3 py-1.5 text-body-sm text-white/80">
                    {pathname}
                </code>

                <div className="mb-12 flex flex-col items-center gap-3 sm:flex-row">
                    <Link
                        to={ROUTES.HOME}
                        className={`${BUTTON_BASE} bg-white text-primary-container hover:bg-white/90`}
                    >
                        <Home />
                        Về trang chủ
                    </Link>

                    {canGoBack && (
                        <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className={`${BUTTON_BASE} border border-white/40 text-white hover:bg-white/10`}
                        >
                        <ArrowLeft />
                        Quay lại trang trước
                        </button>
                    )}
                </div>

                <div className="w-full">
                    <p className="mb-3 text-label-sm font-bold tracking-wider text-white/70 uppercase">
                        Có thể bạn đang tìm
                    </p>

                    <div className="grid gap-3 sm:grid-cols-2">
                        {QUICK_LINKS.map(({ to, icon: LinkIcon, title, description }) => (
                        <Link
                            key={to}
                            to={to}
                            className="group flex items-center gap-3 rounded-xl border border-surface-dim/60 bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                        >
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-container">
                            <LinkIcon size={20} />
                            </span>

                            <span className="min-w-0 flex-1">
                            <span className="block text-title-md font-semibold text-on-surface">{title}</span>
                            <span className="block truncate text-body-sm text-on-surface-variant">{description}</span>
                            </span>

                            <ChevronRight size={18} className="shrink-0 text-outline transition-transform group-hover:translate-x-0.5" />
                        </Link>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}

export default NotFoundPage