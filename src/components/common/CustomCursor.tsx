import { useEffect, useState } from 'react';

export function CustomCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [hovering, setHovering] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    // Disable on touch devices
    if (window.matchMedia('(pointer: coarse)').matches) {
      setEnabled(false);
      return;
    }
    function move(e: MouseEvent) {
      setPos({ x: e.clientX, y: e.clientY });
      const target = e.target as HTMLElement;
      setHovering(!!target.closest('a, button, [data-cursor="hover"]'));
    }
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);

  if (!enabled) return null;

  return (
    <>
      <div
        className="pointer-events-none fixed z-[9999] h-2 w-2 rounded-full bg-cyan-neon mix-blend-screen transition-transform duration-100"
        style={{ transform: `translate(${pos.x - 4}px, ${pos.y - 4}px)` }}
      />
      <div
        className="pointer-events-none fixed z-[9998] rounded-full border border-cyan-glow/50 mix-blend-screen transition-all duration-200 ease-out"
        style={{
          transform: `translate(${pos.x - (hovering ? 20 : 12)}px, ${pos.y - (hovering ? 20 : 12)}px)`,
          width: hovering ? 40 : 24,
          height: hovering ? 40 : 24,
          opacity: hovering ? 0.9 : 0.5,
        }}
      />
    </>
  );
}
