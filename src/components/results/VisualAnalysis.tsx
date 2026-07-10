import { motion } from 'framer-motion';
import { Eye, Sun, Scan, Layers, FileJson, Waves } from 'lucide-react';

const visualChecks = [
  { label: 'Facial Landmark Detection', value: 92, icon: Eye, status: 'flagged' },
  { label: 'Eye Blink Detection', value: 88, icon: Eye, status: 'flagged' },
  { label: 'Lighting Inconsistency', value: 71, icon: Sun, status: 'flagged' },
  { label: 'Shadow Analysis', value: 65, icon: Sun, status: 'warning' },
  { label: 'Skin Texture', value: 42, icon: Scan, status: 'clean' },
  { label: 'Reflection Analysis', value: 38, icon: Layers, status: 'clean' },
  { label: 'Compression Artifacts', value: 76, icon: Layers, status: 'flagged' },
  { label: 'Noise Analysis', value: 81, icon: Waves, status: 'flagged' },
  { label: 'Metadata Viewer', value: 90, icon: FileJson, status: 'flagged' },
];

const statusColor: Record<string, string> = {
  flagged: 'from-red-500 to-rose-500',
  warning: 'from-amber-400 to-orange-500',
  clean: 'from-emerald-400 to-cyan-glow',
};

export function VisualAnalysis() {
  return (
    <section className="relative py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Heatmap overlay */}
          <div className="overflow-hidden rounded-3xl glass p-6">
            <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">Heatmap Overlay</h3>
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-ink-950">
              {/* Placeholder face */}
              <div className="absolute inset-0 bg-gradient-to-br from-slate-700/40 to-slate-900/60" />
              <div className="absolute left-1/2 top-1/2 h-40 w-32 -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-gradient-to-b from-slate-500/30 to-slate-700/30" />
              {/* Heatmap blobs */}
              <motion.div
                className="absolute left-1/2 top-[38%] h-24 w-32 -translate-x-1/2 rounded-full bg-red-500/50 blur-2xl"
                animate={{ opacity: [0.4, 0.7, 0.4], scale: [1, 1.1, 1] }}
                transition={{ duration: 3, repeat: Infinity }}
              />
              <motion.div
                className="absolute left-[42%] top-[45%] h-12 w-12 rounded-full bg-amber-400/50 blur-xl"
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
              />
              <motion.div
                className="absolute left-[58%] top-[45%] h-12 w-12 rounded-full bg-amber-400/50 blur-xl"
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 2.5, repeat: Infinity, delay: 0.8 }}
              />
              {/* Bounding boxes */}
              <div className="absolute left-[38%] top-[33%] h-16 w-24 rounded border-2 border-cyan-neon/70 shadow-[0_0_12px_rgba(0,229,255,0.4)]">
                <span className="absolute -top-5 left-0 rounded bg-cyan-neon px-1.5 py-0.5 font-mono text-[9px] text-black">face: 0.94</span>
              </div>
              <div className="absolute left-[44%] top-[42%] h-6 w-6 rounded border border-amber-400/70">
                <span className="absolute -top-4 left-0 font-mono text-[8px] text-amber-400">eye</span>
              </div>
              <div className="absolute left-[56%] top-[42%] h-6 w-6 rounded border border-amber-400/70">
                <span className="absolute -top-4 left-0 font-mono text-[8px] text-amber-400">eye</span>
              </div>
              {/* Scan line */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute left-0 h-px w-full bg-gradient-to-r from-transparent via-cyan-neon/60 to-transparent animate-scan" />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Attention heatmap highlights regions with highest manipulation probability.</p>
          </div>

          {/* Visual checks list */}
          <div className="overflow-hidden rounded-3xl glass p-6">
            <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">Visual Analysis Checks</h3>
            <div className="space-y-3">
              {visualChecks.map((check, i) => (
                <motion.div
                  key={check.label}
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  className="flex items-center gap-3"
                >
                  <check.icon className="h-4 w-4 shrink-0 text-cyan-glow" />
                  <span className="w-44 shrink-0 text-sm">{check.label}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                    <motion.div
                      className={`h-full rounded-full bg-gradient-to-r ${statusColor[check.status]}`}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${check.value}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: i * 0.06 + 0.2 }}
                    />
                  </div>
                  <span className="w-10 text-right font-mono text-xs text-muted-foreground">{check.value}%</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
