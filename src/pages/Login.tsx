import { ArrowRight, FlaskConical, GraduationCap, ShieldCheck, Trophy, User } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Logo, TopControls } from '../components/Layout';
import { Button, Card, NetworkArt } from '../components/ui';
import { CreatorFooter } from '../components/Footer';

export default function Login() {
  const { t } = useI18n();
  const { signIn } = useSession();
  const roles = [
    { r: 'participant' as const, label: t('demoParticipant'), hint: t('demoParticipantHint'), Icon: User, grad: 'from-orange-500 to-red-600' },
    { r: 'professor' as const, label: t('demoProfessor'), hint: t('demoProfessorHint'), Icon: GraduationCap, grad: 'from-stone-700 to-rose-700' },
  ];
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
            <h1 className="text-[30px] font-semibold leading-tight tracking-tight">{t('loginTitle')}</h1>
            <p className="mt-2 text-muted">{t('loginSubtitle')}</p>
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
            <Card className="mt-6 p-5 opacity-80">
              <form onSubmit={(e) => e.preventDefault()} className="space-y-3" aria-describedby="login-note">
                <label className="block text-sm font-medium">{t('email')}
                  <input type="email" disabled autoComplete="username" className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 disabled:opacity-60" />
                </label>
                <label className="block text-sm font-medium">{t('password')}
                  <input type="password" disabled autoComplete="current-password" className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 disabled:opacity-60" />
                </label>
                <Button type="submit" disabled className="w-full">{t('signIn')}</Button>
                <p id="login-note" className="text-xs text-muted">{t('demoLoginNote')}</p>
              </form>
            </Card>
          </div>
        </main>
        <CreatorFooter className="mx-4 mb-6 sm:mx-8" />
      </div>
    </div>
  );
}
