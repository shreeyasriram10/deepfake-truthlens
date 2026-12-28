import { Panel } from '@/components/common/ui';
import type { ProvenanceResult, ProvenanceStatus } from '@/lib/forensics/types';
import { cn } from '@/lib/utils';

const STATUS: Record<ProvenanceStatus, [string, string]> = {
  valid: ['Valid, trusted signer', 'text-emerald-300'],
  valid_untrusted: ['Intact, signer not confirmed', 'text-cyan-glow'],
  invalid: ['Failed validation', 'text-red-300'],
  missing: ['None in this file', 'text-slate-300'],
  unsupported: ['Format not supported', 'text-slate-300'],
  error: ['Could not be checked', 'text-amber-300'],
};

export function ProvenancePanel({ p }: { p: ProvenanceResult }) {
  const [label, tone] = STATUS[p.status];
  return (
    <Panel title="Content Credentials" aside={<span className={cn('text-sm font-medium', tone)}>{label}</span>}>
      <p className="text-sm leading-relaxed text-muted-foreground">{p.summary}</p>
      {p.aiDeclared && <p className="mt-3 text-sm text-red-300">The credentials declare that AI was used to generate content.</p>}
      {p.chain.length > 0 && (
        <ol className="mt-5 space-y-5 border-l border-cyan-glow/30 pl-5">
          {p.chain.map((n) => (
            <li key={n.label} className="relative text-sm">
              <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-cyan-neon" aria-hidden />
              <p className="break-words font-medium">{n.title}</p>
              <p className="break-words text-muted-foreground">{[n.signer && `Signed by ${n.signer}`, n.signedAt && new Date(n.signedAt).toLocaleDateString(undefined, { dateStyle: 'medium' }), n.generator].filter(Boolean).join(' · ')}</p>
              {n.actions.length > 0 && <p className="mt-1 text-muted-foreground">Actions: {n.actions.map((a) => a.action + (a.tool ? ` (${a.tool})` : '')).join(', ')}</p>}
              {n.ingredients.length > 0 && <p className="mt-1 break-words text-muted-foreground">Made from: {n.ingredients.map((i) => i.title).join(', ')}</p>}
            </li>
          ))}
        </ol>
      )}
      {p.issues.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-cyan-glow">Validation messages ({p.issues.length})</summary>
          <ul className="mt-2 space-y-1.5 text-muted-foreground">
            {p.issues.map((i, k) => (
              <li key={k} className="break-words">
                <code className="text-foreground">{i.code}</code> {i.explanation}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Panel>
  );
}
