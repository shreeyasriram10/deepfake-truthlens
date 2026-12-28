import { CTASection } from '@/components/sections/CTASection';
import { Features } from '@/components/sections/Features';
import { Hero } from '@/components/sections/Hero';
import { ThreeDShowcase } from '@/components/sections/ThreeDShowcase';
import { TryIt } from '@/components/sections/TryIt';

export function LandingPage() {
  return (
    <>
      <Hero />
      <TryIt />
      <Features />
      <ThreeDShowcase />
      <CTASection />
    </>
  );
}
