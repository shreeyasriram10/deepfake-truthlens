import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import { footerLinks, navLinks } from '@/lib/data';
import { LESSONS } from '@/lib/lessons';
import { store, useLive } from '@/lib/store';
import { SHORT_LABEL } from '@/components/common/ui';

export const openPalette = () => dispatchEvent(new Event('open-palette'));
const pages = [...new Map([...navLinks, ...footerLinks.flatMap((f) => f.links)].map((l) => [l.href, l])).values()];
const item = 'flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm data-[selected=true]:bg-brand-soft';
const group = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground';

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const go = useNavigate();
  const { data } = useLive(async () => ({ analyses: await store.analyses(), cases: await store.investigations() }));
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const show = () => setOpen(true);
    addEventListener('keydown', key);
    addEventListener('open-palette', show);
    return () => {
      removeEventListener('keydown', key);
      removeEventListener('open-palette', show);
    };
  }, []);
  const to = (href: string) => () => {
    setOpen(false);
    go(href);
  };
  return (
    <Command.Dialog open={open} onOpenChange={setOpen} label="Search TruthLens" overlayClassName="fixed inset-0 z-[110] bg-foreground/40" contentClassName="surface-raised fixed left-1/2 top-[12vh] z-[120] w-[min(92vw,640px)] -translate-x-1/2 overflow-hidden rounded-2xl shadow-2xl">
      <Command.Input placeholder="Search files, hashes, cases, lessons and pages" className="w-full border-b border-border bg-transparent px-5 py-4 text-base outline-none placeholder:text-muted-foreground" />
      <Command.List data-lenis-prevent className="max-h-[56vh] overflow-y-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted-foreground">Nothing matches that search.</Command.Empty>
        {!!data?.analyses.length && (
          <Command.Group heading="Results" className={group}>
            {data.analyses.slice(0, 200).map((a) => (
              <Command.Item key={a.id} value={`${a.file.name} ${a.file.sha256} ${a.id}`} onSelect={to(`/results/${a.id}`)} className={item}>
                <span className="truncate">{a.file.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{SHORT_LABEL[a.classification]}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
        {!!data?.cases.length && (
          <Command.Group heading="Investigations" className={group}>
            {data.cases.map((c) => (
              <Command.Item key={c.id} value={`${c.ref} ${c.title} ${c.tags.join(' ')} ${c.id}`} onSelect={to(`/investigations/${c.id}`)} className={item}>
                <span className="truncate">{c.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{c.ref}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
        <Command.Group heading="Pages" className={group}>
          {pages.map((l) => (
            <Command.Item key={l.href} value={`page ${l.label}`} onSelect={to(l.href)} className={item}>
              {l.label}
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Lessons" className={group}>
          {LESSONS.map((l) => (
            <Command.Item key={l.id} value={`lesson ${l.title}`} onSelect={to(`/learn/${l.id}`)} className={item}>
              {l.title}
            </Command.Item>
          ))}
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
