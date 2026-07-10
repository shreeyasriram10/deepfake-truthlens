import { SectionHeading } from '@/components/common/SectionHeading';
import { NeuralBrain3D } from '@/components/three/NeuralBrain3D';
import { HoloFace3D } from '@/components/three/HoloFace3D';
import { ParticleField3D } from '@/components/three/ParticleField3D';
import { motion } from 'framer-motion';
import { Brain, ScanFace, Network } from 'lucide-react';

const panels = [
  { title: 'Neural Network', description: 'A living web of neurons firing in real time, modeling how TruthLens reasons across modalities.', component: NeuralBrain3D, icon: Brain, accent: 'from-violet-400 to-fuchsia-500' },
  { title: 'Holographic Face', description: 'Wireframe skull and facial mesh with live scan ring — the geometry behind liveness detection.', component: HoloFace3D, icon: ScanFace, accent: 'from-cyan-400 to-blue-500' },
  { title: 'Digital Particles', description: 'A field of 2,000 particles drifting in 3D space — the raw data substrate our models traverse.', component: ParticleField3D, icon: Network, accent: 'from-emerald-400 to-cyan-500' },
];

export function ThreeDShowcase() {
  return (
    <section className="relative overflow-hidden py-28">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="3D Visualization"
          title={<>See the AI <span className="text-gradient">think in 3D</span></>}
          description="Interactive WebGL scenes rendered with React Three Fiber. Drag to orbit each model."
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
                  <panel.component className="h-full w-full" />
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
