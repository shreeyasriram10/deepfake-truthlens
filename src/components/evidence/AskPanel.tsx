import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Copy, Download } from 'lucide-react';
import { toast } from 'sonner';
import { GlowButton } from '@/components/common/GlowButton';
import { field, Panel } from '@/components/common/ui';
import { cloud, useUser } from '@/lib/cloud';
import { answer, SUGGESTED } from '@/lib/explain';
import type { Analysis } from '@/lib/forensics/types';
import { download, evidenceOf } from '@/lib/report';
import { cn } from '@/lib/utils';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  via?: 'rules' | 'ai';
}

async function askAi(messages: Msg[], a: Analysis, onText: (t: string) => void) {
  const token = (await cloud!.auth.getSession()).data.session?.access_token;
  const r = await fetch('/api/copilot', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ messages: messages.slice(-12).map(({ role, content }) => ({ role, content: content.slice(0, 4000) })), evidence: { ...evidenceOf(a), segments: a.segments.slice(0, 20) } }),
  });
  if (!r.ok || !r.body) throw new Error((await r.json().catch(() => null))?.error ?? `HTTP ${r.status}`);
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '';
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += value;
    const lines = buf.split('\n');
    buf = lines.pop()!;
    for (const l of lines) {
      if (!l.startsWith('data: ') || l.includes('[DONE]')) continue;
      try {
        text += JSON.parse(l.slice(6)).choices?.[0]?.delta?.content ?? '';
        onText(text);
      } catch {
        /* Keep-alive or partial line. */
      }
    }
  }
  if (!text) throw new Error('The AI returned an empty answer.');
}

export function AskPanel({ analysis }: { analysis: Analysis }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiReady, setAiReady] = useState(false);
  const { user } = useUser();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user)
      fetch('/api/health')
        .then((r) => r.json())
        .then((j) => setAiReady(!!j.services?.copilot))
        .catch(() => setAiReady(false));
    else setAiReady(false);
  }, [user]);
  useEffect(() => setMsgs([]), [analysis.id]);

  async function ask(text: string) {
    if (!text.trim() || busy) return;
    setQ('');
    const next: Msg[] = [...msgs, { role: 'user', content: text.trim() }];
    setMsgs(next);
    if (aiReady) {
      setBusy(true);
      try {
        await askAi(next, analysis, (t) => setMsgs([...next, { role: 'assistant', content: t, via: 'ai' }]));
      } catch (e) {
        toast.error(`AI answer failed: ${e instanceof Error ? e.message : e}. Showing the built-in answer.`);
        setMsgs([...next, { role: 'assistant', content: answer(text, analysis), via: 'rules' }]);
      }
      setBusy(false);
    } else setMsgs([...next, { role: 'assistant', content: answer(text, analysis), via: 'rules' }]);
    setTimeout(() => end.current?.scrollIntoView({ block: 'nearest' }), 50);
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(q);
  };

  return (
    <Panel
      title="Ask about this result"
      aside={
        msgs.length > 0 && (
          <button type="button" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-cyan-glow" onClick={() => download('truthlens-conversation.txt', msgs.map((m) => `${m.role === 'user' ? 'You' : 'TruthLens'}: ${m.content}`).join('\n\n'), 'text/plain')}>
            <Download className="h-4 w-4" /> Save conversation
          </button>
        )
      }
    >
      <p className="mb-4 text-sm text-muted-foreground">{aiReady ? 'Answers come from an AI model that receives this file’s findings, never the media itself. It can make mistakes.' : 'Answers are built from this file’s saved evidence by fixed rules. This is not an AI chat.'}</p>
      {msgs.length > 0 && (
        <div data-lenis-prevent aria-live="polite" className="mb-4 max-h-96 space-y-3 overflow-y-auto">
          {msgs.map((m, i) => (
            <div key={i} className={cn('w-fit max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed', m.role === 'user' ? 'ml-auto bg-sky-600/40' : 'bg-white/5')}>
              <p className="whitespace-pre-wrap break-words">{m.content}</p>
              {m.role === 'assistant' && (
                <button type="button" aria-label="Copy answer" className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-cyan-glow" onClick={() => navigator.clipboard.writeText(m.content).then(() => toast.success('Copied'), () => toast.error('Your browser blocked copying'))}>
                  <Copy className="h-3 w-3" /> Copy
                </button>
              )}
            </div>
          ))}
          <div ref={end} />
        </div>
      )}
      <div className="mb-3 flex flex-wrap gap-2">
        {SUGGESTED.map((s) => (
          <button key={s} type="button" disabled={busy} onClick={() => ask(s)} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-muted-foreground hover:border-cyan-glow/50 hover:text-foreground">
            {s}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={1000} aria-label="Your question" placeholder="Ask about the evidence" className={field} />
        <GlowButton type="submit" disabled={busy || !q.trim()}>
          Ask
        </GlowButton>
      </form>
    </Panel>
  );
}
