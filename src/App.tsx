import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { LandingPage } from '@/pages/LandingPage';

const ResultsPage = lazy(() => import('@/pages/ResultsPage').then((m) => ({ default: m.ResultsPage })));
const ApiPage = lazy(() => import('@/pages/ApiPage').then((m) => ({ default: m.ApiPage })));
const AboutPage = lazy(() => import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })));

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-glow/30 border-t-cyan-neon" />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/results" element={<Suspense fallback={<PageFallback />}><ResultsPage /></Suspense>} />
          <Route path="/api" element={<Suspense fallback={<PageFallback />}><ApiPage /></Suspense>} />
          <Route path="/about" element={<Suspense fallback={<PageFallback />}><AboutPage /></Suspense>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
