import { Hero } from '@/components/sections/Hero';
import { Stats } from '@/components/sections/Stats';
import { Features } from '@/components/sections/Features';
import { AnalysisDemo } from '@/components/sections/AnalysisDemo';
import { ThreeDShowcase } from '@/components/sections/ThreeDShowcase';
import { CyberSection } from '@/components/sections/CyberSection';
import { CaseStudies } from '@/components/sections/CaseStudies';
import { CTASection } from '@/components/sections/CTASection';

export function LandingPage() {
  return (
    <>
      <Hero />
      <Stats />
      <Features />
      <AnalysisDemo />
      <ThreeDShowcase />
      <CyberSection />
      <CaseStudies />
      <CTASection />
    </>
  );
}
