import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, CircleHelp, CircleSlash, TriangleAlert } from 'lucide-react';
import { CLASSIFICATION_LABEL, type Classification } from '@/lib/forensics/types';
import { cn } from '@/lib/utils';
import { Aurora } from './Aurora';

export function Page({ title, intro, actions, back, children, narrow }: { title: ReactNode; intro?: ReactNode; actions?: ReactNode; back?: { to: string; label: string }; children: ReactNode; narrow?: boolean }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-ink-950 pb-24 pt-28">
      <Aurora />
      <div className={cn('relative mx-auto px-4 sm:px-6', narrow ? 'max-w-3xl' : 'max-w-7xl')}>
        {back && (
          <nav aria-label="Breadcrumb" className="mb-4 text-sm">
            <Link to={back.to} className="text-muted-foreground hover:text-cyan-glow">
              {back.label}
            </Link>
            <span className="px-2 text-muted-foreground/50">/</span>
          </nav>
        )}
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 max-w-3xl">
            <h1 className="break-words font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
            {intro && <p className="mt-3 text-base leading-relaxed text-muted-foreground">{intro}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
        {children}
      </div>
    </div>
  );
}

export function Panel({ title, aside, children, className }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('glass min-w-0 rounded-2xl p-5 sm:p-6', className)}>
      {(title || aside) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-display text-lg font-semibold">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export const TONE: Record<Classification, { text: string; bg: string; hex: string; Icon: typeof CircleCheck }> = {
  potentially_manipulated: { text: 'text-red-300', bg: 'bg-red-500/10 border-red-400/30', hex: '#f87171', Icon: TriangleAlert },
  no_manipulation_detected: { text: 'text-emerald-300', bg: 'bg-emerald-500/10 border-emerald-400/30', hex: '#34d399', Icon: CircleCheck },
  inconclusive: { text: 'text-amber-300', bg: 'bg-amber-400/10 border-amber-300/30', hex: '#fbbf24', Icon: CircleHelp },
  unavailable: { text: 'text-slate-300', bg: 'bg-slate-500/10 border-slate-400/30', hex: '#94a3b8', Icon: CircleSlash },
};

export const SHORT_LABEL: Record<Classification, string> = { ...CLASSIFICATION_LABEL, no_manipulation_detected: 'Nothing detected', unavailable: 'Unavailable' };

export function ResultPill({ value }: { value: Classification }) {
  const { text, bg, Icon } = TONE[value];
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium', text, bg)}>
      <Icon className="h-3.5 w-3.5" aria-hidden /> {SHORT_LABEL[value]}
    </span>
  );
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="glass rounded-2xl px-6 py-14 text-center">
      <p className="font-display text-xl font-semibold">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{children}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function Notice({ tone = 'info', children, className }: { tone?: 'info' | 'warn' | 'error'; children: ReactNode; className?: string }) {
  const c = { info: 'border-cyan-glow/25 bg-cyan-glow/5', warn: 'border-amber-300/30 bg-amber-400/10', error: 'border-red-400/30 bg-red-500/10' }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : undefined} className={cn('rounded-xl border px-4 py-3 text-sm leading-relaxed', c, className)}>
      {children}
    </div>
  );
}

export const field = 'w-full rounded-xl border border-white/15 bg-ink-950/60 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-cyan-glow/60 focus:outline-none';

export const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
