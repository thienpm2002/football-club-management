import Icon from "@/shared/components/common/Icon";
import SectionHeader from "@/shared/components/common/SectionHeader";
import GalleryTile from "@/features/home/components/GalleryTile";
import { ROUTES } from "@/routes/paths";
import { GALLERY } from "@/features/home/lib/mockData";

export default function GallerySection() {
  const { featured, action, huddle, fairPlay } = GALLERY;

  return (
    <section className="w-full bg-surface py-space-xl lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          badge="Khoảnh Khắc CLB"
          title="Nét Đẹp Trên Sân Cỏ & Băng Ghế Kỹ Thuật"
          description="Từng giọt mồ hôi, từng tiếng reo hò và những nụ cười sau giờ bóng lăn được lưu giữ trọn vẹn."
          action={{ label: "Xem thư viện ảnh toàn bộ", to: ROUTES.MEDIA, icon: "photo_library" }}
        />

        <div className="grid grid-cols-1 gap-space-md md:grid-cols-12 lg:gap-space-lg">
          <GalleryTile
            image={featured.image}
            alt={featured.alt}
            className="min-h-85 md:col-span-7 md:min-h-110"
            contentClassName="flex flex-col p-4 sm:p-6"
            overlayClassName="from-on-background/80"
          >
            <span className="text-label-sm font-semibold uppercase tracking-wider text-primary-fixed">
              {featured.eyebrow}
            </span>
            <h4 className="mt-1 text-headline-md font-bold">{featured.title}</h4>
            <div className="mt-2 flex flex-wrap items-center gap-space-md text-body-sm text-surface-variant">
              <span className="flex items-center gap-1">
                <Icon name="location_on" className="text-[16px]" /> {featured.location}
              </span>
              <span className="flex items-center gap-1">
                <Icon name="favorite" className="text-[16px]" /> {featured.likes} lượt thích
              </span>
            </div>
          </GalleryTile>

          <div className="grid min-h-110 grid-rows-2 gap-space-md md:col-span-5 lg:gap-space-lg">
            <GalleryTile
              image={action.image}
              alt={action.alt}
              className="min-h-50"
              contentClassName="p-4"
              overlayClassName="from-on-background/80"
            >
              <span className="text-label-sm font-semibold uppercase tracking-wider text-secondary-fixed">
                {action.eyebrow}
              </span>
              <h5 className="text-title-md font-bold">{action.title}</h5>
            </GalleryTile>

            <div className="grid grid-cols-2 gap-space-md lg:gap-space-lg">
              {[huddle, fairPlay].map((tile) => (
                <GalleryTile key={tile.title} image={tile.image} alt={tile.alt}>
                  <span className="block text-label-sm text-surface-variant">{tile.eyebrow}</span>
                  <span className="line-clamp-1 text-body-md font-semibold">{tile.title}</span>
                </GalleryTile>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}