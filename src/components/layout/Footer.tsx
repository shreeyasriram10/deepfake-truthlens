import { Link } from 'react-router-dom';
import { Github, Linkedin, Mail, ScanEye, Globe } from 'lucide-react';
import { navLinks } from '@/lib/data';

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/5 bg-ink-950">
      {/* Aurora glow at top */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[80%] -translate-x-1/2 rounded-full bg-violet-glow/10 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-glow to-violet-glow">
                <ScanEye className="h-5 w-5 text-white" />
              </div>
              <span className="font-display text-lg font-semibold">
                TruthLens<span className="text-gradient"> AI</span>
              </span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
              Real-time AI powered multimedia authenticity platform. Detecting deepfakes
              across images, video, voice, and documents before they fool the world.
            </p>
            <div className="mt-6 flex gap-3">
              {[
                { Icon: Github, label: 'GitHub' },
                { Icon: Linkedin, label: 'LinkedIn' },
                { Icon: Mail, label: 'Email' },
                { Icon: Globe, label: 'Portfolio' },
              ].map(({ Icon, label }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  className="group flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-muted-foreground transition-all hover:border-cyan-glow/40 hover:text-cyan-glow hover:shadow-[0_0_20px_rgba(56,189,248,0.3)]"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">Platform</h4>
            <ul className="mt-4 space-y-2.5">
              {navLinks.slice(0, 5).map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-cyan-glow">{l.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">Resources</h4>
            <ul className="mt-4 space-y-2.5">
              {navLinks.slice(5).map((l) => (
                <li key={l.label}>
                  <Link to={l.href.startsWith('/#') ? '/' : l.href} className="text-sm text-muted-foreground transition-colors hover:text-cyan-glow">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/5 pt-8 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} TruthLens AI. Protecting truth in the AI era.
          </p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            All systems operational
          </div>
        </div>
      </div>
    </footer>
  );
}
