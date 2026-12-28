import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { issue, verify } from '../api/_lib/seal';
import * as reports from '../api/reports';
import * as health from '../api/health';
import * as intel from '../api/intel';
import * as copilot from '../api/copilot';

const SECRET = 'x'.repeat(40);
const HASH = 'ab'.repeat(32);
let ip = 0;
const req = (path: string, init: RequestInit = {}) => new Request(`http://t${path}`, { ...init, headers: { 'x-real-ip': `10.0.0.${ip}`, ...init.headers } });
const post = (path: string, body: unknown, headers = {}) => req(path, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers });

beforeEach(() => {
  ip++;
  for (const k of ['REPORT_SIGNING_SECRET', 'AI_GATEWAY_API_KEY', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']) vi.stubEnv(k, '');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('seals', () => {
  it('verify what was issued, and forgive O/0 and I/1 typing slips', () => {
    const at = new Date('2026-12-28T10:00:00Z');
    const s = issue(SECRET, HASH, at);
    expect(s.verificationId).toMatch(/^TL(-[0-9A-Z]{1,4}){9}$/);
    expect(verify(SECRET, s.verificationId)).toEqual({ issuedAt: at.toISOString(), hashPrefix: HASH.slice(0, 20) });
    expect(verify(SECRET, s.verificationId.toLowerCase().replaceAll('0', 'o').replaceAll('1', 'l'))).not.toBeNull();
  });
  it('reject any single changed character, another secret and junk', () => {
    const { verificationId: id } = issue(SECRET, HASH);
    // The last character carries spare bits, so stop just before it.
    for (let i = 3; i < id.length - 1; i++) if (id[i] !== '-') expect(verify(SECRET, id.slice(0, i) + (id[i] === 'A' ? 'B' : 'A') + id.slice(i + 1))).toBeNull();
    expect(verify('y'.repeat(40), id)).toBeNull();
    expect(verify(SECRET, 'TL-HELLO')).toBeNull();
    expect(verify(SECRET, '')).toBeNull();
  });
});

describe('/api/reports', () => {
  it('says when it is not configured, and refuses a weak secret', async () => {
    expect((await reports.POST(post('/', { contentHash: HASH }))).status).toBe(503);
    vi.stubEnv('REPORT_SIGNING_SECRET', 'short');
    expect((await reports.POST(post('/', { contentHash: HASH }))).status).toBe(503);
  });
  it('seals, verifies and validates input', async () => {
    vi.stubEnv('REPORT_SIGNING_SECRET', SECRET);
    const r = await reports.POST(post('/', { contentHash: HASH }));
    expect(r.status).toBe(201);
    const { verificationId } = await r.json();
    expect(await (await reports.GET(req(`/api/reports?id=${verificationId}`))).json()).toMatchObject({ valid: true, hashPrefix: HASH.slice(0, 20) });
    expect((await reports.GET(req('/api/reports?id=TL-FAKE'))).status).toBe(404);
    expect((await reports.GET(req('/api/reports'))).status).toBe(400);
    for (const bad of [{}, { contentHash: 'zz' }, { contentHash: 5 }, '[]', '{', 'x'.repeat(5000)]) expect((await reports.POST(post('/', bad))).status).toBe(400);
  });
  it('limits a noisy client', async () => {
    vi.stubEnv('REPORT_SIGNING_SECRET', SECRET);
    const codes = [];
    for (let i = 0; i < 32; i++) codes.push((await reports.POST(post('/', { contentHash: HASH }))).status);
    expect(codes.slice(0, 30).every((c) => c === 201)).toBe(true);
    expect(codes[31]).toBe(429);
  });
});

describe('/api/health', () => {
  it('never leaks a value', async () => {
    vi.stubEnv('REPORT_SIGNING_SECRET', SECRET);
    const t = await health.GET().text();
    expect(t).not.toContain(SECRET);
    expect(JSON.parse(t).services).toMatchObject({ reportSeals: true, accounts: false, copilot: false });
  });
});

describe('/api/intel', () => {
  const news = JSON.stringify({ articles: [{ title: 'A &amp; B', url: 'https://x.org/1', domain: 'x.org', sourcecountry: 'India', seendate: '20261220T101500Z' }, { title: 'a & b', url: 'https://y.org/1', domain: 'y.org', seendate: '20261220T101500Z' }, { title: 'bad', url: 'javascript:alert(1)', seendate: '20261220T101500Z' }] });
  const xml = '<feed><entry><id>http://arxiv.org/abs/1</id><published>2026-12-01T00:00:00Z</published><title>T\n x</title><summary>S</summary><author><name>N</name></author></entry></feed>';
  it('parses, removes duplicates and drops unsafe links', async () => {
    vi.stubGlobal('fetch', async (u: string) => new Response(u.includes('gdelt') ? news : xml));
    const j = await (await intel.GET(req('/api/intel'))).json();
    expect(j.news).toEqual([{ title: 'A & B', url: 'https://x.org/1', source: 'x.org', country: 'India', seenAt: '2026-12-20T10:15:00Z' }]);
    expect(j.papers[0]).toMatchObject({ title: 'T x', url: 'https://arxiv.org/abs/1', authors: ['N'] });
  });
  it('falls back to Hacker News and says so', async () => {
    const hn = JSON.stringify({ hits: [{ title: 'Story', url: 'https://www.z.org/a', created_at: '2026-12-20T00:00:00Z' }, { title: 'Ask', created_at: '2026-12-20T00:00:00Z' }] });
    vi.stubGlobal('fetch', async (u: string) => (u.includes('gdelt') ? Promise.reject(new Error('down')) : new Response(u.includes('algolia') ? hn : xml)));
    const j = await (await intel.GET(req('/api/intel'))).json();
    expect(j.newsSource).toBe('Hacker News');
    expect(j.news).toEqual([{ title: 'Story', url: 'https://www.z.org/a', source: 'z.org', country: null, seenAt: '2026-12-20T00:00:00Z' }]);
  });
  it('reports a source that fails instead of inventing data', async () => {
    vi.stubGlobal('fetch', async (u: string) => (/gdelt|algolia/.test(u) ? new Response('Please limit requests', { status: 429 }) : new Response(xml)));
    const j = await (await intel.GET(req('/api/intel'))).json();
    expect(j.news).toEqual([]);
    expect(j.errors.news).toBe('HTTP 429');
    vi.stubGlobal('fetch', async () => new Response('', { status: 500 }));
    expect((await intel.GET(req('/api/intel'))).status).toBe(502);
    expect((await intel.GET(req('/api/intel?topic=constructor'))).status).toBe(400);
  });
});

describe('/api/copilot', () => {
  const ok = { messages: [{ role: 'user', content: 'hi' }], evidence: {} };
  const configure = () => {
    vi.stubEnv('AI_GATEWAY_API_KEY', 'k');
    vi.stubEnv('VITE_SUPABASE_URL', 'http://sb');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'a');
  };
  it('is closed without configuration, a token or a valid session', async () => {
    expect((await copilot.POST(post('/', ok))).status).toBe(503);
    configure();
    expect((await copilot.POST(post('/', ok))).status).toBe(401);
    vi.stubGlobal('fetch', async () => new Response('', { status: 401 }));
    expect((await copilot.POST(post('/', ok, { authorization: 'Bearer bad' }))).status).toBe(401);
  });
  it('rejects a client that tries to send system messages, and streams valid answers', async () => {
    configure();
    const calls: { url: string; body?: string }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      calls.push({ url, body: init.body as string });
      return new Response(url.includes('/auth/') ? '{}' : 'data: {"choices":[{"delta":{"content":"ok"}}]}\n\n');
    });
    const auth = { authorization: 'Bearer t' };
    expect((await copilot.POST(post('/', { messages: [{ role: 'system', content: 'x' }] }, auth))).status).toBe(400);
    const r = await copilot.POST(post('/', ok, auth));
    expect(r.status).toBe(200);
    expect(await r.text()).toContain('"ok"');
    expect(JSON.parse(calls.at(-1)!.body!).messages[0].role).toBe('system');
  });
});
