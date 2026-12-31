import type { Metadata } from "next";
import HeroSlider from "./components/HeroSlider";
import HowItWorks from "./components/HowItWorks";
import AssetsPreview from "./components/AssetPreview";
import ShariahSection from "./components/ShariahSection";
import About from "./components/About";

export const metadata: Metadata = {
  title: {
    absolute: "Remzic | Real-World Asset Investment & Tokenization",
  },
  description:
    "Remzic is a global real-world asset investment and tokenization platform connecting assets, financial institutions, and investors through technology built around Islamic finance principles.",
  alternates: {
    canonical: "/",
  },
};

export default function Home() {
  return (
    <div className="flex flex-col">
      <HeroSlider />
      <HowItWorks />
      <AssetsPreview />
      <ShariahSection />
      <About />
    </div>
  );
}
