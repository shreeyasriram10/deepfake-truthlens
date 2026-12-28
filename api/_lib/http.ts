export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

/** Read a JSON body with a hard size cap. Returns null when it is too large or malformed. */
export async function readJson(req: Request, max: number): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get('content-length') ?? 0) > max) return null;
  const text = await req.text();
  if (text.length > max) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

/*
 * Per-instance limiter. It slows down a single noisy client, but each server instance keeps its
 * own count, so it is not a global quota. Use Vercel Firewall rate limiting for that.
 */
const hits = new Map<string, number[]>();
export function limited(req: Request, bucket: string, max: number, windowMs = 60_000): boolean {
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  const key = `${bucket}:${ip}`;
  const t = Date.now();
  const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
  if (hits.size > 5000) hits.clear();
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  hits.set(key, [...recent, t]);
  return false;
}
export const tooMany = () => json({ error: 'Too many requests. Wait a minute and try again.' }, 429, { 'retry-after': '60' });
