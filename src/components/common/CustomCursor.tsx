import { useEffect, useRef } from 'react';

/** A soft ring that trails the pointer. It writes to the DOM directly, so moving the mouse never re-renders React. */
export function CustomCursor() {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = ring.current;
        if (!el) return;
        const over = !!(e.target as Element | null)?.closest?.('a, button, label, input, select, textarea, summary');
        el.style.opacity = over ? '0.9' : '0.4';
        el.style.transform = `translate(${e.clientX - 14}px, ${e.clientY - 14}px) scale(${over ? 1.4 : 1})`;
      });
    };
    addEventListener('pointermove', move, { passive: true });
    return () => {
      removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <div ref={ring} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[90] h-7 w-7 rounded-full border border-cyan-glow/60 opacity-0 transition-[transform,opacity] duration-150 ease-out" />;
}
