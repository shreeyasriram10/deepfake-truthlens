import { useState } from 'react';
import { Panel } from '@/components/common/ui';
import type { Analysis } from '@/lib/forensics/types';
import { cn } from '@/lib/utils';

const OVERLAYS = new Set(['ela', 'noise']);

export function Viewer({ a, originalUrl }: { a: Analysis; originalUrl: string | null }) {
  const [tab, setTab] = useState('original');
  const [mix, setMix] = useState(100);
  const [boxes, setBoxes] = useState(true);
  const art = a.artifacts.find((x) => x.key === tab);
  const base = originalUrl ?? a.thumb;
  return (
    <Panel title="Evidence viewer">
      <div role="group" aria-label="View" className="mb-4 flex flex-wrap gap-2">
        {[{ key: 'original', label: 'Original' }, ...a.artifacts].map((t) => (
          <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)} className={cn('rounded-full px-3.5 py-1.5 text-sm transition-colors', tab === t.key ? 'bg-sky-600 text-white' : 'border border-white/15 text-muted-foreground hover:text-foreground')}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex justify-center overflow-hidden rounded-xl bg-black/50">
        <div className="relative">
          {base && (!art || OVERLAYS.has(tab)) && <img src={base} alt={`Analysed file: ${a.file.name}`} className="block max-h-[62vh] max-w-full" />}
          {art && (OVERLAYS.has(tab) && base ? <img src={art.dataUrl} alt={art.label} className="absolute inset-0 h-full w-full" style={{ opacity: mix / 100 }} /> : <img src={art.dataUrl} alt={art.label} className="block max-h-[62vh] max-w-full" />)}
          {boxes && (tab === 'original' || tab === 'ela') && a.regions.map((r, i) => <span key={i} aria-hidden className="absolute border-2 border-amber-300" style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }} />)}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        {OVERLAYS.has(tab) && (
          <label className="flex items-center gap-3">
            Map strength
            <input type="range" min={0} max={100} value={mix} onChange={(e) => setMix(+e.target.value)} className="accent-cyan-400" />
          </label>
        )}
        {a.regions.length > 0 && (tab === 'original' || tab === 'ela') && (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={boxes} onChange={(e) => setBoxes(e.target.checked)} className="accent-cyan-400" />
            Outline areas with unusual compression error
          </label>
        )}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{art?.caption ?? (originalUrl ? 'Shown from the copy saved on this device.' : 'The original was not kept, so this is the saved thumbnail.')}</p>
    </Panel>
  );
}
