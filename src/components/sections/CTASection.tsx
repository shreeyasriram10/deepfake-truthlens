import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GlowButton } from '@/components/common/GlowButton';
import { Aurora } from '@/components/common/Aurora';

export function CTASection() {
  return (
    <section className="relative overflow-hidden py-32">
      <Aurora variant="warm" />
      <div className="relative mx-auto max-w-4xl px-6 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-cyan-glow to-violet-glow shadow-[0_0_50px_rgba(56,189,248,0.5)]"
        >
          <ShieldCheck className="h-10 w-10 text-white" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl"
        >
          Protect Truth
          <br />
          <span className="text-gradient-warm">in the AI Era</span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground"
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
          <GlowButton size="lg" asChild>
            <Link to="/analyze">Analyze a file</Link>
          </GlowButton>
          <GlowButton size="lg" variant="outline" asChild>
            <Link to="/learn">Learn to spot fakes</Link>
          </GlowButton>
        </motion.div>
      </div>
    </section>
  );
}
