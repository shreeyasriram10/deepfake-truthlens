import { VerdictCard } from '@/components/results/VerdictCard';
import { ResultsCharts } from '@/components/results/ResultsCharts';
import { VisualAnalysis } from '@/components/results/VisualAnalysis';
import { TimelineAnalysis } from '@/components/results/TimelineAnalysis';
import { VoiceAnalysis } from '@/components/results/VoiceAnalysis';
import { AIInsights } from '@/components/results/AIInsights';
import { Aurora } from '@/components/common/Aurora';
import { motion } from 'framer-motion';
import { Camera, ScanFace } from 'lucide-react';

export function ResultsPage() {
  return (
    <div className="relative overflow-hidden bg-ink-950 pt-28 noise">
      <Aurora />
      <div className="relative mx-auto max-w-7xl px-6 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8 text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-glow/30 bg-cyan-glow/5 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.25em] text-cyan-glow">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-neon" /> Analysis Report
          </span>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Deepfake <span className="text-gradient">Detection Report</span>
          </h1>
        </motion.div>

        <VerdictCard />

        {/* Real-time camera mode banner */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl glass p-6"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-glow to-violet-glow">
              <Camera className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold">Real-time Camera Mode</h3>
              <p className="text-sm text-muted-foreground">Live deepfake detection with face tracking, blink & gaze analysis, and head pose estimation.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-emerald-400/10 px-4 py-2 text-sm text-emerald-400">
            <ScanFace className="h-4 w-4" /> Live confidence: 94.2%
          </div>
        </motion.div>

        <div className="mt-6">
          <ResultsCharts />
        </div>
        <div className="mt-6">
          <VisualAnalysis />
        </div>
        <div className="mt-6">
          <TimelineAnalysis />
        </div>
        <div className="mt-6">
          <VoiceAnalysis />
        </div>
        <div className="mt-6">
          <AIInsights />
        </div>
      </div>
    </div>
  );
}
