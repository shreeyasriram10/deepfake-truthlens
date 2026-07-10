import { motion } from 'framer-motion';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Aurora } from '@/components/common/Aurora';
import { aiModels } from '@/lib/data';
import { NeuralBrain3D } from '@/components/three/NeuralBrain3D';

export function AboutPage() {
  return (
    <div className="relative overflow-hidden bg-ink-950 pt-28 noise">
      <Aurora variant="warm" />
      <div className="relative mx-auto max-w-7xl px-6 pb-20">
        <SectionHeading
          eyebrow="About the AI"
          title={<>The science behind <span className="text-gradient">TruthLens</span></>}
          description="Eight model architectures work in concert to detect manipulation across every modality."
        />

        {/* 3D brain hero */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="mx-auto mt-12 h-72 w-full max-w-md opacity-90"
        >
          <NeuralBrain3D />
        </motion.div>

        {/* Model cards with animated diagrams */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {aiModels.map((model, i) => (
            <motion.div
              key={model.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.5, delay: (i % 4) * 0.08 }}
              className="group relative overflow-hidden rounded-2xl glass p-6 transition-colors hover:bg-white/[0.06]"
            >
              {/* Animated diagram */}
              <div className="relative mb-4 h-20 overflow-hidden rounded-xl bg-ink-950">
                <div className="absolute inset-0 opacity-30 bg-[linear-gradient(rgba(56,189,248,0.3)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.3)_1px,transparent_1px)] bg-[size:20px_20px]" />
                {/* Animated nodes */}
                {[0, 1, 2].map((row) =>
                  [0, 1, 2, 3].map((col) => (
                    <motion.span
                      key={`${row}-${col}`}
                      className="absolute h-2 w-2 rounded-full bg-cyan-neon"
                      style={{ left: `${15 + col * 23}%`, top: `${20 + row * 28}%` }}
                      animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
                      transition={{ duration: 2, repeat: Infinity, delay: (row + col) * 0.2 }}
                    />
                  )),
                )}
                {/* Connection lines */}
                <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
                  {[0, 1].map((row) =>
                    [0, 1, 2].map((col) => (
                      <line
                        key={`${row}-${col}`}
                        x1={`${15 + col * 23}%`} y1={`${20 + row * 28}%`}
                        x2={`${15 + (col + 1) * 23}%`} y2={`${20 + (row + 1) * 28}%`}
                        stroke="rgba(56,189,248,0.3)" strokeWidth="1"
                      />
                    )),
                  )}
                </svg>
              </div>

              <div className="font-mono text-xs uppercase tracking-wider text-cyan-glow">{model.name}</div>
              <h3 className="mt-1 font-display text-base font-semibold">{model.fullName}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{model.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
