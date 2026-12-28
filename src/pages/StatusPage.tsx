import { useEffect, useState } from 'react';
import { Page, Panel } from '@/components/common/ui';
import { MODELS } from '@/lib/forensics/models';
import { cn } from '@/lib/utils';

type S = { label: string; ok: boolean | null; text: string };

export function StatusPage() {
  const [server, setServer] = useState<S[] | null>(null);
  const [models, setModels] = useState<Record<string, boolean | null>>({});
  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(({ services: s }) =>
        setServer([
          { label: 'TruthLens API', ok: true, text: 'Responding' },
          { label: 'Report seals', ok: s.reportSeals, text: s.reportSeals ? 'Configured' : 'Not configured. Reports still work, without a verification ID.' },
          { label: 'Accounts and cloud backup', ok: s.accounts, text: s.accounts ? 'Configured' : 'Not configured. Everything stays in this browser.' },
          { label: 'AI copilot', ok: s.copilot, text: s.copilot ? 'Configured' : 'Not configured. Built-in answers are used instead.' },
        ]),
      )
      .catch(() => setServer([{ label: 'TruthLens API', ok: false, text: 'Not responding. Analysis in this browser still works.' }]));
    MODELS.forEach((m) =>
      fetch(`https://huggingface.co/${m.repo}/resolve/${m.revision}/${m.plain?.file ?? 'config.json'}`, { method: 'HEAD' })
        .then((r) => setModels((x) => ({ ...x, [m.key]: r.ok })))
        .catch(() => setModels((x) => ({ ...x, [m.key]: false }))),
    );
  }, []);
  const Row = ({ label, ok, text }: S) => (
    <li className="flex items-start gap-3 py-3">
      <span aria-hidden className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', ok === null ? 'bg-slate-500' : ok ? 'bg-emerald-400' : 'bg-amber-400')} />
      <span>
        {label}
        <span className="block text-sm text-muted-foreground">{text}</span>
      </span>
    </li>
  );
  return (
    <Page narrow title="Service status" intro="Checked just now, from your browser.">
      <div className="space-y-6">
        <Panel title="Server">
          <ul className="divide-y divide-white/10">{server ? server.map((s) => <Row key={s.label} {...s} />) : <Row label="TruthLens API" ok={null} text="Checking" />}</ul>
        </Panel>
        <Panel title="Detector downloads">
          <ul className="divide-y divide-white/10">
            {MODELS.map((m) => (
              <Row key={m.key} label={m.name} ok={models[m.key] ?? null} text={models[m.key] === undefined ? 'Checking' : models[m.key] ? `Available from Hugging Face, ${m.sizeMB} MB` : 'Cannot be reached from your network'} />
            ))}
          </ul>
        </Panel>
      </div>
    </Page>
  );
}
