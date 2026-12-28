import { useState } from 'react';
import { DropZone } from '@/components/common/DropZone';
import { GlowButton } from '@/components/common/GlowButton';
import { Notice, Page, Panel } from '@/components/common/ui';
import { ProvenancePanel } from '@/components/evidence/ProvenancePanel';
import { validateUpload } from '@/lib/forensics/filetype';
import { sha256Hex } from '@/lib/forensics/hash';
import { checkProvenance } from '@/lib/forensics/provenance';
import type { ProvenanceResult } from '@/lib/forensics/types';

export function ProvenancePage() {
  const [r, setR] = useState<{ name: string; hash: string; p: ProvenanceResult } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function run(f: File) {
    setBusy(true);
    setError(null);
    setR(null);
    try {
      const { type } = await validateUpload(f);
      setR({ name: f.name, hash: await sha256Hex(f), p: await checkProvenance(f, type) });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  }
  const sample = async (n: string) => run(new File([await (await fetch(`/samples/${n}`)).blob()], n, { type: 'image/jpeg' }));
  return (
    <Page narrow title="Content Credentials checker" intro="Reads C2PA Content Credentials and validates their signature and content hash, inside your browser. Nothing is saved.">
      <div className="space-y-6">
        <DropZone compact disabled={busy} onFiles={([f]) => run(f)} label={busy ? 'Checking' : 'Choose or drop a file'} />
        <div className="flex flex-wrap gap-3">
          <GlowButton size="sm" variant="outline" disabled={busy} onClick={() => sample('signed-photo.jpg')}>
            Try a signed photo
          </GlowButton>
          <GlowButton size="sm" variant="outline" disabled={busy} onClick={() => sample('tampered-photo.jpg')}>
            Try a tampered one
          </GlowButton>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        {r && (
          <>
            <p className="break-all text-sm text-muted-foreground">
              {r.name}, SHA-256 {r.hash}
            </p>
            <ProvenancePanel p={r.p} />
          </>
        )}
        <Panel title="What each answer means">
          <dl className="space-y-3 text-sm leading-relaxed">
            {[
              ['Valid, trusted signer', 'The file is unchanged since a signer on a trust list signed it.'],
              ['Intact, signer not confirmed', 'The file is unchanged since it was signed, but nobody has vouched for the signer. TruthLens does not load a public trust list yet, so genuine signers also appear here.'],
              ['Failed validation', 'The file or its credentials changed after signing.'],
              ['None in this file', 'Most genuine media has no credentials. This is not suspicious.'],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-medium">{k}</dt>
                <dd className="text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm">Valid credentials do not prove that what a file shows is true.</p>
        </Panel>
      </div>
    </Page>
  );
}
