import { useState, type FormEvent } from 'react';
import { DropZone } from '@/components/common/DropZone';
import { GlowButton } from '@/components/common/GlowButton';
import { field, Notice, Page, Panel, when } from '@/components/common/ui';
import { sha256Hex } from '@/lib/forensics/hash';
import { CLASSIFICATION_LABEL } from '@/lib/forensics/types';
import { canonical, type ReportFile } from '@/lib/report';

type Lookup = { state: 'valid'; issuedAt: string; hashPrefix: string } | { state: 'invalid' | 'error'; text: string };

async function lookup(id: string): Promise<Lookup> {
  try {
    const r = await fetch(`/api/reports?id=${encodeURIComponent(id)}`);
    const j = await r.json();
    if (r.ok) return { state: 'valid', issuedAt: j.issuedAt, hashPrefix: j.hashPrefix };
    return { state: r.status === 404 ? 'invalid' : 'error', text: j.error ?? `HTTP ${r.status}` };
  } catch {
    return { state: 'error', text: 'The verification service could not be reached.' };
  }
}

export function VerifyPage() {
  const [id, setId] = useState('');
  const [busy, setBusy] = useState(false);
  const [byId, setById] = useState<Lookup | null>(null);
  const [file, setFile] = useState<{ r: ReportFile; intact: boolean; hash: string; seal: Lookup | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setById(await lookup(id));
    setBusy(false);
  }
  async function check(f: File) {
    setFile(null);
    setError(null);
    try {
      if (f.size > 20 * 1048576) throw new Error('This file is too large to be a TruthLens report.');
      let r: ReportFile;
      try {
        r = JSON.parse(await f.text());
      } catch {
        throw new Error('This is not a JSON file. Use the JSON export here, or type the verification ID from a PDF above.');
      }
      if (r?.content?.format !== 'truthlens-report/1' || !Array.isArray(r.content.analyses) || !/^[0-9a-f]{64}$/.test(r.contentHash)) throw new Error('This is not a TruthLens report.');
      const hash = await sha256Hex(canonical(r.content));
      const seal = r.seal?.verificationId ? await lookup(r.seal.verificationId) : null;
      setFile({ r, hash, intact: hash === r.contentHash, seal });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }
  const sealFits = file?.seal?.state === 'valid' && file.hash.startsWith(file.seal.hashPrefix);

  return (
    <Page narrow title="Verify a report" intro="Check that a TruthLens report was sealed by this server and has not been edited since.">
      <div className="space-y-6">
        <Panel title="By verification ID">
          <form onSubmit={submit} className="flex flex-wrap gap-3">
            <input required maxLength={80} value={id} onChange={(e) => setId(e.target.value)} placeholder="TL-XXXX-XXXX-…" aria-label="Verification ID" className={`${field} min-w-0 flex-1 basis-64 font-mono`} />
            <GlowButton type="submit" disabled={busy}>
              {busy ? 'Checking' : 'Verify'}
            </GlowButton>
          </form>
          <div aria-live="polite" className="mt-4">
            {byId?.state === 'valid' && (
              <Notice>
                <p className="font-medium">This ID is genuine. It was issued {when(byId.issuedAt)}.</p>
                <p className="mt-2 text-muted-foreground">
                  The content hash printed on the report must start with <code className="break-all text-foreground">{byId.hashPrefix}</code>. If it does not, the ID was copied from a different report.
                </p>
              </Notice>
            )}
            {byId?.state === 'invalid' && <Notice tone="error">{byId.text}</Notice>}
            {byId?.state === 'error' && <Notice tone="warn">{byId.text}</Notice>}
          </div>
        </Panel>
        <Panel title="By report file">
          <DropZone compact accept=".json,application/json" onFiles={([f]) => check(f)} label="Choose the JSON export" hint="It is checked in your browser. Only its verification ID is sent." />
          <div aria-live="polite" className="mt-4 space-y-3">
            {error && <Notice tone="error">{error}</Notice>}
            {file && (
              <>
                {file.intact ? <Notice>The content matches its hash.</Notice> : <Notice tone="error">This report was edited after it was created. Its content no longer matches its hash.</Notice>}
                {file.seal === null && <Notice tone="warn">This report has no seal, so its origin cannot be confirmed. Someone could have edited it and recalculated the hash.</Notice>}
                {file.seal?.state === 'valid' && (sealFits ? <Notice>The seal is genuine and belongs to this content. Issued {when(file.seal.issuedAt)}.</Notice> : <Notice tone="error">The seal is genuine, but it belongs to different content.</Notice>)}
                {file.seal && file.seal.state !== 'valid' && <Notice tone={file.seal.state === 'invalid' ? 'error' : 'warn'}>{file.seal.text}</Notice>}
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Report</dt>
                    <dd>
                      {String(file.r.content.reportId)}, created {when(file.r.content.generatedAt)}
                    </dd>
                  </div>
                  {file.r.content.analyses.slice(0, 50).map((a) => (
                    <div key={a.analysisId}>
                      <dt className="break-words text-muted-foreground">{a.file?.name}</dt>
                      <dd>{CLASSIFICATION_LABEL[a.classification] ?? 'Unknown result'}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>
        </Panel>
        <p className="text-sm leading-relaxed text-muted-foreground">A seal records that this server received this report’s hash at a certain time. It does not confirm that the findings are correct, and it reveals nothing about the media or the person who made the report.</p>
      </div>
    </Page>
  );
}
