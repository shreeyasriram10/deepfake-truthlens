import { motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { aiInsights } from '@/lib/data';
import { SectionHeading } from '@/components/common/SectionHeading';

const severityConfig = {
  high: { icon: AlertCircle, color: 'text-red-400', border: 'border-red-500/30', bg: 'bg-red-500/5' },
  medium: { icon: AlertTriangle, color: 'text-amber-400', border: 'border-amber-400/30', bg: 'bg-amber-400/5' },
  low: { icon: Info, color: 'text-cyan-glow', border: 'border-cyan-glow/30', bg: 'bg-cyan-glow/5' },
};

export function AIInsights() {
  return (
    <section className="relative py-16">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Explainable AI"
          title={<>Why this content is <span className="text-gradient">fake</span></>}
          description="Instead of only saying 'this is fake,' TruthLens shows exactly which signals triggered the verdict."
        />

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {aiInsights.map((insight, i) => {
            const cfg = severityConfig[insight.severity];
            const Icon = cfg.icon;
            return (
              <motion.div
                key={insight.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.4, delay: (i % 2) * 0.1 }}
                className={`flex gap-4 rounded-2xl border ${cfg.border} ${cfg.bg} p-5 transition-transform hover:scale-[1.02]`}
              >
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.color}`} />
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-display text-base font-semibold">{insight.title}</h4>
                    <span className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider ${cfg.color} ${cfg.bg} border ${cfg.border}`}>
                      {insight.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{insight.description}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
