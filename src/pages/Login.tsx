import { GraduationCap, User } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { Logo, TopControls } from '../components/Layout';
import { Button, Card } from '../components/ui';

export default function Login() {
  const { t } = useI18n();
  const { signIn } = useSession();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8"><Logo /><TopControls /></header>
      <main className="grid flex-1 place-items-center px-4 pb-12">
        <div className="w-full max-w-md">
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">{t('loginTitle')}</h1>
          <p className="mt-2 text-muted">{t('loginSubtitle')}</p>
          <Card className="mt-6 p-5">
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
          <div className="mt-6 text-sm font-semibold">{t('demoChoose')}</div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button onClick={() => signIn('participant')} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-left hover:border-accent">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"><User size={20} /></span>
              <span className="text-sm font-semibold">{t('demoParticipant')}</span>
            </button>
            <button onClick={() => signIn('professor')} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-left hover:border-accent">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"><GraduationCap size={20} /></span>
              <span className="text-sm font-semibold">{t('demoProfessor')}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
