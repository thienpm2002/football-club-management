import { ImageOff } from "lucide-react";

import EmptyState from "@/shared/components/common/EmptyState";
import SectionHeader from "@/shared/components/common/SectionHeader";
import GalleryTile from "@/features/home/components/GalleryTile";
import { ROUTES } from "@/routes/paths";
import useMediaList from "@/features/media/hooks/useMediaList";

const MAX_TILES = 4;

function toTile(media) {
  return {
    image: media.image,
    alt: media.title,
    eyebrow: "Khoảnh khắc CLB",
    title: media.title,
  };
}

// Ô lớn: nhãn + tiêu đề lớn.
function LargeTile({ tile, className }) {
  return (
    <GalleryTile
      image={tile.image}
      alt={tile.alt}
      className={className}
      contentClassName="flex flex-col p-4 sm:p-6"
      overlayClassName="from-on-background/80"
    >
      <span className="text-label-sm font-semibold uppercase tracking-wider text-primary-fixed">
        {tile.eyebrow}
      </span>
      <h4 className="mt-1 line-clamp-2 text-headline-md font-bold">{tile.title}</h4>
    </GalleryTile>
  );
}

// Ô vừa.
function MediumTile({ tile, className }) {
  return (
    <GalleryTile
      image={tile.image}
      alt={tile.alt}
      className={className}
      contentClassName="p-4"
      overlayClassName="from-on-background/80"
    >
      <span className="text-label-sm font-semibold uppercase tracking-wider text-secondary-fixed">
        {tile.eyebrow}
      </span>
      <h5 className="line-clamp-2 text-title-md font-bold">{tile.title}</h5>
    </GalleryTile>
  );
}

// Ô nhỏ.
function SmallTile({ tile }) {
  return (
    <GalleryTile image={tile.image} alt={tile.alt}>
      <span className="block text-label-sm text-surface-variant">{tile.eyebrow}</span>
      <span className="line-clamp-1 text-body-md font-semibold">{tile.title}</span>
    </GalleryTile>
  );
}

// Bố cục theo số ảnh có sẵn: 1 ảnh, 2 ảnh, 3 ảnh hoặc 4 ảnh.
function renderTiles(tiles) {
  const [first, second, third, fourth] = tiles;

  if (tiles.length === 1) {
    return <LargeTile tile={first} className="min-h-85 md:min-h-110" />;
  }

  if (tiles.length === 2) {
    return (
      <div className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:gap-space-lg">
        <LargeTile tile={first} className="min-h-85 md:min-h-110" />
        <LargeTile tile={second} className="min-h-85 md:min-h-110" />
      </div>
    );
  }

  if (tiles.length === 3) {
    return (
      <div className="grid grid-cols-1 gap-space-md md:grid-cols-12 lg:gap-space-lg">
        <LargeTile tile={first} className="min-h-85 md:col-span-7 md:min-h-110" />

        <div className="grid min-h-110 grid-rows-2 gap-space-md md:col-span-5 lg:gap-space-lg">
          <MediumTile tile={second} className="min-h-50" />
          <MediumTile tile={third} className="min-h-50" />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-space-md md:grid-cols-12 lg:gap-space-lg">
      <LargeTile tile={first} className="min-h-85 md:col-span-7 md:min-h-110" />

      <div className="grid min-h-110 grid-rows-2 gap-space-md md:col-span-5 lg:gap-space-lg">
        <MediumTile tile={second} className="min-h-50" />

        <div className="grid grid-cols-2 gap-space-md lg:gap-space-lg">
          <SmallTile tile={third} />
          <SmallTile tile={fourth} />
        </div>
      </div>
    </div>
  );
}

export default function GallerySection() {
  const { items, isLoading } = useMediaList({ mediaType: "IMAGE", size: MAX_TILES });
  const tiles = items.slice(0, MAX_TILES).map(toTile);

  function renderContent() {
    if (isLoading) {
      return <div className="h-85 animate-pulse rounded-md bg-surface-container md:h-110" aria-busy="true" />;
    }

    if (tiles.length === 0) {
      return (
        <EmptyState
          icon={ImageOff}
          title="Chưa có hình ảnh nào"
          description="Những khoảnh khắc của CLB sẽ xuất hiện ở đây sau khi được đăng tải."
        />
      );
    }

    return renderTiles(tiles);
  }

  return (
    <section className="w-full bg-surface-container-low py-space-xl lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          badge="Khoảnh Khắc CLB"
          title="Nét Đẹp Trên Sân Cỏ & Băng Ghế Kỹ Thuật"
          description="Từng giọt mồ hôi, từng tiếng reo hò và những nụ cười sau giờ bóng lăn được lưu giữ trọn vẹn."
          action={{ label: "Xem toàn bộ thư viện", to: ROUTES.MEDIA, icon: "photo_library" }}
        />

        {renderContent()}
      </div>
    </section>
  );
}