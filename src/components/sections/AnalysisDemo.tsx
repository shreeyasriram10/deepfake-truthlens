import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Image as ImageIcon, Video, AudioLines, FileText, Check, Loader2, Zap } from 'lucide-react';
import { SectionHeading } from '@/components/common/SectionHeading';
import { GlowButton } from '@/components/common/GlowButton';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

type MediaKind = 'image' | 'video' | 'audio' | 'document';
type Phase = 'idle' | 'uploading' | 'processing' | 'done';

const kinds: { id: MediaKind; label: string; icon: typeof ImageIcon; accept: string }[] = [
  { id: 'image', label: 'Image', icon: ImageIcon, accept: 'image/*' },
  { id: 'video', label: 'Video', icon: Video, accept: 'video/*' },
  { id: 'audio', label: 'Audio', icon: AudioLines, accept: 'audio/*' },
  { id: 'document', label: 'Document', icon: FileText, accept: '.pdf,.doc,.txt' },
];

export function AnalysisDemo() {
  const [kind, setKind] = useState<MediaKind>('image');
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const startAnalysis = useCallback(() => {
    clearTimers();
    setPhase('uploading');
    setProgress(0);
    setFileName('sample-upload.' + (kind === 'document' ? 'pdf' : kind === 'image' ? 'jpg' : kind === 'video' ? 'mp4' : 'wav'));

    // Simulate upload progress
    let p = 0;
    const uploadInterval = window.setInterval(() => {
      p += Math.random() * 18 + 8;
      if (p >= 100) {
        p = 100;
        clearInterval(uploadInterval);
        setPhase('processing');
        // Simulate processing
        let pp = 0;
        const procInterval = window.setInterval(() => {
          pp += Math.random() * 12 + 5;
          setProgress(Math.min(pp, 100));
          if (pp >= 100) {
            clearInterval(procInterval);
            setPhase('done');
          }
        }, 180);
        timers.current.push(procInterval as unknown as number);
      }
      setProgress(Math.min(p, 100));
    }, 150);
    timers.current.push(uploadInterval as unknown as number);
  }, [kind]);

  const reset = () => {
    clearTimers();
    setPhase('idle');
    setProgress(0);
    setFileName(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      setFileName(e.dataTransfer.files[0].name);
    }
    startAnalysis();
  };

  return (
    <section id="analyze" className="relative overflow-hidden py-28">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/4 top-1/4 h-72 w-72 rounded-full bg-cyan-glow/10 blur-[100px]" />
        <div className="absolute right-1/4 bottom-1/4 h-72 w-72 rounded-full bg-violet-glow/10 blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-5xl px-6">
        <SectionHeading
          eyebrow="Live Demo"
          title={<>Drop a file. <span className="text-gradient">See the truth.</span></>}
          description="Upload an image, video, audio clip, or document. Watch the neural network analyze it in real time."
        />

        {/* Kind selector */}
        <div className="mt-12 flex flex-wrap justify-center gap-2">
          {kinds.map((k) => (
            <button
              key={k.id}
              onClick={() => { setKind(k.id); reset(); }}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-all',
                kind === k.id
                  ? 'bg-gradient-to-r from-cyan-glow to-violet-glow text-white shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                  : 'glass text-muted-foreground hover:text-foreground',
              )}
            >
              <k.icon className="h-4 w-4" /> {k.label}
            </button>
          ))}
        </div>

        {/* Drop zone / progress / result */}
        <div className="mt-8">
          <input
            ref={inputRef}
            type="file"
            accept={kinds.find((k) => k.id === kind)?.accept}
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) setFileName(e.target.files[0].name);
              startAnalysis();
            }}
          />

          <AnimatePresence mode="wait">
            {phase === 'idle' && (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className={cn(
                  'group relative cursor-pointer rounded-3xl border-2 border-dashed p-16 text-center transition-all',
                  dragging ? 'border-cyan-neon bg-cyan-glow/10' : 'border-white/15 glass hover:border-cyan-glow/40',
                )}
              >
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-glow/20 to-violet-glow/20"
                >
                  <Upload className="h-7 w-7 text-cyan-glow" />
                </motion.div>
                <p className="mt-5 font-display text-lg font-medium">Drag & drop your {kind} here</p>
                <p className="mt-1 text-sm text-muted-foreground">or click to browse — no real upload, this is a demo</p>
              </motion.div>
            )}

            {(phase === 'uploading' || phase === 'processing') && (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="relative overflow-hidden rounded-3xl glass p-10"
              >
                {/* Neural network animation overlay */}
                <div className="pointer-events-none absolute inset-0 opacity-30">
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(56,189,248,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.1)_1px,transparent_1px)] bg-[size:40px_40px]" />
                </div>

                <div className="relative flex flex-col items-center">
                  {/* Progress ring */}
                  <div className="relative h-40 w-40">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                      <motion.circle
                        cx="50" cy="50" r="44" fill="none" stroke="url(#progGrad)" strokeWidth="6" strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 44}
                        animate={{ strokeDashoffset: 2 * Math.PI * 44 * (1 - progress / 100) }}
                        transition={{ ease: 'easeOut' }}
                      />
                      <defs>
                        <linearGradient id="progGrad" x1="0" y1="0" x2="100" y2="100">
                          <stop offset="0%" stopColor="#00E5FF" />
                          <stop offset="100%" stopColor="#8B5CF6" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-3xl font-semibold text-gradient">{Math.round(progress)}%</span>
                      <span className="mt-1 flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                        {phase === 'uploading' ? <><Loader2 className="h-3 w-3 animate-spin" /> Uploading</> : <><Zap className="h-3 w-3 text-cyan-neon" /> Analyzing</>}
                      </span>
                    </div>
                  </div>

                  <p className="mt-6 font-mono text-sm text-muted-foreground">
                    {phase === 'uploading' ? 'Encrypting & uploading...' : 'Running neural inference...'}
                  </p>
                  {fileName && <p className="mt-1 text-xs text-muted-foreground/70">{fileName}</p>}

                  {/* Animated status lines */}
                  <div className="mt-6 w-full max-w-md space-y-1.5">
                    {['CNN feature extraction', 'Vision Transformer analysis', 'GAN fingerprint matching', 'Facial landmark tracking'].map((step, idx) => (
                      <motion.div
                        key={step}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: progress > idx * 25 ? 1 : 0.3, x: 0 }}
                        className="flex items-center gap-2 font-mono text-xs"
                      >
                        {progress > (idx + 1) * 25 ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-glow" />
                        )}
                        <span className={progress > idx * 25 ? 'text-foreground' : 'text-muted-foreground'}>{step}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {phase === 'done' && (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="rounded-3xl glass p-10 text-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 12 }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-glow shadow-[0_0_30px_rgba(52,211,153,0.4)]"
                >
                  <Check className="h-8 w-8 text-white" />
                </motion.div>
                <h3 className="mt-5 font-display text-2xl font-semibold">Analysis Complete</h3>
                <p className="mt-2 text-sm text-muted-foreground">{fileName} — deepfake probability: <span className="text-amber-400 font-semibold">87.3%</span></p>
                <div className="mt-6 flex justify-center gap-3">
                  <GlowButton asChild>
                    <Link to="/results">View Full Report</Link>
                  </GlowButton>
                  <GlowButton variant="outline" onClick={reset}>Analyze Another</GlowButton>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
