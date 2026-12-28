import { useEffect, useState } from 'react';
import { GlowButton } from '@/components/common/GlowButton';
import { field, Notice, Page, Panel, when } from '@/components/common/ui';
import { cn } from '@/lib/utils';

interface Feed {
  fetchedAt: string;
  newsSource: string | null;
  news: { title: string; url: string; source: string; country: string | null; seenAt: string }[];
  papers: { title: string; url: string; published: string; summary: string; authors: string[] }[];
  errors: { news: string | null; papers: string | null };
}
const TOPICS = [['all', 'All'], ['fraud', 'Fraud and scams'], ['politics', 'Politics'], ['voice', 'Voice cloning'], ['law', 'Law and policy']];

export function IntelPage() {
  const [topic, setTopic] = useState('all');
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('');
  const [shown, setShown] = useState(20);
  useEffect(() => {
    const ctl = new AbortController();
    setFeed(null);
    setError(null);
    setCountry('');
    setShown(20);
    fetch(`/api/intel?topic=${topic}`, { signal: ctl.signal })
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!j?.news) throw new Error(j?.error ?? `The news service did not answer (HTTP ${r.status}).`);
        setFeed(j);
      })
      .catch((e) => e.name !== 'AbortError' && setError(e.message));
    return () => ctl.abort();
  }, [topic, tries]);

  const countries = Object.entries((feed?.news ?? []).reduce<Record<string, number>>((m, n) => (n.country ? { ...m, [n.country]: (m[n.country] ?? 0) + 1 } : m), {})).sort((a, b) => b[1] - a[1]);
  const news = (feed?.news ?? []).filter((n) => (!country || n.country === country) && `${n.title} ${n.source}`.toLowerCase().includes(q.toLowerCase()));
  const most = countries[0]?.[1] ?? 1;

  return (
    <Page title="News and research" intro="Published reporting on deepfakes from the last month, plus the newest detection papers. Headlines are chosen automatically and are not checked by TruthLens.">
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {TOPICS.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={topic === k} onClick={() => setTopic(k)} className={cn('rounded-full px-3.5 py-1.5 text-sm', topic === k ? 'bg-sky-600 text-white' : 'border border-white/15 text-muted-foreground hover:text-foreground')}>
            {l}
          </button>
        ))}
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter headlines" aria-label="Filter headlines" className={cn(field, 'sm:ml-auto sm:w-64')} />
      </div>
      {!feed && !error && <p role="status">Loading headlines</p>}
      {error && (
        <Notice tone="error">
          {error}{' '}
          <button type="button" className="underline" onClick={() => setTries(tries + 1)}>
            Try again
          </button>
        </Notice>
      )}
      {feed && (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Panel title="In the news" aside={<span className="text-sm text-muted-foreground">Updated {when(feed.fetchedAt)}</span>}>
            {feed.errors.news && <Notice tone="warn">The news sources did not respond: {feed.errors.news}. Try again in a minute.</Notice>}
            {feed.newsSource === 'Hacker News' && <p className="mb-3 text-sm text-muted-foreground">The main news source is down, so these are articles shared on Hacker News.</p>}
            <ul className="divide-y divide-white/10">
              {news.slice(0, shown).map((n) => (
                <li key={n.url} className="py-3">
                  <a href={n.url} target="_blank" rel="noreferrer nofollow" className="break-words font-medium hover:text-cyan-glow">
                    {n.title}
                  </a>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {[n.source, n.country, `found ${when(n.seenAt)}`].filter(Boolean).join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
            {!news.length && !feed.errors.news && <p className="text-sm text-muted-foreground">No headlines match.</p>}
            {news.length > shown && (
              <GlowButton size="sm" variant="outline" className="mt-4" onClick={() => setShown(shown + 20)}>
                Show more
              </GlowButton>
            )}
          </Panel>
          <aside className="space-y-6">
            {countries.length > 0 && (
              <Panel title="Where it was published">
                <ul className="space-y-2 text-sm">
                  {countries.slice(0, 10).map(([c, n]) => (
                    <li key={c}>
                      <button type="button" aria-pressed={country === c} onClick={() => setCountry(country === c ? '' : c)} className={cn('w-full text-left', country === c && 'text-cyan-glow')}>
                        <span className="flex justify-between">
                          <span>{c}</span>
                          <span className="tabular-nums">{n}</span>
                        </span>
                        <span className="mt-1 block h-1.5 rounded-full bg-white/10">
                          <span className="block h-full rounded-full bg-cyan-glow" style={{ width: `${(n / most) * 100}%` }} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-muted-foreground">Country of the news outlet, not of the incident.</p>
              </Panel>
            )}
            <Panel title="New research">
              {feed.errors.papers && <Notice tone="warn">arXiv did not respond: {feed.errors.papers}.</Notice>}
              <ul className="space-y-4 text-sm">
                {feed.papers.map((p) => (
                  <li key={p.url}>
                    <a href={p.url} target="_blank" rel="noreferrer" className="font-medium hover:text-cyan-glow">
                      {p.title}
                    </a>
                    <p className="mt-0.5 text-muted-foreground">
                      {p.authors.slice(0, 2).join(', ')}
                      {p.authors.length > 2 ? ' and others' : ''}, {new Date(p.published).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">arXiv papers are preprints and may not be peer reviewed.</p>
            </Panel>
          </aside>
        </div>
      )}
    </Page>
  );
}
