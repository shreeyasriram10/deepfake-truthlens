import { motion } from 'framer-motion';

export function SectionDivider() {
  return (
    <div className="relative mx-auto my-2 h-px w-full max-w-6xl">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-glow/30 to-transparent" />
      <motion.div
        className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-neon"
        animate={{ scale: [1, 2.5, 1], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
    </div>
  );
}
