import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { GlowButton } from '@/components/common/GlowButton';
import { field, Notice, Page, Panel } from '@/components/common/ui';
import { cloud, deleteCloudCopy, syncNow, useUser } from '@/lib/cloud';
import { download } from '@/lib/report';
import { store, useLive } from '@/lib/store';

type Mode = 'in' | 'up' | 'reset';

function SignIn() {
  const [mode, setMode] = useState<Mode>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    const back = { redirectTo: `${location.origin}/account` };
    try {
      if (mode === 'reset') {
        const { error } = await cloud!.auth.resetPasswordForEmail(email, back);
        if (error) throw error;
        setNote({ tone: 'info', text: 'If that address has an account, a reset link is on its way.' });
      } else if (mode === 'up') {
        const { data, error } = await cloud!.auth.signUp({ email, password: pw, options: { emailRedirectTo: back.redirectTo } });
        if (error) throw error;
        if (!data.session) setNote({ tone: 'info', text: 'Check your email and open the link to confirm your address.' });
      } else {
        const { error } = await cloud!.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
      }
      setPw('');
    } catch (err) {
      setNote({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    }
    setBusy(false);
  }
  const label = { in: 'Sign in', up: 'Create account', reset: 'Send reset link' }[mode];
  return (
    <Panel title={{ in: 'Sign in', up: 'Create an account', reset: 'Reset your password' }[mode]}>
      <form onSubmit={submit} className="space-y-3">
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" className={field} />
        {mode !== 'reset' && <input type="password" required minLength={mode === 'up' ? 10 : 1} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} placeholder={mode === 'up' ? 'Password, 10 characters or more' : 'Password'} aria-label="Password" className={field} />}
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
        <GlowButton type="submit" disabled={busy}>
          {busy ? 'Please wait' : label}
        </GlowButton>
      </form>
      <div className="mt-4 flex flex-wrap gap-4 text-sm text-cyan-glow">
        {(['in', 'up', 'reset'] as Mode[])
          .filter((m) => m !== mode)
          .map((m) => (
            <button
              key={m}
              type="button"
              className="hover:underline"
              onClick={() => {
                setMode(m);
                setNote(null);
              }}
            >
              {{ in: 'Sign in', up: 'Create an account', reset: 'Forgot your password?' }[m]}
            </button>
          ))}
      </div>
    </Panel>
  );
}

function SignedIn({ email, recovering }: { email: string; recovering: boolean }) {
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState(false);
  const run = async (f: () => Promise<string>) => {
    setBusy(true);
    try {
      toast.success(await f());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  };
  return (
    <Panel title="Account">
      <p className="break-words text-sm">Signed in as {email}</p>
      {recovering && <Notice className="mt-4">Choose a new password to finish resetting it.</Notice>}
      <form
        className="mt-4 flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const { error } = await cloud!.auth.updateUser({ password: pw });
            if (error) throw error;
            setPw('');
            return 'Password changed';
          });
        }}
      >
        <input type="password" required minLength={10} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" aria-label="New password" className={`${field} min-w-0 flex-1 basis-48`} />
        <GlowButton type="submit" size="sm" variant="outline" disabled={busy}>
          Change password
        </GlowButton>
      </form>
      <h3 className="mt-6 font-medium">Cloud backup</h3>
      <p className="mt-1 text-sm text-muted-foreground">Copies findings and investigations to your account, so you can open them on another device. File names, hashes and metadata are included. Media and thumbnails never are.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <GlowButton size="sm" disabled={busy} onClick={() => run(async () => `Backed up. Your account holds ${(await syncNow()).analyses} results.`)}>
          {busy ? 'Working' : 'Back up now'}
        </GlowButton>
        <GlowButton size="sm" variant="danger" disabled={busy} onBlur={() => setConfirm(false)} onClick={() => (confirm ? run(async () => (await deleteCloudCopy(), 'The cloud copy was deleted')) : setConfirm(true))}>
          {confirm ? 'Delete it for good?' : 'Delete the cloud copy'}
        </GlowButton>
        <GlowButton size="sm" variant="ghost" disabled={busy} onClick={() => run(async () => (await cloud!.auth.signOut(), 'Signed out'))}>
          Sign out
        </GlowButton>
      </div>
    </Panel>
  );
}

export function AccountPage() {
  const { user, ready, recovering } = useUser();
  const { data: s } = useLive(() => store.settings());
  const [confirm, setConfirm] = useState(false);
  const toggle = (k: 'runModels' | 'keepOriginals' | 'highContrast', title: string, text: string) => (
    <label className="flex items-start gap-3 text-sm">
      <input type="checkbox" className="mt-1 accent-cyan-400" checked={s?.[k] ?? false} onChange={(e) => store.saveSettings({ [k]: e.target.checked })} />
      <span>
        {title}
        <span className="block text-muted-foreground">{text}</span>
      </span>
    </label>
  );
  return (
    <Page narrow title="Account and settings">
      <div className="space-y-6">
        {!cloud ? (
          <Panel title="Account">
            <p className="text-sm leading-relaxed text-muted-foreground">Accounts are not set up on this server yet. You do not need one: analysis, investigations, comparison and reports all work, and everything stays in this browser.</p>
          </Panel>
        ) : !ready ? (
          <p role="status">Loading</p>
        ) : user ? (
          <SignedIn email={user.email ?? 'your account'} recovering={recovering} />
        ) : (
          <SignIn />
        )}
        <Panel title="Settings">
          <div className="space-y-5">
            {toggle('runModels', 'Run AI detectors', 'Turn this off on a slow connection. File, metadata and pixel checks still run.')}
            {toggle('keepOriginals', 'Keep a copy of analysed files', 'Stored in this browser only, for files under 50 MB.')}
            {toggle('highContrast', 'High contrast', 'Brighter text and solid panels.')}
            <label className="block text-sm">
              Delete results automatically
              <select className={`${field} mt-1`} value={s?.retentionDays ?? 0} onChange={(e) => store.saveSettings({ retentionDays: +e.target.value })}>
                <option value={0}>Never</option>
                <option value={7}>After 7 days</option>
                <option value={30}>After 30 days</option>
                <option value={90}>After 90 days</option>
              </select>
            </label>
          </div>
        </Panel>
        <Panel title="Your data in this browser">
          <div className="flex flex-wrap gap-2">
            <GlowButton
              size="sm"
              variant="outline"
              onClick={async () => download('truthlens-data.json', JSON.stringify({ exportedAt: new Date().toISOString(), analyses: await store.analyses(), investigations: await store.investigations(), events: await store.events(), settings: s }, null, 2))}
            >
              Download everything
            </GlowButton>
            <GlowButton size="sm" variant="danger" onBlur={() => setConfirm(false)} onClick={() => (confirm ? store.wipe().then(() => toast.success('All local data was deleted')) : setConfirm(true))}>
              {confirm ? 'Delete it all for good?' : 'Delete all local data'}
            </GlowButton>
          </div>
        </Panel>
      </div>
    </Page>
  );
}
