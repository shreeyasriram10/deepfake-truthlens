import { motion } from 'framer-motion';
import { AudioLines, Mic, Music, Volume2 } from 'lucide-react';

function Waveform() {
  const bars = Array.from({ length: 48 }, (_, i) => 30 + Math.abs(Math.sin(i / 3)) * 60 + Math.random() * 20);
  return (
    <div className="flex h-24 items-center gap-0.5">
      {bars.map((h, i) => (
        <motion.div
          key={i}
          initial={{ height: 0 }}
          whileInView={{ height: `${h}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: i * 0.015 }}
          className={`flex-1 rounded-full ${i % 3 === 0 ? 'bg-cyan-neon' : 'bg-cyan-glow/60'}`}
        />
      ))}
    </div>
  );
}

const voiceMetrics = [
  { label: 'Synthetic Voice Score', value: 94.8, icon: Mic, color: 'text-red-400' },
  { label: 'Voice Clone Probability', value: 91.2, icon: AudioLines, color: 'text-amber-400' },
  { label: 'Pitch Consistency', value: 42, icon: Music, color: 'text-emerald-400' },
  { label: 'Background Noise', value: 67, icon: Volume2, color: 'text-cyan-glow' },
];

const emotions = [
  { label: 'Neutral', value: 72 },
  { label: 'Urgent', value: 58 },
  { label: 'Synthetic', value: 91 },
];

export function VoiceAnalysis() {
  return (
    <section className="relative py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Waveform + spectrogram */}
          <div className="overflow-hidden rounded-3xl glass p-6">
            <div className="flex items-center gap-2">
              <AudioLines className="h-4 w-4 text-cyan-glow" />
              <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Waveform</h3>
            </div>
            <div className="mt-4 rounded-2xl bg-ink-950 p-4">
              <Waveform />
            </div>

            <h3 className="mt-6 font-mono text-xs uppercase tracking-wider text-muted-foreground">Spectrogram</h3>
            <div className="mt-3 grid grid-cols-16 gap-px overflow-hidden rounded-2xl bg-ink-950 p-2" style={{ gridTemplateColumns: 'repeat(32, 1fr)' }}>
              {Array.from({ length: 32 * 6 }, (_, i) => {
                const intensity = Math.abs(Math.sin(i / 4) * Math.cos(i / 7)) + Math.random() * 0.5;
                return (
                  <div
                    key={i}
                    className="h-3 rounded-sm"
                    style={{ background: `rgba(0,229,255,${intensity * 0.7})` }}
                  />
                );
              })}
            </div>
          </div>

          {/* Voice metrics + emotion */}
          <div className="space-y-6">
            <div className="overflow-hidden rounded-3xl glass p-6">
              <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">Voice Metrics</h3>
              <div className="grid grid-cols-2 gap-4">
                {voiceMetrics.map((m, i) => (
                  <motion.div
                    key={m.label}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.08 }}
                    className="rounded-2xl border border-white/5 bg-white/[0.02] p-4"
                  >
                    <m.icon className={`h-5 w-5 ${m.color}`} />
                    <div className="mt-2 font-display text-2xl font-semibold">{m.value}%</div>
                    <div className="text-xs text-muted-foreground">{m.label}</div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl glass p-6">
              <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">Emotion Detection</h3>
              <div className="space-y-3">
                {emotions.map((e, i) => (
                  <div key={e.label}>
                    <div className="flex justify-between text-sm">
                      <span>{e.label}</span>
                      <span className="font-mono text-muted-foreground">{e.value}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/5">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${e.value}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1, delay: i * 0.1 }}
                        className="h-full rounded-full bg-gradient-to-r from-cyan-glow to-violet-glow"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
