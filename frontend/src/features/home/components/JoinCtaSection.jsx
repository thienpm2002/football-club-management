import { Link } from "react-router-dom";
import Icon from "@/shared/components/common/Icon";
import { ROUTES } from "@/routes/paths";

import useAuthStore from '@/features/auth/stores/auth.store'

const CRITERIA = [
  "Tham gia với tinh thần văn minh, fair-play, tôn trọng anh em.",
  "Tham gia sinh hoạt với tinh thần trách nhiệm, vui vẻ và rèn luyện thể thao.",
  "Tinh thần trách nhiệm và tương trợ lẫn nhau ngoài sân cỏ.",
];

export default function JoinCtaSection() {

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  return (
    <section className="relative w-full overflow-hidden bg-primary py-space-xl text-on-primary lg:py-24">
      <div className="pointer-events-none absolute inset-0 opacity-10">
        <svg className="size-full" preserveAspectRatio="none" viewBox="0 0 1000 600" xmlns="http://www.w3.org/2000/svg">
          <circle cx="500" cy="300" r="160" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="500" y1="0" x2="500" y2="600" stroke="currentColor" strokeWidth="2" />
          <rect x="0" y="150" width="200" height="300" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="800" y="150" width="200" height="300" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>

      <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <span className="mb-space-md rounded-full bg-primary-fixed/20 px-space-md py-1 text-label-md font-bold uppercase tracking-wider text-primary-fixed">
          Tuyển Thêm Thành Viên Phong Trào
        </span>

        <h2 className="mb-space-md max-w-3xl text-headline-xl font-bold tracking-tight text-surface-bright lg:text-[42px] lg:leading-12.5">
          Bạn Muốn Tìm Một Đội Bóng Gắn Bó &amp; Sinh Hoạt Đều Đặn?
        </h2>

        <p className="mb-space-xl max-w-2xl text-body-lg leading-relaxed text-primary-fixed-dim">
          Để tham gia sinh hoạt cùng CLB, bạn chỉ cần tạo tài khoản trên hệ thống trước. Sau khi hoàn tất đăng ký tài
          khoản, bạn có thể gửi phiếu đăng ký tham gia CLB để Ban cán sự sắp xếp buổi giao lưu thử chân.
        </p>

        <div className="mb-space-xl grid w-full max-w-3xl grid-cols-1 gap-space-md text-left sm:grid-cols-3">
          {CRITERIA.map((text) => (
            <div
              key={text}
              className="flex items-start gap-space-sm rounded-xl bg-surface-container-lowest/10 p-4 backdrop-blur-md"
            >
              <Icon name="check_circle" className="mt-0.5 shrink-0 text-[22px] text-primary-fixed" />
              <span className="text-body-md text-surface-bright">{text}</span>
            </div>
          ))}
        </div>

        <div className="mb-3 flex flex-col items-center gap-space-md sm:flex-row">
          <Link
            to={isAuthenticated ? ROUTES.MEMBERSHIP_REQUEST_HISTORY : ROUTES.REGISTER}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-surface-container-lowest px-8 py-3.5 text-title-md font-bold text-primary shadow-lg transition-all hover:scale-105 hover:bg-surface-container-low sm:w-auto"
          >
            <Icon name="how_to_reg" className="text-[22px]" />

            <span>
              {isAuthenticated
                ? 'Gửi yêu cầu tham gia CLB'
                : 'Đăng ký tài khoản'}
            </span>
          </Link>
          <Link
            to={ROUTES.ABOUT}
            className="inline-flex w-full items-center justify-center gap-space-xs rounded-lg px-6 py-3.5 text-title-md text-surface-bright transition-colors hover:bg-surface-container-lowest/10 sm:w-auto"
          >
            <span>Tìm hiểu quy chế &amp; điều lệ hoạt động</span>
            <Icon name="arrow_forward" className="text-[20px]" />
          </Link>
        </div>

        <p className="max-w-md text-center text-xs text-primary-fixed/80">
          * Lưu ý: Đăng ký tài khoản hệ thống giúp bạn quản lý thông tin trước khi gửi phiếu đăng ký tham gia đội bóng
          chính thức.
        </p>
      </div>
    </section>
  );
}