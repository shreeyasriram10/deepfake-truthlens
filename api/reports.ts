import { json, limited, readJson, tooMany } from './_lib/http.js';
import { issue, verify } from './_lib/seal.js';

const missing = () => json({ error: 'Report sealing is not configured on this server (REPORT_SIGNING_SECRET is missing).' }, 503);
const secret = () => {
  const s = process.env.REPORT_SIGNING_SECRET;
  return s && s.length >= 32 ? s : null;
};

/** Seal a report hash. Only the hash is sent here, never the report or the media. */
export async function POST(req: Request) {
  if (limited(req, 'seal', 30)) return tooMany();
  const s = secret();
  if (!s) return missing();
  const body = await readJson(req, 1024);
  const hash = body?.contentHash;
  if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash)) return json({ error: 'contentHash must be a lowercase SHA-256 hex string.' }, 400);
  return json(issue(s, hash), 201);
}

export function GET(req: Request) {
  if (limited(req, 'verify', 60)) return tooMany();
  const s = secret();
  if (!s) return missing();
  const id = new URL(req.url, 'http://local').searchParams.get('id') ?? '';
  if (!id || id.length > 80) return json({ error: 'Provide a verification ID.' }, 400);
  const v = verify(s, id);
  return v ? json({ valid: true, ...v }) : json({ valid: false, error: 'This ID was not issued by this TruthLens server, or it was mistyped.' }, 404);
}
