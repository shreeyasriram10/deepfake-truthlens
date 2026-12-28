import { useEffect, type ReactNode } from 'react';
import Lenis from 'lenis';

export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Elements that scroll on their own opt out with data-lenis-prevent.
    const lenis = new Lenis({ duration: 0.9, autoRaf: true });
    return () => lenis.destroy();
  }, []);
  return <>{children}</>;
}
