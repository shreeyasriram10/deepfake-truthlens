import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CircleCheck } from 'lucide-react';
import { GlowButton } from '@/components/common/GlowButton';
import { Empty, Notice, Page, Panel } from '@/components/common/ui';
import { LESSONS } from '@/lib/lessons';
import { store, useLive } from '@/lib/store';
import { cn } from '@/lib/utils';

export function LearnPage() {
  const { data: done = {} } = useLive(() => store.lessons());
  const n = LESSONS.filter((l) => done[l.id] !== undefined).length;
  return (
    <Page title="Learn to spot manipulated media" intro="Short lessons with a quick check at the end of each one. Your progress is saved in this browser.">
      <div className="mb-8">
        <div className="flex justify-between text-sm">
          <span>
            {n} of {LESSONS.length} lessons finished
          </span>
          {n === LESSONS.length && <span className="text-emerald-300">All lessons complete</span>}
        </div>
        <div className="mt-2 h-2 rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-cyan-glow to-violet-glow transition-all" style={{ width: `${(n / LESSONS.length) * 100}%` }} />
        </div>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {LESSONS.map((l) => (
          <li key={l.id}>
            <Link to={`/learn/${l.id}`} className="glass flex h-full items-center justify-between gap-4 rounded-2xl p-5 transition-colors hover:border-cyan-glow/40">
              <span>
                <span className="block font-display text-lg font-semibold">{l.title}</span>
                <span className="text-sm text-muted-foreground">
                  {l.level}, {l.minutes} minutes
                </span>
              </span>
              {done[l.id] !== undefined && (
                <span className="flex shrink-0 items-center gap-1.5 text-sm text-emerald-300">
                  <CircleCheck className="h-5 w-5" aria-hidden /> {done[l.id]} of {l.quiz.length}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}

export function LessonPage() {
  const { id } = useParams();
  const i = LESSONS.findIndex((l) => l.id === id);
  if (i < 0)
    return (
      <Page title="Lesson not found">
        <Empty title="There is no lesson here" action={<GlowButton asChild><Link to="/learn">All lessons</Link></GlowButton>}>
          The address may be mistyped.
        </Empty>
      </Page>
    );
  // The key resets the quiz when moving straight to the next lesson.
  return <LessonView key={id} index={i} />;
}

function LessonView({ index }: { index: number }) {
  const l = LESSONS[index];
  const next = LESSONS[index + 1];
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const score = l.quiz.filter((q, i) => picked[i] === q.correct).length;
  return (
    <Page narrow title={l.title} intro={`${l.level}, ${l.minutes} minutes`} back={{ to: '/learn', label: 'Learn' }}>
      <div className="space-y-8">
        {l.body.map((b) => (
          <section key={b.h}>
            <h2 className="font-display text-xl font-semibold">{b.h}</h2>
            <p className="mt-2 max-w-prose leading-relaxed text-slate-300">{b.p}</p>
          </section>
        ))}
        <Panel title="Check yourself">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setChecked(true);
              store.saveLesson(l.id, score);
            }}
          >
            {l.quiz.map((q, i) => (
              <fieldset key={q.q} disabled={checked} className="mb-6">
                <legend className="mb-2 font-medium">{q.q}</legend>
                {q.options.map((o, k) => (
                  <label key={o} className={cn('mb-2 flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm', checked && k === q.correct ? 'border-emerald-400/60 bg-emerald-500/10' : checked && picked[i] === k ? 'border-red-400/60 bg-red-500/10' : 'border-white/10 hover:border-white/30')}>
                    <input type="radio" required name={`q${i}`} checked={picked[i] === k} onChange={() => setPicked({ ...picked, [i]: k })} className="mt-0.5 accent-cyan-400" />
                    {o}
                  </label>
                ))}
                {checked && (
                  <p className="text-sm text-muted-foreground">
                    {picked[i] === q.correct ? 'Correct. ' : 'Not quite. '}
                    {q.why}
                  </p>
                )}
              </fieldset>
            ))}
            {checked ? (
              <div className="space-y-4">
                <Notice>
                  You got {score} of {l.quiz.length}.
                </Notice>
                <div className="flex flex-wrap gap-3">
                  <GlowButton
                    variant="outline"
                    onClick={() => {
                      setChecked(false);
                      setPicked({});
                    }}
                  >
                    Try again
                  </GlowButton>
                  <GlowButton asChild>
                    <Link to={next ? `/learn/${next.id}` : '/learn'}>{next ? `Next: ${next.title}` : 'Back to all lessons'}</Link>
                  </GlowButton>
                </div>
              </div>
            ) : (
              <GlowButton type="submit">Check answers</GlowButton>
            )}
          </form>
        </Panel>
      </div>
    </Page>
  );
}
