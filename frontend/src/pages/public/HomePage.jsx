import HeroSection from "@/components/home/HeroSection";
import AboutSection from "@/components/home/AboutSection";
import UpcomingEventsSection from "@/components/home/UpcomingEventsSection";
import GallerySection from "@/components/home/GallerySection";
import VenueStrip from "@/components/home/VenueStrip";
import JoinCtaSection from "@/components/home/JoinCtaSection";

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
