import { motion, useScroll, useTransform } from 'framer-motion';

export function ScrollIndicator() {
  const { scrollYProgress } = useScroll();
  const opacity = useTransform(scrollYProgress, [0, 0.05], [1, 0]);

  return (
    <motion.div
      style={{ opacity }}
      className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2 hidden [@media(min-width:768px)_and_(min-height:760px)]:flex flex-col items-center gap-2"
    >
      <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Scroll</span>
      <div className="relative h-10 w-6 rounded-full border border-cyan-glow/30">
        <motion.span
          className="absolute left-1/2 top-1.5 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-cyan-neon"
          animate={{ y: [0, 18, 0], opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    </motion.div>
  );
}
