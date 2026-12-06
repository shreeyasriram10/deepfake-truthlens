import { motion } from 'framer-motion';
import { Globe, AlertTriangle, TrendingUp, Activity } from 'lucide-react';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Counter } from '@/components/common/Counter';

const incidents = [
  { region: 'North America', type: 'Political deepfake', time: '2m ago', severity: 'high' },
  { region: 'Europe', type: 'Financial voice scam', time: '8m ago', severity: 'high' },
  { region: 'Asia Pacific', type: 'Identity theft', time: '15m ago', severity: 'medium' },
  { region: 'South America', type: 'Media manipulation', time: '23m ago', severity: 'medium' },
  { region: 'Middle East', type: 'Synthetic broadcast', time: '41m ago', severity: 'high' },
  { region: 'Africa', type: 'Fake interview', time: '1h ago', severity: 'low' },
];

const threatStats = [
  { icon: TrendingUp, label: 'Sample incidents', value: 184, suffix: 'K', decimals: 0 },
  { icon: AlertTriangle, label: 'Sample growth rate', value: 340, suffix: '%', decimals: 0 },
  { icon: Activity, label: 'Sample detections / min', value: 12, suffix: 'K', decimals: 0 },
];

export function CyberSection() {
  return (
    <section id="cyber" className="relative overflow-hidden py-28">
      {/* Threat map backdrop */}
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute left-1/2 top-1/2 h-[60vh] w-[60vh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-glow/10 blur-[120px]" />
        <div className="absolute left-1/4 top-1/3 h-40 w-40 rounded-full bg-red-500/15 blur-[80px] animate-blob" />
        <div className="absolute right-1/4 bottom-1/3 h-40 w-40 rounded-full bg-violet-glow/15 blur-[80px] animate-blob [animation-delay:4s]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Threat Intelligence"
          title={<>The global <span className="text-gradient">deepfake threat map</span></>}
          description="An illustrative threat map built on sample data — a concept for how live monitoring could look."
        />

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {/* Threat map */}
          <div className="lg:col-span-2">
            <div className="relative overflow-hidden rounded-3xl glass p-8">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Globe className="h-4 w-4 text-cyan-glow" />
                <span className="font-mono uppercase tracking-wider">Sample Threat Map</span>
                <span className="ml-auto flex items-center gap-1.5 text-xs">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> Streaming
                </span>
              </div>

              {/* Simplified animated globe grid */}
              <div className="relative mt-6 h-80 overflow-hidden rounded-2xl bg-ink-950/60">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(56,189,248,0.15),transparent_40%),radial-gradient(circle_at_70%_60%,rgba(139,92,246,0.15),transparent_40%)]" />
                {/* Grid lines */}
                <div className="absolute inset-0 opacity-20 bg-[linear-gradient(rgba(56,189,248,0.3)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.3)_1px,transparent_1px)] bg-[size:40px_40px]" />
                {/* Animated threat dots */}
                {[
                  { x: '20%', y: '35%', delay: 0 },
                  { x: '55%', y: '45%', delay: 0.5 },
                  { x: '75%', y: '30%', delay: 1 },
                  { x: '35%', y: '65%', delay: 1.5 },
                  { x: '65%', y: '70%', delay: 2 },
                  { x: '45%', y: '25%', delay: 2.5 },
                ].map((dot, i) => (
                  <motion.div
                    key={i}
                    className="absolute"
                    style={{ left: dot.x, top: dot.y }}
                    animate={{ scale: [1, 1.8, 1], opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 2, repeat: Infinity, delay: dot.delay }}
                  >
                    <span className="block h-3 w-3 rounded-full bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.8)]" />
                    <span className="absolute inset-0 rounded-full border border-red-500/50" style={{ animation: 'ping 2s cubic-bezier(0,0,0.2,1) infinite' }} />
                  </motion.div>
                ))}
                {/* Connection arcs */}
                <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
                  <motion.path
                    d="M 20% 35% Q 40% 10% 55% 45%"
                    stroke="rgba(56,189,248,0.4)" strokeWidth="1" fill="none"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
                  />
                  <motion.path
                    d="M 55% 45% Q 70% 20% 75% 30%"
                    stroke="rgba(139,92,246,0.4)" strokeWidth="1" fill="none"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.5, repeat: Infinity, repeatType: 'reverse', delay: 0.5 }}
                  />
                </svg>
              </div>

              {/* Recent incidents feed */}
              <div className="mt-6 space-y-2">
                <h4 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Recent AI Attacks</h4>
                {incidents.map((inc, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.08 }}
                    className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-2.5"
                  >
                    <span className={`h-2 w-2 rounded-full ${inc.severity === 'high' ? 'bg-red-500' : inc.severity === 'medium' ? 'bg-amber-400' : 'bg-cyan-glow'}`} />
                    <span className="text-sm font-medium">{inc.type}</span>
                    <span className="text-xs text-muted-foreground">{inc.region}</span>
                    <span className="ml-auto font-mono text-xs text-muted-foreground">{inc.time}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* Threat stats column */}
          <div className="space-y-6">
            {threatStats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="rounded-3xl glass p-6"
              >
                <stat.icon className="h-6 w-6 text-cyan-glow" />
                <div className="mt-4 font-display text-3xl font-semibold text-gradient">
                  <Counter to={stat.value} suffix={stat.suffix} decimals={stat.decimals} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
