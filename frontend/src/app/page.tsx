import {
  type CollectionItem,
  CollectionsSection,
} from "@/src/components/sections/home/CollectionsSection";
import { HeroSection } from "@/src/components/sections/home/HeroSection";
import { AtelierIntroductionSection } from "@/src/components/sections/home/AtelierIntroductionSection";
import {
  AtelierPhilosophySection,
  FinalCtaSection,
  GiftGuideSection,
  GiftMomentsSection,
  TokyoBoutiqueStorySection,
  VisualGallerySection,
  WhyShopSection,
} from "@/src/components/sections/home/EditorialHomepageSections";
import {
  KomorebiEditSection,
  NewArrivalsSection,
} from "@/src/components/sections/home/ProductDiscoverySections";

const collections: CollectionItem[] = [
  {
    id: "1",
    title: "Luxury Plush",
    subtitle: "Soft companions with artisan details and velvety finishes.",
    image: "/homepage/plush-toys-on-wooden-shelf.png",
  },
  {
    id: "2",
    title: "Stationery Stories",
    subtitle: "Illustrated notebooks, inks, and thoughtful letter sets.",
    image: "/homepage/komorebi-stationery-fountain-pen.png",
  },
  {
    id: "3",
    title: "Designer Trinkets",
    subtitle: "Pocket charms and shelf accents for your little sanctuary.",
    image: "/homepage/blue-maneki-neko-figurine-display-case.png",
  },
  {
    id: "4",
    title: "Atelier Gift Sets",
    subtitle: "Curated bundles wrapped for meaningful celebrations.",
    image: "/homepage/komorebi-gift-atelier-wrapped-boxes.png",
  },
];

export default function Home() {
  return (
    <main>
      <HeroSection />
      <CollectionsSection items={collections} />
      <AtelierIntroductionSection />
      <GiftMomentsSection />
      <KomorebiEditSection />
      <AtelierPhilosophySection />
      <NewArrivalsSection />
      <TokyoBoutiqueStorySection />
      <WhyShopSection />
      <GiftGuideSection />
      <VisualGallerySection />
      <FinalCtaSection />
    </main>
  );
}
