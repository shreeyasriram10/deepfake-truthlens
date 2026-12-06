import { motion } from 'framer-motion';
import { TiltCard } from '@/components/common/TiltCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { caseStudies } from '@/lib/data';
import { ArrowUpRight } from 'lucide-react';

export function CaseStudies() {
  return (
    <section id="case-studies" className="relative overflow-hidden py-28">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Example scenarios"
          title={<>The threats <span className="text-gradient">TruthLens is designed for</span></>}
          description="Illustrative scenarios with sample figures — not real detections by this prototype."
        />

        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {caseStudies.map((cs, i) => (
            <motion.div
              key={cs.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
            >
              <TiltCard intensity={8} className="group h-full overflow-hidden rounded-2xl glass p-6">
                <div style={{ transform: 'translateZ(30px)' }}>
                  <span className="inline-flex rounded-full border border-cyan-glow/20 bg-cyan-glow/5 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-cyan-glow">
                    {cs.category}
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold leading-snug">{cs.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{cs.description}</p>
                  <div className={`mt-5 rounded-xl bg-gradient-to-br ${cs.accent} p-4`}>
                    <div className="font-display text-2xl font-semibold text-white">{cs.metric}</div>
                    <div className="mt-0.5 text-xs uppercase tracking-wider text-white/70">{cs.metricLabel}</div>
                  </div>
                  <div className="mt-4 flex items-center gap-1 text-sm text-cyan-glow opacity-0 transition-opacity group-hover:opacity-100">
                    Read full case <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
