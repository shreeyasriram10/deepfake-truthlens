import { motion } from 'framer-motion';
import { ShieldAlert, ShieldCheck, ShieldQuestion, Download, Share2, FileText } from 'lucide-react';
import { GlowButton } from '@/components/common/GlowButton';
import { Counter } from '@/components/common/Counter';

type Verdict = 'authentic' | 'likely-fake' | 'highly-manipulated';

const verdictConfig: Record<Verdict, { label: string; color: string; icon: typeof ShieldCheck; desc: string }> = {
  authentic: { label: 'Authentic', color: 'from-emerald-400 to-cyan-glow', icon: ShieldCheck, desc: 'No significant manipulation detected.' },
  'likely-fake': { label: 'Likely Fake', color: 'from-amber-400 to-orange-500', icon: ShieldQuestion, desc: 'Suspicious inconsistencies detected around facial boundaries.' },
  'highly-manipulated': { label: 'Highly Manipulated', color: 'from-red-500 to-rose-500', icon: ShieldAlert, desc: 'Multiple high-confidence forgery indicators.' },
};

export function VerdictCard({ verdict = 'likely-fake', probability = 87.3, confidence = 94 }: { verdict?: Verdict; probability?: number; confidence?: number }) {
  const config = verdictConfig[verdict];
  const Icon = config.icon;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative overflow-hidden rounded-3xl glass-strong p-8 noise">
      <div className={`pointer-events-none absolute -top-20 left-1/2 h-60 w-60 -translate-x-1/2 rounded-full bg-gradient-to-br ${config.color} opacity-20 blur-[80px]`} />

      <div className="relative flex flex-col items-center gap-8 md:flex-row md:items-center md:gap-12">
        {/* Circular progress */}
        <div className="relative h-48 w-48 shrink-0">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
            <circle cx="80" cy="80" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
            <motion.circle
              cx="80" cy="80" r={radius} fill="none" stroke={`url(#verdictGrad)`} strokeWidth="10" strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              whileInView={{ strokeDashoffset: circumference * (1 - probability / 100) }}
              viewport={{ once: true }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
            />
            <defs>
              <linearGradient id="verdictGrad" x1="0" y1="0" x2="160" y2="160">
                <stop offset="0%" stopColor="#00E5FF" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-4xl font-semibold text-gradient">
              <Counter to={probability} decimals={1} suffix="%" />
            </span>
            <span className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">Deepfake Probability</span>
          </div>
        </div>

        {/* Verdict details */}
        <div className="flex-1 text-center md:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5">
            <Icon className="h-4 w-4 text-cyan-glow" />
            <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Overall Verdict</span>
          </div>
          <h1 className={`mt-4 font-display text-4xl font-semibold bg-gradient-to-r ${config.color} bg-clip-text text-transparent`}>
            {config.label}
          </h1>
          <p className="mt-3 max-w-md text-muted-foreground">{config.desc}</p>

          {/* Confidence + Risk meter */}
          <div className="mt-6 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Confidence</div>
              <div className="mt-1 font-display text-2xl font-semibold">
                <Counter to={confidence} decimals={0} suffix="%" />
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-glow to-violet-glow"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${confidence}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.2, delay: 0.3 }}
                />
              </div>
            </div>
            <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Threat Level</div>
              <div className="mt-1 font-display text-2xl font-semibold text-amber-400">High</div>
              <div className="mt-2 flex gap-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className={`h-1.5 flex-1 rounded-full ${i < 4 ? 'bg-amber-400' : 'bg-white/5'}`} />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <GlowButton size="sm"><Download className="h-3.5 w-3.5" /> Export PDF</GlowButton>
            <GlowButton size="sm" variant="outline"><Share2 className="h-3.5 w-3.5" /> Share Report</GlowButton>
            <GlowButton size="sm" variant="ghost"><FileText className="h-3.5 w-3.5" /> Blockchain Verify</GlowButton>
          </div>
        </div>
      </div>
    </div>
  );
}
