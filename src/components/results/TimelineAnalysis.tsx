import { motion } from 'framer-motion';
import { useState } from 'react';
import { Film, AlertCircle } from 'lucide-react';

const frames = Array.from({ length: 8 }, (_, i) => ({
  time: `${i * 4}s`,
  probability: 60 + Math.sin(i / 2) * 20 + (i > 3 ? 15 : 0),
  flagged: i === 4 || i === 5,
}));

export function TimelineAnalysis() {
  const [selected, setSelected] = useState(4);

  return (
    <section className="relative py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="overflow-hidden rounded-3xl glass p-6">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-cyan-glow" />
            <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Timeline Analysis</h3>
          </div>

          {/* Probability graph */}
          <div className="mt-6 flex h-24 items-end gap-1">
            {frames.map((f, i) => (
              <motion.div
                key={i}
                initial={{ height: 0 }}
                whileInView={{ height: `${f.probability}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.08 }}
                className={`flex-1 rounded-t ${f.flagged ? 'bg-gradient-to-t from-red-500 to-rose-400' : 'bg-gradient-to-t from-cyan-glow/40 to-cyan-neon/60'}`}
              />
            ))}
          </div>

          {/* Seek bar / thumbnails */}
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
            {frames.map((f, i) => (
              <button
                key={i}
                onClick={() => setSelected(i)}
                className={`relative h-20 w-32 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                  selected === i ? 'border-cyan-neon shadow-[0_0_16px_rgba(0,229,255,0.4)]' : 'border-white/10'
                }`}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-slate-700/40 to-slate-900/60" />
                <div className="absolute left-1/2 top-1/2 h-10 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-500/30" />
                {f.flagged && (
                  <div className="absolute right-1 top-1 flex items-center gap-0.5 rounded bg-red-500/80 px-1">
                    <AlertCircle className="h-2.5 w-2.5 text-white" />
                  </div>
                )}
                <span className="absolute bottom-1 left-1 font-mono text-[9px] text-white/70">{f.time}</span>
                <span className="absolute bottom-1 right-1 font-mono text-[9px] text-white/70">{Math.round(f.probability)}%</span>
              </button>
            ))}
          </div>

          {/* Frame comparison */}
          <div className="mt-6 grid grid-cols-2 gap-4">
            <div className="overflow-hidden rounded-2xl border border-white/5 bg-ink-950 p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Original Frame</div>
              <div className="mt-2 aspect-video rounded-lg bg-gradient-to-br from-slate-700/40 to-slate-900/60">
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">Frame {selected}</div>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-red-500/20 bg-ink-950 p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-red-400">Analyzed Frame</div>
              <div className="mt-2 aspect-video rounded-lg bg-gradient-to-br from-slate-700/40 to-slate-900/60">
                <div className="relative h-full">
                  <div className="absolute left-1/2 top-1/2 h-16 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-500/30" />
                  <div className="absolute left-1/2 top-[38%] h-12 w-16 -translate-x-1/2 rounded-full bg-red-500/40 blur-lg" />
                  <span className="absolute bottom-2 right-2 font-mono text-[9px] text-red-400">{Math.round(frames[selected].probability)}% fake</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
