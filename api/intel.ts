import { json, limited, tooMany } from './_lib/http.js';

const TOPICS: Record<string, string> = {
  all: '(deepfake OR "voice cloning" OR "synthetic media")',
  fraud: 'deepfake (scam OR fraud)',
  politics: 'deepfake (election OR politician)',
  voice: '("voice cloning" OR "cloned voice" OR "audio deepfake")',
  law: 'deepfake (law OR legislation OR regulation)',
};

const unxml = (s = '') => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const httpUrl = (u: unknown) => (typeof u === 'string' && /^https?:\/\//.test(u) ? u : null);

async function get(url: string, ms = 7_000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'TruthLensAI/2.0 (+https://github.com/shreeyasriram10/deepfake-truthlens)' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

export function parseGdelt(text: string) {
  const list = (JSON.parse(text).articles ?? []) as Record<string, string>[];
  const seen = new Set<string>();
  return list.flatMap((a) => {
    const url = httpUrl(a.url);
    const title = unxml(a.title);
    const key = title.toLowerCase().replace(/\W/g, '').slice(0, 60);
    const d = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(a.seendate ?? '');
    if (!url || !title || !d || seen.has(key)) return [];
    seen.add(key);
    return [{ title, url, source: a.domain ?? new URL(url).hostname, country: a.sourcecountry || null, seenAt: `${d[1]}-${d[2]}-${d[3]}T${d[4]}:${d[5]}:${d[6]}Z` }];
  });
}

export function parseArxiv(xml: string) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].flatMap(([, e]) => {
    const pick = (t: string) => unxml(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(e)?.[1]);
    const url = httpUrl(pick('id').replace(/^http:/, 'https:'));
    if (!url) return [];
    return [{ title: pick('title'), url, published: pick('published'), summary: pick('summary').slice(0, 280), authors: [...e.matchAll(/<name>([\s\S]*?)<\/name>/g)].map((m) => unxml(m[1])).slice(0, 4) }];
  });
}

const PLAIN: Record<string, string> = { all: 'deepfake', fraud: 'deepfake scam', politics: 'deepfake election', voice: 'voice cloning', law: 'deepfake law' };

/** Fallback: articles that people submitted to Hacker News in the last month, dated by submission. */
export function parseHn(text: string): ReturnType<typeof parseGdelt> {
  const seen = new Set<string>();
  return ((JSON.parse(text).hits ?? []) as Record<string, string>[]).flatMap((h) => {
    const url = httpUrl(h.url);
    if (!url || !h.title || !h.created_at || seen.has(url)) return [];
    seen.add(url);
    return [{ title: unxml(h.title), url, source: new URL(url).hostname.replace(/^www\./, ''), country: null, seenAt: h.created_at }];
  });
}

async function getNews(topic: string, gdelt: string) {
  try {
    return { via: 'GDELT', items: parseGdelt(await get(gdelt, 4_000)) };
  } catch (first) {
    const since = Math.floor(Date.now() / 1000) - 30 * 86400;
    try {
      return { via: 'Hacker News', items: parseHn(await get(`https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(PLAIN[topic])}&tags=story&hitsPerPage=60&numericFilters=${encodeURIComponent(`created_at_i>${since}`)}`)) };
    } catch {
      throw first;
    }
  }
}

export async function GET(req: Request) {
  if (limited(req, 'intel', 20)) return tooMany();
  const q = new URL(req.url, 'http://local').searchParams;
  const topic = q.get('topic') ?? 'all';
  if (!Object.hasOwn(TOPICS, topic)) return json({ error: `Unknown topic. Use one of: ${Object.keys(TOPICS).join(', ')}.` }, 400);
  const gdelt = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(`${TOPICS[topic]} sourcelang:english`)}&mode=artlist&maxrecords=75&timespan=1month&sort=datedesc&format=json`;
  const arxiv = 'https://export.arxiv.org/api/query?search_query=abs:deepfake+AND+%28cat:cs.CV+OR+cat:cs.SD+OR+cat:cs.CR+OR+cat:cs.MM%29&sortBy=submittedDate&sortOrder=descending&max_results=12';
  const [n, p] = await Promise.allSettled([getNews(topic, gdelt), get(arxiv).then(parseArxiv)]);
  const why = (r: PromiseSettledResult<unknown>) => (r.status === 'rejected' ? String(r.reason?.message ?? r.reason).slice(0, 120) : null);
  const ok = n.status === 'fulfilled' && p.status === 'fulfilled';
  return json(
    { fetchedAt: new Date().toISOString(), topic, newsSource: n.status === 'fulfilled' ? n.value.via : null, news: n.status === 'fulfilled' ? n.value.items : [], papers: p.status === 'fulfilled' ? p.value : [], errors: { news: why(n), papers: why(p) } },
    n.status === 'rejected' && p.status === 'rejected' ? 502 : 200,
    // GDELT allows about one request every five seconds, so let the CDN answer most visitors.
    { 'cache-control': ok ? 'public, s-maxage=1800, stale-while-revalidate=86400' : 'public, s-maxage=60' },
  );
}
