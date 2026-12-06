import { motion } from 'framer-motion';
import { Play, Github, Sparkles, ScanEye } from 'lucide-react';
import { HeroGlobe } from '@/components/three/HeroGlobe';
import { GlowButton } from '@/components/common/GlowButton';
import { ScrollIndicator } from '@/components/common/ScrollIndicator';
import { Aurora } from '@/components/common/Aurora';

export function Hero() {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 noise">
      {/* 3D globe background */}
      <div className="absolute inset-0 z-0 opacity-70">
        <HeroGlobe />
      </div>

      {/* Aurora overlay */}
      <Aurora className="z-[1]" />

      {/* Scan line */}
      <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        <div className="absolute left-0 h-px w-full bg-gradient-to-r from-transparent via-cyan-neon/40 to-transparent animate-scan" />
      </div>

      {/* Vignette */}
      <div className="pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(5,8,22,0.7)_100%)]" />

      {/* Content */}
      <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-cyan-glow/30 bg-cyan-glow/5 px-4 py-1.5 backdrop-blur-sm"
        >
          <ScanEye className="h-3.5 w-3.5 text-cyan-neon" />
          <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-cyan-glow">Deepfake Intelligence Platform</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-glow to-violet-glow shadow-[0_0_40px_rgba(56,189,248,0.5)]"
        >
          <Sparkles className="h-8 w-8 text-white" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl"
        >
          Detect Deepfakes
          <br />
          <span className="text-gradient-warm">Before They Fool</span>
          <br />
          the World
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35 }}
          className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl"
        >
          Real-time AI powered multimedia authenticity platform capable of analyzing
          images, videos, voice, and documents.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <GlowButton size="lg" asChild>
            <a href="/#analyze">Start Analysis</a>
          </GlowButton>
          <GlowButton size="lg" variant="outline">
            <Play className="h-4 w-4" /> Watch Demo
          </GlowButton>
          <a
            href="https://github.com/shreeyasriram10/deepfake-truthlens"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Github className="h-4 w-4" /> GitHub
          </a>
        </motion.div>
      </div>

      <ScrollIndicator />
    </section>
  );
}
