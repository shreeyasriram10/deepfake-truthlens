import { motion } from 'framer-motion';
import { TiltCard } from '@/components/common/TiltCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Link } from 'react-router-dom';
import { features } from '@/lib/data';
import { Aurora } from '@/components/common/Aurora';

export function Features() {
  return (
    <section id="features" className="relative overflow-hidden py-28">
      <Aurora variant="warm" />
      <div className="relative mx-auto max-w-7xl px-6">
        <SectionHeading
          title={<>Everything you need to <span className="text-gradient">verify the truth</span></>}
          description="Every tool below runs on the file you give it. Nothing on the results page is sample data."
        />

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
            >
              <TiltCard className="h-full rounded-2xl glass p-6 transition-colors hover:bg-white/[0.06]">
                <div style={{ transform: 'translateZ(40px)' }}>
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${feature.accent} shadow-lg`}>
                    <feature.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="font-display text-lg font-semibold">
                    <Link to={feature.to} className="after:absolute after:inset-0">{feature.title}</Link>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
                </div>
                {/* Hover glow */}
                <div className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-cyan-glow/5 to-violet-glow/5" />
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
