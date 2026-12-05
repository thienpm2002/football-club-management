import { Link, Outlet } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Images, ShieldCheck, Users } from 'lucide-react'

import Logo from '@/shared/components/common/Logo'
import { SITE } from '@/shared/lib/constants'
import { ROUTES } from '@/routes/paths'

const benefits = [
  {
    icon: CalendarDays,
    text: 'Xem lịch tập luyện, thi đấu giao hữu cuối tuần và sự kiện sinh hoạt mới nhất.',
  },
  {
    icon: Images,
    text: 'Chia sẻ hình ảnh, video highlight trận đấu và bình luận gắn kết cùng đồng đội.',
  },
  {
    icon: Users,
    text: 'Không gian sinh hoạt minh bạch, lành mạnh và văn minh vì niềm đam mê bóng đá sân cỏ.',
  },
]

function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-surface font-sans text-on-surface antialiased selection:bg-primary-soft selection:text-primary">
      {/* Header */}
      <header className="mx-auto flex w-full max-w-7xl items-center px-4 py-6 sm:px-6 lg:px-8">
        <Link
          to={ROUTES.HOME}
          className="group inline-flex items-center gap-2.5 text-body-md font-semibold text-on-surface-variant transition-colors hover:text-primary"
        >
          <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-0.5" />
          <span>Quay về trang chủ</span>
        </Link>
      </header>

      {/* Main authentication area */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-start justify-center px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid w-full grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Desktop branding panel */}
          <section className="hidden flex-col justify-between py-2 lg:col-span-5 lg:flex">
            <div className="space-y-6">
              <Logo linked={false} subtitle={SITE.community} />

              <div className="space-y-3 pt-4">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-primary-fixed-dim/60 bg-primary-soft px-3 py-1 text-label-md tracking-wide text-primary">
                  <ShieldCheck size={15} />
                  <span>HỆ THỐNG NỘI BỘ THÀNH VIÊN</span>
                </div>

                <h1 className="text-3xl font-extrabold leading-[1.2] tracking-tight text-on-surface sm:text-4xl">
                  Kết nối cùng cộng đồng bóng đá!
                </h1>

                <p className="pt-1 text-[15px] leading-relaxed text-on-surface-variant">
                  Đồng hành cùng câu lạc bộ, chia sẻ đam mê và cập nhật những hoạt động bóng đá mới nhất.
                </p>
              </div>

              <div className="space-y-3.5 border-t border-surface-dim/50 pt-6">
                {benefits.map(({ icon: BenefitIcon, text }) => (
                  <div key={text} className="flex items-start gap-3">
                    <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                      <BenefitIcon size={15} />
                    </div>
                    <p className="text-body-md leading-normal text-on-surface-variant">{text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex items-center gap-2 pt-4 text-[13px] text-outline">
              <ShieldCheck size={16} className="text-primary" />
              <span>Bảo mật thông tin &amp; quản trị nội bộ chuẩn mực</span>
            </div>
          </section>

          {/* Page content */}
          <section className="mx-auto w-full max-w-md lg:col-span-7 lg:max-w-none">
            {/* Mobile branding */}
            <div className="mb-6 flex flex-col items-center text-center lg:hidden">
              <Logo stacked linked={false} subtitle={SITE.community} />
            </div>

            <Outlet />
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="mx-auto w-full max-w-7xl px-4 py-6 text-center sm:px-6 lg:px-8">
        <p className="text-label-md font-normal text-outline">
          © {SITE.name}. Bản quyền thuộc cộng đồng thành viên.
        </p>
      </footer>
    </div>
  )
}

export default AuthLayout