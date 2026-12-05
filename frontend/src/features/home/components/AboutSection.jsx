import Icon from '@/shared/components/common/Icon';
import SectionHeader from "@/shared/components/common/SectionHeader";

const STATS = [
  { label: "Thành viên tham gia", icon: "groups", value: "Giao lưu", desc: "Anh em yêu bóng đá phong trào", valueClass: "text-primary" },
  { label: "Hình thức sinh hoạt", icon: "history", value: "Định kỳ", desc: "Hoạt động theo thông báo nội bộ", valueClass: "text-on-surface" },
  { label: "Hoạt động sân cỏ", icon: "sports_soccer", value: "Giao hữu", desc: "Nội bộ & các đội bóng bạn", valueClass: "text-on-surface" },
  { label: "Mô hình vận hành", icon: "verified", value: "Tự nguyện", desc: "Đóng góp minh bạch, phi lợi nhuận", valueClass: "text-primary" },
];

const VALUES = [
  {
    icon: "fitness_center",
    title: "Thể Thao Lành Mạnh",
    desc: "Ưu tiên hàng đầu là sức khỏe thể chất và tinh thần. Không ăn thua cay cú, nghiêm cấm va chạm cố ý và các hành vi phi thể thao trên mặt sân.",
    footer: "Rèn luyện bền bỉ mỗi tuần",
    iconClass: "bg-primary text-on-primary",
    footerClass: "text-primary",
  },
  {
    icon: "volunteer_activism",
    title: "Đoàn Kết & Tương Trợ",
    desc: "Hơn cả một đội bóng, đây là môi trường kết nối anh em nghề nghiệp, chia sẻ kinh nghiệm cuộc sống và luôn sẵn sàng giúp đỡ nhau trong công việc.",
    footer: "Gắn kết tình đồng đội",
    iconClass: "bg-secondary text-on-secondary",
    footerClass: "text-secondary",
  },
  {
    icon: "handshake",
    title: "Tôn Trọng Đối Thủ",
    desc: "Chào đón tất cả các câu lạc bộ bạn tại Hà Nội đến giao lưu văn minh. Hết trận là bắt tay uống nước, duy trì mối quan hệ bằng hữu lâu dài.",
    footer: "Tinh thần tôn trọng cao thượng",
    iconClass: "bg-tertiary-container text-on-tertiary",
    footerClass: "text-tertiary",
  },
];

export default function AboutSection() {
  return (
    <section className="w-full bg-surface py-space-xl lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          align="center"
          badge="Giới Thiệu Về CLB"
          title="Ngôi Nhà Chung Của Những Trái Tim Mê Bóng Đá"
          description="CLB là nơi kết nối những người anh em yêu thích bóng đá phong trào, cùng rèn luyện sức khỏe, giải tỏa căng thẳng sau giờ làm việc, đề cao tinh thần thể thao cao thượng (Fair Play), tôn trọng và gắn kết văn minh."
        />

        <div className="mb-space-xl grid grid-cols-2 gap-space-md lg:grid-cols-4 lg:gap-space-lg">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="flex flex-col justify-between rounded-md border border-slate-200/80 bg-surface-container-lowest p-4 shadow-sm transition-transform hover:-translate-y-1 sm:p-6"
            >
              <div className="mb-space-md flex items-center justify-between gap-2">
                <span className="text-label-md uppercase tracking-wider text-outline">{s.label}</span>
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
                  <Icon name={s.icon} className="text-[20px]" />
                </div>
              </div>
              <div>
                <span className={`block text-stat-display font-bold tracking-tight ${s.valueClass}`}>{s.value}</span>
                <span className="text-body-sm text-on-surface-variant">{s.desc}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-space-lg md:grid-cols-3">
          {VALUES.map((v) => (
            <div
              key={v.title}
              className="flex flex-col gap-space-sm rounded-md border border-slate-200/60 bg-surface-container-low p-4 sm:p-6"
            >
              <div className={`flex size-12 items-center justify-center rounded-lg shadow-sm ${v.iconClass}`}>
                <Icon name={v.icon} className="text-[24px]" />
              </div>
              <h3 className="pt-space-xs text-headline-md font-semibold text-on-surface">{v.title}</h3>
              <p className="text-body-md leading-relaxed text-on-surface-variant">{v.desc}</p>
              <div className={`mt-auto flex items-center gap-space-xs pt-space-md text-label-md ${v.footerClass}`}>
                <span>{v.footer}</span>
                <Icon name="check_circle" className="text-[16px]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}