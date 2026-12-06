import { motion } from 'framer-motion';
import { Counter } from '@/components/common/Counter';
import { stats } from '@/lib/data';
import { SectionDivider } from '@/components/common/SectionDivider';

export function Stats() {
  return (
    <section className="relative py-24">
      <SectionDivider />
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group relative overflow-hidden rounded-2xl glass p-6 text-center transition-all hover:border-cyan-glow/30"
            >
              <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100">
                <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-cyan-glow/10 to-violet-glow/10" />
              </div>
              <div className="relative">
                <div className="font-display text-4xl font-semibold tracking-tight text-gradient sm:text-5xl">
                  <Counter to={stat.value} decimals={stat.decimals} suffix={stat.suffix} />
                </div>
                <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">{stat.label}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-muted-foreground">
          TruthLens is a front-end prototype — analysis results shown in this demo are simulated, not produced by a trained model.
        </p>
      </div>
    </section>
  );
}
