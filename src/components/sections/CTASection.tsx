import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GlowButton } from '@/components/common/GlowButton';

export function CTASection() {
  return (
    <section className="px-4 py-24 sm:px-6">
      <div className="mx-auto max-w-6xl rounded-3xl bg-brand px-6 py-20 text-center text-white">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-3xl bg-white/15"
        >
          <ShieldCheck className="h-10 w-10 text-white" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="text-balance font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl"
        >
          Protect Truth
          <br />
          in the AI Era
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="mx-auto mt-6 max-w-xl text-lg text-brand-soft"
        >
          No detector is right every time. TruthLens shows its evidence and its limits, so you can judge for yourself.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <GlowButton size="lg" variant="inverse" asChild>
            <Link to="/analyze">Analyze a file</Link>
          </GlowButton>
          <GlowButton size="lg" className="border border-white/60 bg-transparent shadow-none" asChild>
            <Link to="/learn">Learn to spot fakes</Link>
          </GlowButton>
        </motion.div>
      </div>
    </section>
  );
}
