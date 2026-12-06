import { motion } from 'framer-motion';
import { useState } from 'react';
import { Terminal, Key, Copy, Check, Code2 } from 'lucide-react';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Aurora } from '@/components/common/Aurora';
import { cn } from '@/lib/utils';

const endpoints = [
  { method: 'POST', path: '/v1/analyze/image', desc: 'Analyze an image for deepfake manipulation' },
  { method: 'POST', path: '/v1/analyze/video', desc: 'Analyze a video frame-by-frame' },
  { method: 'POST', path: '/v1/analyze/audio', desc: 'Detect synthetic or cloned voice' },
  { method: 'GET', path: '/v1/results/{id}', desc: 'Retrieve a completed analysis report' },
  { method: 'GET', path: '/v1/threats', desc: 'Fetch recent global deepfake incidents' },
];

const codeExample = `curl -X POST https://api.example.com/v1/analyze/image \\
  -H "Authorization: Bearer tl_live_..." \\
  -H "Content-Type: multipart/form-data" \\
  -F "file=@sample.jpg"`;

const responseExample = `{
  "id": "anl_8f3k2x",
  "status": "completed",
  "verdict": "likely_fake",
  "deepfake_probability": 87.3,
  "confidence": 94.1,
  "threat_level": "high",
  "processing_time_ms": 1420,
  "signals": [
    { "name": "gan_artifact", "score": 0.91, "severity": "high" },
    { "name": "face_swap", "score": 0.88, "severity": "high" },
    { "name": "lip_sync", "score": 0.85, "severity": "high" },
    { "name": "metadata_mismatch", "score": 0.78, "severity": "medium" }
  ],
  "explanation": "Suspicious inconsistencies detected around facial boundaries.",
  "heatmap_url": "https://cdn.truthlens.ai/anl_8f3k2x/heatmap.png"
}`;

const sdkExample = `import { TruthLens } from '@truthlens/sdk';

const client = new TruthLens('tl_live_...');

const result = await client.analyze.image({
  file: './sample.jpg',
  options: { heatmap: true, explain: true },
});

console.log(result.verdict);        // 'likely_fake'
console.log(result.probability);    // 87.3`;

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-950">
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-2.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{lang}</span>
        <button
          onClick={() => { navigator.clipboard?.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-cyan-glow"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-sm leading-relaxed"><code className="font-mono text-cyan-glow/90">{code}</code></pre>
    </div>
  );
}

export function ApiPage() {
  return (
    <div className="relative overflow-hidden bg-ink-950 pt-28 noise">
      <Aurora />
      <div className="relative mx-auto max-w-7xl px-6 pb-20">
        <SectionHeading
          eyebrow="API design (planned)"
          title={<>Build with <span className="text-gradient">TruthLens</span></>}
          description="A planned REST API design — not live yet. The endpoints and examples below show the intended request and response shape."
        />

        {/* Authentication */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 overflow-hidden rounded-3xl glass p-8"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-glow to-violet-glow">
              <Key className="h-5 w-5 text-white" />
            </div>
            <h3 className="font-display text-xl font-semibold">Authentication</h3>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            All requests require a Bearer token in the Authorization header. Generate keys from your dashboard.
            Live keys use the <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-cyan-glow">tl_live_</code> prefix; test keys use <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-cyan-glow">tl_test_</code>.
          </p>
        </motion.div>

        {/* Endpoints */}
        <div className="mt-6 space-y-3">
          {endpoints.map((ep, i) => (
            <motion.div
              key={ep.path}
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="flex items-center gap-4 rounded-2xl glass p-4"
            >
              <span className={cn(
                'rounded-md px-2.5 py-1 font-mono text-xs font-semibold',
                ep.method === 'GET' ? 'bg-emerald-400/15 text-emerald-400' : 'bg-violet-glow/15 text-violet-glow',
              )}>{ep.method}</span>
              <code className="font-mono text-sm text-foreground">{ep.path}</code>
              <span className="ml-auto hidden text-sm text-muted-foreground sm:block">{ep.desc}</span>
            </motion.div>
          ))}
        </div>

        {/* Code examples */}
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
              <Terminal className="h-4 w-4 text-cyan-glow" /> Example Request
            </div>
            <CodeBlock code={codeExample} lang="bash" />
          </div>
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
              <Code2 className="h-4 w-4 text-cyan-glow" /> Example Response
            </div>
            <CodeBlock code={responseExample} lang="json" />
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
            <Code2 className="h-4 w-4 text-cyan-glow" /> SDK Example (TypeScript)
          </div>
          <CodeBlock code={sdkExample} lang="typescript" />
        </div>
      </div>
    </div>
  );
}
