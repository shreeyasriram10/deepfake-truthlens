import { useState } from 'react';
import { clock, Panel } from '@/components/common/ui';
import type { Analysis } from '@/lib/forensics/types';
import { cn } from '@/lib/utils';

export function VideoTimeline({ a, url }: { a: Analysis; url: string | null }) {
  const [sel, setSel] = useState(0);
  const [ref, setRef] = useState<HTMLVideoElement | null>(null);
  const max = Math.max(1, ...a.timeline.map((t) => t.diff ?? 0));
  const p = a.timeline[sel];
  const go = (i: number) => {
    setSel(i);
    if (ref) ref.currentTime = a.timeline[i].t;
  };
  return (
    <Panel title="Frame timeline">
      {url && <video ref={setRef} src={url} controls className="mb-4 max-h-[50vh] w-full rounded-xl bg-black" />}
      <div className="flex h-20 items-end gap-1" aria-hidden>
        {a.timeline.map((t, i) => (
          <button key={i} type="button" tabIndex={-1} onClick={() => go(i)} className="flex h-full min-w-0 flex-1 items-end">
            <span className={cn('w-full rounded-t', t.outlier ? 'bg-amber-300' : i === sel ? 'bg-cyan-neon' : 'bg-cyan-glow/40')} style={{ height: `${Math.max(3, ((t.diff ?? 0) / max) * 100)}%` }} />
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Bar height shows how much each frame changed from the one before. Amber frames stand out from the rest.</p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {a.timeline.map((t, i) => (
          <button key={i} type="button" onClick={() => go(i)} aria-label={`Frame at ${t.t.toFixed(1)} seconds`} aria-pressed={sel === i} className={cn('w-28 shrink-0 overflow-hidden rounded-lg border-2 text-left', sel === i ? 'border-cyan-neon' : t.outlier ? 'border-amber-300/60' : 'border-white/10')}>
            {t.thumb ? <img src={t.thumb} alt="" className="aspect-video w-full object-cover" /> : <div className="aspect-video bg-white/5" />}
            <span className="flex justify-between px-1.5 py-1 text-xs text-muted-foreground">
              {clock(t.t)}
              {t.modelScore !== undefined && <span>{Math.round(t.modelScore * 100)}%</span>}
            </span>
          </button>
        ))}
      </div>
      {p && (
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[
            ['Time', clock(p.t)],
            ['Detector score', p.modelScore !== undefined ? `${(p.modelScore * 100).toFixed(1)}% synthetic` : 'Not scored'],
            ['Sharpness', p.sharpness?.toFixed(0) ?? 'n/a'],
            ['Note', p.outlier ?? 'Nothing unusual'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-muted-foreground">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </Panel>
  );
}

export function AudioView({ a, url }: { a: Analysis; url: string | null }) {
  const w = a.waveform ?? [];
  const odd = a.segments.filter((s) => s.outlier || s.modelScore !== undefined);
  const total = a.file.duration || 1;
  const spec = a.artifacts.find((x) => x.key === 'spectrogram');
  return (
    <Panel title="Sound">
      {url && a.kind === 'audio' && <audio src={url} controls className="mb-4 w-full" />}
      <div className="relative">
        <svg viewBox={`0 0 ${w.length || 1} 100`} preserveAspectRatio="none" className="h-24 w-full rounded-t-xl bg-black/40" role="img" aria-label="Waveform">
          {a.segments.map((s, i) => s.outlier && <rect key={i} x={(s.start / total) * w.length} width={((s.end - s.start) / total) * w.length} y={0} height={100} fill="rgba(251,191,36,.25)" />)}
          <path d={w.map((v, i) => `M${i + 0.5} ${50 - v * 48}V${50 + v * 48}`).join('')} stroke="#38BDF8" strokeWidth={0.7} />
        </svg>
        {spec && <img src={spec.dataUrl} alt="Spectrogram" className="h-52 w-full rounded-b-xl" />}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{spec?.caption}</p>
      {odd.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-2 font-normal">Segment</th>
                <th className="py-2 font-normal">Voice detector</th>
                <th className="py-2 font-normal">Note</th>
              </tr>
            </thead>
            <tbody>
              {odd.map((s) => (
                <tr key={s.start} className="border-t border-white/10">
                  <td className="py-2 tabular-nums">
                    {clock(s.start)} to {clock(s.end)}
                  </td>
                  <td className="py-2">{s.modelScore !== undefined ? `${(s.modelScore * 100).toFixed(1)}% synthetic` : 'Not scored'}</td>
                  <td className="py-2">{s.outlier ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
