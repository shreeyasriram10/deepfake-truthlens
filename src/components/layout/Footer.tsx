import { Link } from 'react-router-dom';
import { Github, Linkedin, ScanEye } from 'lucide-react';
import { footerLinks } from '@/lib/data';

const social = [
  { Icon: Github, label: 'GitHub', href: 'https://github.com/shreeyasriram10/deepfake-truthlens' },
  { Icon: Linkedin, label: 'LinkedIn', href: 'https://www.linkedin.com/in/shreeya010' },
];

export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-ink-950">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-5">
        <div className="md:col-span-2">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-glow to-violet-glow">
              <ScanEye className="h-5 w-5 text-white" aria-hidden />
            </span>
            <span className="font-display text-lg font-semibold">TruthLens AI</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">Checks images, video and audio for signs of manipulation, inside your browser. Built by Shreeya S.</p>
          <div className="mt-5 flex gap-3">
            {social.map(({ Icon, label, href }) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-muted-foreground transition-colors hover:border-cyan-glow/40 hover:text-cyan-glow">
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
        {footerLinks.map((g) => (
          <div key={g.title}>
            <h2 className="font-display text-sm font-semibold">{g.title}</h2>
            <ul className="mt-4 space-y-2.5">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link to={l.href} className="text-sm text-muted-foreground hover:text-cyan-glow">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mx-auto max-w-7xl border-t border-white/5 px-6 py-6 text-xs text-muted-foreground">Results are automated opinions, not proof. Never rely on them alone for a legal, medical or financial decision.</p>
    </footer>
  );
}
