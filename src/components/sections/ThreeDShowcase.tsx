import { Scene } from '@/components/three/Scene';
import { SectionHeading } from '@/components/common/SectionHeading';
import { motion } from 'framer-motion';
import { Brain, ScanFace, Network } from 'lucide-react';

const panels = [
  { title: 'Neural Network', description: 'Detectors are layers of simple units. Training adjusts their connections until real and generated media separate.', scene: 'brain' as const, icon: Brain, accent: 'from-violet-400 to-fuchsia-500' },
  { title: 'Face Landmarks', description: 'Finding a face means placing 478 landmarks on it, which shows where blending and lighting deserve a closer look.', scene: 'face' as const, icon: ScanFace, accent: 'from-cyan-400 to-blue-500' },
  { title: 'Pixel Noise', description: 'Every camera leaves faint random noise. Pasted or generated areas often do not match it.', scene: 'particles' as const, icon: Network, accent: 'from-emerald-400 to-cyan-500' },
];

export function ThreeDShowcase() {
  return (
    <section className="relative overflow-hidden py-28">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          title={<>The ideas <span className="text-gradient">behind the checks</span></>}
          description="These 3D scenes are illustrations, not analysis output. Drag to turn them."
        />

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {panels.map((panel, i) => (
            <motion.div
              key={panel.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group relative overflow-hidden rounded-3xl glass"
            >
              <div className="relative h-72 w-full">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-ink-950/80" />
                <div className="h-full w-full opacity-90 transition-opacity group-hover:opacity-100">
                  <Scene name={panel.scene} />
                </div>
                {/* Hover hint */}
                <div className="pointer-events-none absolute bottom-4 right-4 rounded-full bg-black/40 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-cyan-glow backdrop-blur-sm">
                  Drag to orbit
                </div>
              </div>
              <div className="p-6">
                <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${panel.accent}`}>
                  <panel.icon className="h-5 w-5 text-white" />
                </div>
                <h3 className="font-display text-lg font-semibold">{panel.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{panel.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
