import { Link } from "react-router-dom";
import Icon from "@/shared/components/common/Icon";
import { ROUTES } from "@/routes/paths";
import { DEFAULT_COVER } from "@/shared/lib/defaultImages";
import useHomeHero from "@/features/media/hooks/useHomeHero";
import useAuthStore from '@/features/auth/stores/auth.store'

const FEATURES = [
  { icon: "schedule", title: "Sinh hoạt định kỳ", desc: "Sinh hoạt phong trào định kỳ" },
  { icon: "stadium", title: "Sân 7 cỏ nhân tạo", desc: "Khu vực tham khảo (Hà Nội)" },
  { icon: "handshake", title: "Fair Play & Lành mạnh", desc: "Giao lưu thể thao, tôn trọng lẫn nhau" },
];

export default function HeroSection() {

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const { hero } = useHomeHero()
  
  return (
    <section className="relative w-full overflow-hidden bg-on-background text-on-primary">
      <div className="absolute inset-0 z-0">
        <img
          src={hero?.imageUrl ?? DEFAULT_COVER}
          alt=""
          className="size-full object-cover object-[center_75%]"
        />
        {/* Chỉ tối vừa đủ ở phía dưới và bên trái để chữ đọc được; phần còn lại giữ ảnh rõ */}
        <div className="absolute inset-0 bg-linear-to-t from-on-background/85 via-on-background/30 to-transparent" />
        <div className="absolute inset-0 bg-linear-to-r from-on-background/55 via-on-background/15 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-140 max-w-7xl flex-col justify-end px-4 py-space-xl sm:px-6 lg:min-h-160 lg:px-8 lg:py-28">
        <div className="mb-space-md flex w-fit items-center gap-space-xs rounded-full bg-surface-container-lowest/15 px-space-md py-1 backdrop-blur-md">
          <span className="size-2.5 animate-pulse rounded-full bg-primary-fixed" />
          <span className="text-label-sm uppercase tracking-wider text-primary-fixed">
            Cộng Đồng Bóng Đá Phong Trào
          </span>
        </div>

        <h1 className="mb-space-md max-w-4xl text-headline-xl font-bold tracking-tight text-surface-bright lg:text-[48px] lg:leading-14">
          Nơi Đam Mê Sân Cỏ Gắn Kết Những Người Anh Em
        </h1>

        <p className="mb-space-lg max-w-2xl text-body-lg leading-relaxed text-surface-variant">
          Câu lạc bộ bóng đá cộng đồng dành cho anh em đam mê thể thao phong trào tại tổ dân phố Phú Mỹ. Sinh hoạt
          thể thao định kỳ, rèn luyện thể lực lành mạnh, công bằng và minh bạch.
        </p>

        <div className="mb-space-xl flex flex-wrap items-center gap-space-md">
          <Link
            to={isAuthenticated ? ROUTES.MEMBERSHIP_REQUEST_HISTORY : ROUTES.REGISTER}
            className="group inline-flex w-full items-center justify-center gap-space-xs rounded-lg bg-primary px-space-lg py-3.5 text-title-md text-on-primary shadow-md transition-all hover:bg-primary-container sm:w-auto"
          >
            <span>Tham gia CLB ngay</span>
            <Icon name="arrow_forward" className="text-[20px] transition-transform group-hover:translate-x-1" />
          </Link>
          <a
            href="#upcoming-fixtures"
            className="inline-flex w-full items-center justify-center gap-space-xs rounded-lg bg-surface-container-lowest/10 px-space-lg py-3.5 text-title-md text-surface-bright backdrop-blur-sm transition-colors hover:bg-surface-container-lowest/20 sm:w-auto"
          >
            <Icon name="calendar_month" className="text-[20px]" />
            <span>Khám phá lịch giao lưu &amp; hoạt động</span>
          </a>
        </div>

        <div className="grid grid-cols-1 gap-space-md rounded-xl bg-surface-container-lowest/5 p-4 backdrop-blur-sm sm:grid-cols-3 sm:p-6">
          {FEATURES.map((f) => (
            <div key={f.icon} className="flex items-center gap-space-sm text-surface-bright">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/40 text-primary-fixed">
                <Icon name={f.icon} className="text-[20px]" />
              </div>
              <div className="flex flex-col">
                <span className="text-body-md font-semibold">{f.title}</span>
                <span className="text-body-sm text-surface-variant">{f.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
