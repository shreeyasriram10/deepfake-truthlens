import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { MotionConfig } from 'framer-motion';
import { CustomCursor } from '@/components/common/CustomCursor';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { GlowButton } from '@/components/common/GlowButton';
import { ScrollProgress } from '@/components/common/ScrollProgress';
import { store, useLive } from '@/lib/store';
import { CommandPalette } from './CommandPalette';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { SmoothScroll } from './SmoothScroll';

const TITLES: Record<string, string> = { analyze: 'Analyze', results: 'Results', investigations: 'Investigations', compare: 'Compare', dashboard: 'Dashboard', intel: 'News and research', learn: 'Learn', api: 'API', about: 'How it works', provenance: 'Content Credentials', verify: 'Verify a report', lab: 'Model lab', account: 'Account', copilot: 'Ask about a result', status: 'Service status', privacy: 'Privacy', terms: 'Terms' };

const Crash = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
    <h1 className="font-display text-3xl font-semibold">This page stopped working</h1>
    <p className="max-w-md text-muted-foreground">Your saved analyses are safe on this device. Reload to try again.</p>
    <GlowButton onClick={() => location.reload()}>Reload</GlowButton>
  </div>
);

const Loading = () => (
  <div role="status" className="flex min-h-screen items-center justify-center bg-ink-950">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-glow/30 border-t-cyan-neon" />
    <span className="sr-only">Loading</span>
  </div>
);

export function Layout() {
  const { pathname, hash } = useLocation();
  const { data: settings } = useLive(() => store.settings());

  useEffect(() => {
    const page = TITLES[pathname.split('/')[1]];
    document.title = page ? `${page} | TruthLens AI` : 'TruthLens AI: check images, video and audio for manipulation';
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else scrollTo(0, 0);
  }, [pathname, hash]);

  useEffect(() => {
    store.applyRetention().catch(() => undefined);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('contrast', !!settings?.highContrast);
  }, [settings?.highContrast]);

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll>
        <a href="#main" className="sr-only z-[200] rounded-lg bg-cyan-neon px-4 py-2 font-medium text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          Skip to content
        </a>
        <ScrollProgress />
        <CustomCursor />
        <Navbar />
        <main id="main" tabIndex={-1} className="outline-none">
          <ErrorBoundary key={pathname} fallback={<Crash />}>
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
        <Footer />
        <CommandPalette />
        <Toaster theme="dark" position="bottom-right" toastOptions={{ className: 'glass-strong' }} />
      </SmoothScroll>
    </MotionConfig>
  );
}
