import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';

const scenes = {
  globe: lazy(() => import('./HeroGlobe').then((m) => ({ default: m.HeroGlobe }))),
  brain: lazy(() => import('./NeuralBrain3D').then((m) => ({ default: m.NeuralBrain3D }))),
  face: lazy(() => import('./HoloFace3D').then((m) => ({ default: m.HoloFace3D }))),
  particles: lazy(() => import('./ParticleField3D').then((m) => ({ default: m.ParticleField3D }))),
};

let supported: boolean | null = null;
function canRender3D() {
  if (supported === null) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      supported = !!gl;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const Still = () => (
  <div aria-hidden className="flex h-full w-full items-center justify-center">
    <div className="aspect-square h-3/5 max-h-96 rounded-full border border-cyan-glow/20 bg-[radial-gradient(circle_at_35%_30%,rgba(56,189,248,0.25),rgba(139,92,246,0.12)_45%,transparent_70%)]" />
  </div>
);

/** A decorative 3D scene that mounts only while on screen, and never breaks the page without WebGL. */
export function Scene({ name }: { name: keyof typeof scenes }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!canRender3D()) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '100px' });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  const Inner = scenes[name];
  return (
    <div ref={ref} className="h-full w-full">
      {visible ? (
        <ErrorBoundary fallback={<Still />}>
          <Suspense fallback={<Still />}>
            <Inner />
          </Suspense>
        </ErrorBoundary>
      ) : (
        <Still />
      )}
    </div>
  );
}
