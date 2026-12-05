import Icon from "@/shared/components/common/Icon";

const INFO = [
  { icon: "stadium", iconClass: "text-primary", title: "Sân Cỏ Nhân Tạo (Tham khảo)", desc: "Khu vực Hà Nội" },
  { icon: "schedule", iconClass: "text-secondary", title: "Kế Hoạch Sinh Hoạt", desc: "Định kỳ theo thông báo nội bộ (Minh họa)" },
];

export default function VenueStrip() {
  return (
    <section className="w-full bg-surface-container-lowest py-space-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-space-lg rounded-md border border-slate-200/60 bg-surface-container-low p-4 shadow-sm sm:p-6 lg:flex-row lg:p-8">
          <div className="flex items-center gap-space-md">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary-container text-on-primary shadow-sm">
              <Icon name="map" className="text-[32px]" />
            </div>
            <div className="flex flex-col">
              <span className="text-label-md font-bold uppercase tracking-wider text-primary">
                Địa điểm &amp; Sinh hoạt tham khảo
              </span>
              <h3 className="text-headline-md font-bold text-on-surface">Bạn muốn đến xem hoặc đá giao lưu?</h3>
              <p className="mt-1 text-body-md text-on-surface-variant">
                CLB luôn mở cửa đón chào anh em đến cổ vũ hoặc đăng ký giao lưu giao hữu câu lạc bộ vào các tối giữa
                tuần và cuối tuần.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-space-sm">
            {INFO.map((i) => (
              <div
                key={i.icon}
                className="flex items-center gap-space-xs rounded-md border border-slate-200/80 bg-surface-container-lowest px-space-md py-space-sm shadow-sm"
              >
                <Icon name={i.icon} className={`text-[20px] ${i.iconClass}`} />
                <div className="flex flex-col text-left">
                  <span className="text-body-md font-semibold text-on-surface">{i.title}</span>
                  <span className="text-body-sm text-outline">{i.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}