import { useState, type FormEvent, type ReactNode } from 'react';
import { COURSE_SHORT, courses } from '../data/courses';
import { ArrowRight, FlaskConical, GraduationCap, Loader2, ShieldCheck, Trophy, User } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { DEMO, useSession } from '../lib/session';
import { authMessage, useAuth } from '../lib/auth';
import { Logo, TopControls } from '../components/Layout';
import { Button, Card, NetworkArt } from '../components/ui';
import { CreatorFooter } from '../components/Footer';

export default function Login({ children }: { children?: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#171412] p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-orange-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 h-[30rem] w-[30rem] rounded-full bg-rose-700/30 blur-3xl" />
        <div className="grid-pattern pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(circle_at_center,black,transparent_75%)]" />
        <div className="relative [&_a]:text-white"><Logo /></div>
        <div className="relative my-auto">
          <NetworkArt className="mb-6 w-full max-w-md text-orange-300" />
          <h2 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">{t('loginHeroTitle')}</h2>
          <p className="mt-3 max-w-md text-white/70">{t('loginHeroText')}</p>
          <ul className="mt-8 grid max-w-md gap-3 text-sm">
            {[[ShieldCheck, t('loginF1')], [FlaskConical, t('loginF2')], [Trophy, t('loginF3')]].map(([I, x], i) => {
              const Icon = I as typeof ShieldCheck;
              return <li key={i} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur"><Icon size={18} className="text-orange-300" /> {x as string}</li>;
            })}
          </ul>
        </div>
        <div className="relative text-xs text-white/50">UM6P · Cyber Defense Operations</div>
      </aside>
      <div className="flex flex-col">
        <header className="flex h-16 items-center justify-between px-4 sm:px-8"><span className="lg:invisible"><Logo /></span><TopControls /></header>
        <main className="grid flex-1 place-items-center px-4 pb-12">
          <div className="w-full max-w-md animate-fade-up">
            {children ?? (DEMO ? <DemoChooser /> : <AuthForms />)}
          </div>
        </main>
        <CreatorFooter className="mx-4 mb-6 sm:mx-8" />
      </div>
    </div>
  );
}

const input = 'mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2';

/** Local preview builds only: pick a role without an account. */
function DemoChooser() {
  const { t } = useI18n();
  const { signIn } = useSession();
  const roles = [
    { r: 'participant' as const, label: t('demoParticipant'), hint: t('demoParticipantHint'), Icon: User, grad: 'from-orange-500 to-red-600' },
    { r: 'professor' as const, label: t('demoProfessor'), hint: t('demoProfessorHint'), Icon: GraduationCap, grad: 'from-stone-700 to-rose-700' },
  ];
  return (
    <>
      <h1 className="text-[30px] font-semibold leading-tight tracking-tight">{t('loginTitle')}</h1>
      <div className="mt-6 text-sm font-semibold">{t('demoChoose')}</div>
      <div className="mt-3 grid gap-3">
        {roles.map(({ r, label, hint, Icon, grad }) => (
          <button key={r} onClick={() => signIn(r)} className="card-hover group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-soft">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${grad} text-white`}><Icon size={22} /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span><span className="block text-sm text-muted">{hint}</span></span>
            <ArrowRight size={18} className="text-muted transition group-hover:translate-x-1 group-hover:text-accent" />
          </button>
        ))}
      </div>
    </>
  );
}

type Mode = 'signin' | 'register' | 'reset';

function AuthForms() {
  const { t, pick, lang } = useI18n();
  const a = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [f, setF] = useState({ name: '', organisation: '', email: '', password: '', confirm: '' });
  const [wanted, setWanted] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const go = (m: Mode) => { setMode(m); setErr(''); setInfo(''); };

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setInfo('');
    if (mode === 'register') {
      if (f.name.trim().length < 2) return setErr(pick({ en: 'Enter your full name.', fr: 'Saisissez votre nom complet.' }));
      if (f.password.length < 8) return setErr(authMessage('auth/weak-password', lang));
      if (f.password !== f.confirm) return setErr(pick({ en: 'The two passwords do not match.', fr: 'Les deux mots de passe ne correspondent pas.' }));
    }
    setBusy(true);
    try {
      if (mode === 'signin') await a.signIn(f.email, f.password);
      else if (mode === 'register') await a.register(f.name, f.organisation, f.email, f.password, wanted);
      else { await a.resetPassword(f.email); setInfo(pick({ en: 'If an account exists for this address, a reset link is on its way. Check your inbox and spam folder.', fr: 'Si un compte existe pour cette adresse, un lien de réinitialisation est en route. Vérifiez votre boîte de réception et vos spams.' })); }
    } catch (x) { setErr(authMessage((x as { code?: string }).code ?? String(x), lang)); }
    setBusy(false);
  };

  const title = mode === 'signin' ? t('loginTitle') : mode === 'register' ? pick({ en: 'Create your account', fr: 'Créer votre compte' }) : pick({ en: 'Reset your password', fr: 'Réinitialiser votre mot de passe' });
  return (
    <>
      <h1 className="text-[30px] font-semibold leading-tight tracking-tight">{title}</h1>
      <p className="mt-2 text-muted">{mode === 'register'
        ? pick({ en: 'Your account is checked by the professor before you can use the platform.', fr: 'Votre compte est vérifié par le professeur avant que vous puissiez utiliser la plateforme.' })
        : t('loginSubtitle')}</p>
      <Card className="mt-6 p-5">
        <form onSubmit={submit} className="space-y-3" noValidate>
          {mode === 'register' && <>
            <label className="block text-sm font-medium">{pick({ en: 'Full name', fr: 'Nom complet' })}<input required value={f.name} onChange={set('name')} autoComplete="name" className={input} /></label>
            <label className="block text-sm font-medium">{pick({ en: 'Organisation', fr: 'Organisation' })} <span className="font-normal text-muted">({pick({ en: 'optional', fr: 'facultatif' })})</span><input value={f.organisation} onChange={set('organisation')} autoComplete="organization" className={input} /></label>
            <fieldset className="text-sm" data-wanted>
              <legend className="font-medium">{pick({ en: 'Course(s) you want to follow', fr: 'Cours que vous souhaitez suivre' })} <span className="font-normal text-muted">({pick({ en: 'optional', fr: 'facultatif' })})</span></legend>
              <div className="mt-1 space-y-1">{courses.map((c) => (
                <label key={c.id} className="flex cursor-pointer items-start gap-2"><input type="checkbox" className="mt-1 accent-[rgb(var(--accent))]" checked={wanted.includes(c.id)} onChange={(e) => setWanted(e.target.checked ? [...wanted, c.id] : wanted.filter((x) => x !== c.id))} /><span>{pick(COURSE_SHORT[c.id] ?? c.title)}</span></label>))}</div>
            </fieldset>
          </>}
          <label className="block text-sm font-medium">{t('email')}<input type="email" required value={f.email} onChange={set('email')} autoComplete={mode === 'register' ? 'email' : 'username'} className={input} /></label>
          {mode !== 'reset' && <label className="block text-sm font-medium">{t('password')}<input type="password" required value={f.password} onChange={set('password')} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} className={input} /></label>}
          {mode === 'register' && <label className="block text-sm font-medium">{pick({ en: 'Confirm the password', fr: 'Confirmez le mot de passe' })}<input type="password" required value={f.confirm} onChange={set('confirm')} autoComplete="new-password" className={input} /></label>}
          {err && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">{err}</p>}
          {info && <p role="status" className="rounded-lg bg-ok-soft px-3 py-2 text-sm text-ok">{info}</p>}
          <Button type="submit" disabled={busy} className="w-full">{busy && <Loader2 size={16} className="animate-spin" />}
            {mode === 'signin' ? t('signIn') : mode === 'register' ? pick({ en: 'Create my account', fr: 'Créer mon compte' }) : pick({ en: 'Send the reset link', fr: 'Envoyer le lien' })}</Button>
        </form>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
          {mode === 'signin' ? <>
            <button onClick={() => go('register')} className="font-semibold text-accent hover:underline">{pick({ en: 'Create an account', fr: 'Créer un compte' })}</button>
            <button onClick={() => go('reset')} className="text-muted hover:text-ink">{pick({ en: 'Forgot your password?', fr: 'Mot de passe oublié ?' })}</button>
          </> : <button onClick={() => go('signin')} className="font-semibold text-accent hover:underline">← {pick({ en: 'Back to sign in', fr: 'Retour à la connexion' })}</button>}
        </div>
      </Card>
    </>
  );
}
