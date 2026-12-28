import { motion } from 'framer-motion';
import { Github } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Scene } from '@/components/three/Scene';
import { GlowButton } from '@/components/common/GlowButton';
import { ScrollIndicator } from '@/components/common/ScrollIndicator';

export function Hero() {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background">
      {/* 3D globe background */}
      <div className="absolute inset-0 z-0 opacity-70">
        <Scene name="globe" />
      </div>

      {/* Lifts the text off the globe */}
      <div className="pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(ellipse_at_center,rgba(246,248,252,0.88)_20%,rgba(246,248,252,0.35)_60%,transparent)]" />

      {/* Content */}
      <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
        <motion.h1
          initial={{ y: 30 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.8, delay: 0 }}
          className="font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl"
        >
          Detect Deepfakes
          <br />
          <span className="text-brand">Before They Fool</span>
          <br />
          the World
        </motion.h1>

        <motion.p
          initial={{ y: 20 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.8, delay: 0.05 }}
          className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl"
        >
          Check images, video and voices with open-source AI detectors, forensic measurements
          and signed Content Credentials. Your files never leave your browser.
        </motion.p>

        <motion.div
          initial={{ y: 20 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <GlowButton size="lg" asChild>
            <Link to="/analyze">Analyze a file</Link>
          </GlowButton>
          <GlowButton size="lg" variant="outline" asChild>
            <Link to="/about">How it works</Link>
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
