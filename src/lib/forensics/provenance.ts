import type { ProvenanceNode, ProvenanceResult } from './types';

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const SUPPORTED = /^(image\/(jpeg|png|webp|avif|gif|tiff|svg\+xml)|video\/(mp4|quicktime|x-msvideo)|audio\/(mpeg|mp4|wav|flac))$/;
/** The signature maths can be sound while the signer is simply not on a trust list. */
const TRUST_ONLY = /^signingCredential\.(untrusted|ocsp|revoked\.unknown)|^timeStamp\.untrusted/;

let sdk: Promise<Obj> | null = null;
async function loadSdk() {
  const [mod, wasm] = await Promise.all([import('@contentauth/c2pa-web'), import('@contentauth/c2pa-web/resources/c2pa.wasm?url')]);
  const c2pa = await mod.createC2pa({ wasmSrc: new URL(wasm.default, location.href).href });
  return { c2pa, Reader: mod.Reader };
}

const none = (status: ProvenanceResult['status'], summary: string): ProvenanceResult => ({ status, summary, aiDeclared: false, chain: [], issues: [] });

export function interpretStore(store: Obj): ProvenanceResult {
  const manifests: Obj = store.manifests ?? {};
  const active: string | undefined = store.active_manifest;
  const labels = Object.keys(manifests).sort((a, b) => Number(b === active) - Number(a === active));
  const chain: ProvenanceNode[] = labels.map((label) => {
    const m = manifests[label];
    const actions = (m.assertions ?? [])
      .filter((a: Obj) => String(a.label).startsWith('c2pa.actions'))
      .flatMap((a: Obj) => a.data?.actions ?? [])
      .map((a: Obj) => ({
        action: String(a.action ?? 'unknown').replace(/^c2pa\./, ''),
        when: a.when,
        tool: typeof a.softwareAgent === 'string' ? a.softwareAgent : a.softwareAgent?.name,
        sourceType: a.digitalSourceType ? String(a.digitalSourceType).split('/').pop() : undefined,
      }));
    const info = m.claim_generator_info?.[0];
    return {
      label,
      title: m.title ?? (label === active ? 'This file' : 'Earlier version'),
      generator: info?.name ? `${info.name}${info.version ? ` ${info.version}` : ''}` : m.claim_generator,
      signer: m.signature_info?.issuer ?? m.signature_info?.common_name,
      signedAt: m.signature_info?.time,
      actions,
      ingredients: (m.ingredients ?? []).map((i: Obj) => ({ title: i.title ?? 'Untitled', relationship: i.relationship })),
    };
  });
  // Problems in an ingredient's old manifest are kept apart from problems in this file's own signature.
  const failures: Obj[] = store.validation_results?.activeManifest?.failure ?? store.validation_status ?? [];
  const issues = failures.map((s) => ({ code: String(s.code), explanation: s.explanation as string | undefined }));
  const hard = issues.filter((i) => !TRUST_ONLY.test(i.code));
  const aiDeclared = chain.some((n) => n.actions.some((a) => /trainedAlgorithmicMedia/i.test(a.sourceType ?? '')));
  const who = chain[0]?.signer ?? 'an unnamed signer';
  if (hard.length || store.validation_state === 'Invalid')
    return { status: 'invalid', summary: 'Content Credentials are present but fail validation. The file or its credentials changed after signing.', aiDeclared, chain, issues };
  if (store.validation_state === 'Trusted') return { status: 'valid', summary: `Signed by ${who}. The signature and content hash both check out.`, aiDeclared, chain, issues };
  return {
    status: 'valid_untrusted',
    summary: `The signature and content hash check out, but TruthLens has not confirmed the signer (${who}) against a trust list. Anyone can create a certificate with any name.`,
    aiDeclared,
    chain,
    issues,
  };
}

export async function checkProvenance(file: Blob, type: string): Promise<ProvenanceResult> {
  if (!SUPPORTED.test(type)) return none('unsupported', `Content Credentials cannot be read from ${type} files here.`);
  try {
    sdk ??= loadSdk();
    const { c2pa, Reader } = await sdk;
    const reader = await Reader.fromBlob(c2pa, type, file);
    if (!reader) return none('missing', 'No Content Credentials in this file. Most genuine media has none, so this is not a sign of manipulation.');
    try {
      return interpretStore(await reader.manifestStore());
    } finally {
      await reader.free();
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/no claim|jumbf.*not found|manifest.*not found/i.test(msg)) return none('missing', 'No Content Credentials in this file. Most genuine media has none, so this is not a sign of manipulation.');
    sdk = null;
    return none('error', `Content Credentials could not be checked (${msg.slice(0, 160)}).`);
  }
}
