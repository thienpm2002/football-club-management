import HeroSection from "@/features/home/components/HeroSection";
import AboutSection from "@/features/home/components/AboutSection";
import UpcomingEventsSection from "@/features/home/components/UpcomingEventsSection";
import GallerySection from "@/features/home/components/GallerySection";
import VenueStrip from "@/features/home/components/VenueStrip";
import JoinCtaSection from "@/features/home/components/JoinCtaSection";

function HomePage() {
  return (
    <>
      <HeroSection />
      <AboutSection />
      <UpcomingEventsSection />
      <GallerySection />
      <VenueStrip />
      <JoinCtaSection />
    </>
  );
}

export default HomePage
