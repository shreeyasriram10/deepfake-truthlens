import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { GlowButton } from '@/components/common/GlowButton';
import { Notice, Page, Panel } from '@/components/common/ui';

const HASH = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
const endpoints = [
  { id: 'health', method: 'GET', path: '/api/health', desc: 'Which optional services this server has configured. Never returns their values.' },
  { id: 'intel', method: 'GET', path: '/api/intel?topic=all', desc: 'Recent news (GDELT, or Hacker News when GDELT is down) and papers (arXiv). Topics: all, fraud, politics, voice, law. Limit: 20 requests a minute.' },
  { id: 'seal', method: 'POST', path: '/api/reports', desc: 'Seal the SHA-256 hash of a report and get a verification ID back. Limit: 30 requests a minute.', body: { contentHash: HASH } },
  { id: 'verify', method: 'GET', path: '/api/reports?id=TL-0000', desc: 'Check a verification ID. Returns its issue time and the first 20 characters of the sealed hash. Limit: 60 requests a minute.' },
];

function Endpoint({ e }: { e: (typeof endpoints)[number] }) {
  const [out, setOut] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const curl = `curl ${e.body ? `-X POST -H "Content-Type: application/json" -d '${JSON.stringify(e.body)}' ` : ''}"${location.origin}${e.path}"`;
  async function run() {
    setBusy(true);
    try {
      const r = await fetch(e.path, e.body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(e.body) } : undefined);
      const t = await r.text();
      let shown = t;
      try {
        shown = JSON.stringify(JSON.parse(t), null, 2);
      } catch {
        /* Show the raw text. */
      }
      setOut(`HTTP ${r.status}\n${shown.length > 3000 ? `${shown.slice(0, 3000)}\n…` : shown}`);
    } catch (x) {
      setOut(String(x));
    }
    setBusy(false);
  }
  return (
    <Panel>
      <h2 className="break-all font-mono text-sm">
        <span className="mr-2 font-semibold text-brand">{e.method}</span>
        {e.path}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">{e.desc}</p>
      <pre tabIndex={0} data-lenis-prevent className="mt-4 overflow-x-auto rounded-xl bg-secondary p-4 text-xs leading-relaxed">
        <code>{curl}</code>
      </pre>
      <div className="mt-3 flex gap-2">
        <GlowButton size="sm" variant="outline" disabled={busy} onClick={run}>
          {busy ? 'Sending' : 'Send request'}
        </GlowButton>
        <GlowButton size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(curl).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1500)), () => toast.error('Your browser blocked copying'))}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy'}
        </GlowButton>
      </div>
      {out && (
        <pre tabIndex={0} data-lenis-prevent aria-live="polite" className="mt-4 max-h-80 overflow-auto rounded-xl bg-secondary p-4 text-xs leading-relaxed">
          <code>{out}</code>
        </pre>
      )}
    </Panel>
  );
}

export function ApiPage() {
  return (
    <Page narrow title="API" intro="The endpoints that this site itself uses. Send a request to see a live response.">
      <div className="space-y-6">
        <Notice tone="warn">There is no endpoint for analysing media yet. Detection runs in the visitor’s browser, so files never reach a server. A hosted detection API would need GPU hosting, API keys and storage.</Notice>
        {endpoints.map((e) => (
          <Endpoint key={e.id} e={e} />
        ))}
        <Panel title="Errors">
          <dl className="space-y-2 text-sm">
            {[
              ['400', 'The request is malformed. The error field says why.'],
              ['401', 'Sign in first (AI copilot only).'],
              ['404', 'The verification ID was not issued by this server.'],
              ['429', 'Too many requests. Wait a minute.'],
              ['502', 'An outside source did not respond.'],
              ['503', 'That service is not configured on this server.'],
            ].map(([k, v]) => (
              <div key={k} className="flex gap-4">
                <dt className="font-mono">{k}</dt>
                <dd className="text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </Page>
  );
}
