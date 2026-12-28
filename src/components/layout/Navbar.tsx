import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CircleUser, Menu, ScanEye, Search, X } from 'lucide-react';
import { navLinks } from '@/lib/data';
import { store, useLive } from '@/lib/store';
import { cn } from '@/lib/utils';
import { when } from '@/components/common/ui';
import { openPalette } from './CommandPalette';

const icon = 'relative flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground';

function Notifications() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { data: events = [] } = useLive(() => store.events());
  const unread = events.filter((e) => !e.read).length;
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener('pointerdown', away);
    addEventListener('keydown', away);
    return () => {
      removeEventListener('pointerdown', away);
      removeEventListener('keydown', away);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" className={icon} aria-expanded={open} aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} onClick={() => setOpen(!open)}>
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-cyan-neon px-1 text-[10px] font-bold text-black">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="glass-strong fixed right-4 top-16 z-50 w-[min(92vw,360px)] rounded-2xl p-2 shadow-2xl">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="font-medium">Activity</span>
            {unread > 0 && (
              <button type="button" className="text-sm text-cyan-glow hover:underline" onClick={() => store.markRead()}>
                Mark all read
              </button>
            )}
          </div>
          <ul data-lenis-prevent className="max-h-80 overflow-y-auto">
            {events.slice(0, 30).map((e) => {
              const href = e.type === 'deletion' ? null : e.analysisId ? `/results/${e.analysisId}` : e.investigationId ? `/investigations/${e.investigationId}` : null;
              const body = (
                <>
                  <span className={cn('block break-words text-sm', !e.read && 'font-medium text-foreground', e.failed && 'text-red-300')}>{e.text}</span>
                  <span className="text-xs text-muted-foreground">{when(e.at)}</span>
                </>
              );
              return (
                <li key={e.id}>
                  {href ? (
                    <Link to={href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-muted-foreground hover:bg-white/5">
                      {body}
                    </Link>
                  ) : (
                    <div className="px-3 py-2 text-muted-foreground">{body}</div>
                  )}
                </li>
              );
            })}
            {!events.length && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Finished and failed analyses will show up here.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    const on = () => setScrolled(scrollY > 24);
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="fixed left-0 top-0 z-50 w-full">
      <div className={cn('transition-colors duration-500', scrolled || open ? 'glass-strong border-x-0 border-t-0' : 'border-b border-transparent')}>
        <nav aria-label="Main" className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-glow to-violet-glow">
              <ScanEye className="h-5 w-5 text-white" aria-hidden />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">
              TruthLens<span className="text-gradient"> AI</span>
            </span>
          </Link>
          <div className="hidden items-center lg:flex">
            {navLinks.map((l) => (
              <NavLink key={l.href} to={l.href} className={({ isActive }) => cn('rounded-full px-3.5 py-2 text-sm transition-colors hover:text-foreground', isActive ? 'bg-white/10 text-foreground' : 'text-muted-foreground')}>
                {l.label}
              </NavLink>
            ))}
          </div>
          <div className="flex items-center">
            <button type="button" className={icon} onClick={openPalette} aria-label="Search (Ctrl or Command + K)">
              <Search className="h-5 w-5" />
            </button>
            <Notifications />
            <Link to="/account" className={cn(icon, 'hidden sm:flex')} aria-label="Account and settings">
              <CircleUser className="h-5 w-5" />
            </Link>
            <button type="button" className={cn(icon, 'lg:hidden')} onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="glass-strong overflow-hidden lg:hidden">
            <div className="grid grid-cols-2 gap-1 px-4 py-4">
              {[...navLinks, { label: 'Account', href: '/account' }].map((l) => (
                <NavLink key={l.href} to={l.href} className={({ isActive }) => cn('rounded-lg px-4 py-3 text-sm', isActive ? 'bg-white/10 text-foreground' : 'text-muted-foreground')}>
                  {l.label}
                </NavLink>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
