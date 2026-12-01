import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Award, BarChart3, BookOpen, CalendarDays, ClipboardCheck, Database, FileSpreadsheet, GraduationCap, LayoutDashboard, ListChecks, LogOut, Menu, Moon, RefreshCcw, Settings, Sun, Users, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { modules } from '../data/courses';
import { activitiesOf } from '../data/activities';
import { cx } from './ui';
import type { Dict } from '../lib/strings';

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-accent-ink">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" /><path d="M9 12l2 2 4-4" /></svg>
      </span>
      <span>CDO Academy</span>
    </Link>
  );
}

export function TopControls() {
  const { lang, setLang, t } = useI18n();
  const { theme, toggleTheme } = useSession();
  return (
    <div className="flex items-center gap-1">
      <div className="flex rounded-lg border border-line p-0.5 text-xs font-semibold" role="group" aria-label={t('language')}>
        {(['en', 'fr'] as const).map((l) => (
          <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} className={cx('rounded-md px-2 py-1 uppercase', lang === l ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink')}>{l}</button>
        ))}
      </div>
      <button onClick={toggleTheme} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-ink" aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')} title={theme === 'dark' ? t('themeLight') : t('themeDark')}>
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </div>
  );
}

type NavItem = { to: string; key: keyof Dict; Icon: typeof BookOpen };
const participantNav: NavItem[] = [
  { to: '/', key: 'navDashboard', Icon: LayoutDashboard },
  { to: '/courses', key: 'navCourses', Icon: BookOpen },
  { to: '/course/cdo-5day/programme', key: 'navProgramme', Icon: CalendarDays },
  { to: '/results', key: 'navResults', Icon: ClipboardCheck },
  { to: '/certificate', key: 'navCertificate', Icon: Award },
];
const adminNav: NavItem[] = [
  { to: '/admin', key: 'navAdminDashboard', Icon: LayoutDashboard },
  { to: '/admin/courses', key: 'navAdminCourses', Icon: BookOpen },
  { to: '/admin/activities', key: 'navAdminActivities', Icon: ListChecks },
  { to: '/admin/grading', key: 'navAdminGrading', Icon: GraduationCap },
  { to: '/admin/participants', key: 'navAdminParticipants', Icon: Users },
  { to: '/admin/bank', key: 'navAdminBank', Icon: Database },
  { to: '/admin/analytics', key: 'navAdminAnalytics', Icon: BarChart3 },
  { to: '/admin/cohorts', key: 'navAdminCohorts', Icon: RefreshCcw },
  { to: '/admin/settings', key: 'navAdminSettings', Icon: Settings },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t, pick } = useI18n();
  const { role, statuses } = useSession();
  const nav = role === 'professor' ? adminNav : participantNav;
  return (
    <nav className="flex flex-col gap-6 p-4 text-[15px]" aria-label={t('menu')}>
      <ul className="space-y-0.5">
        {nav.map(({ to, key, Icon }) => (
          <li key={to}>
            <NavLink to={to} end onClick={onNavigate} className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 py-2', isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-raised hover:text-ink')}>
              <Icon size={18} aria-hidden /> {t(key)}
            </NavLink>
          </li>
        ))}
      </ul>
      {role === 'participant' && (
        <div>
          <div className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-muted">{t('courseOutline')}</div>
          <ul className="space-y-0.5">
            {modules.map((m) => {
              const acts = activitiesOf(m.id);
              const done = acts.filter((a) => ['completed', 'corrected', 'submitted', 'under-evaluation'].includes(statuses[a.id])).length;
              return (
                <li key={m.id}>
                  <NavLink to={`/course/cdo-5day/module/${m.id}`} onClick={onNavigate} className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 py-1.5', isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-raised hover:text-ink')}>
                    <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-md font-mono text-[11px] font-semibold', done === acts.length && acts.length ? 'bg-ok-soft text-ok' : 'bg-raised')}>{m.id}</span>
                    <span className="truncate text-sm">{pick(m.title)}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {role === 'professor' && (
        <NavLink to="/" onClick={onNavigate} className="mx-3 flex items-center gap-2 text-sm text-muted hover:text-ink"><FileSpreadsheet size={16} /> Participant view</NavLink>
      )}
    </nav>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { signOut, userName, role } = useSession();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [loc.pathname]);
  return (
    <div className="min-h-screen">
      <div className="bg-ink px-4 py-1.5 text-center text-xs text-bg">{t('demoBanner')}</div>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4">
          <button className="rounded-lg p-2 hover:bg-raised lg:hidden" onClick={() => setOpen(true)} aria-label={t('menu')}><Menu size={20} /></button>
          <Logo />
          {role === 'professor' && <span className="hidden rounded-full bg-raised px-2.5 py-0.5 text-xs font-semibold text-muted sm:inline">{t('adminTitle')}</span>}
          <div className="ml-auto flex items-center gap-2">
            <TopControls />
            <span className="hidden text-sm text-muted md:inline">{userName}</span>
            <button onClick={signOut} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-ink" aria-label={t('signOut')} title={t('signOut')}><LogOut size={18} /></button>
          </div>
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 overflow-y-auto border-r border-line bg-surface lg:block"><Sidebar /></aside>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 left-0 w-[85%] max-w-xs overflow-y-auto bg-surface shadow-xl">
              <div className="flex h-14 items-center justify-between border-b border-line px-4"><Logo /><button onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-raised" aria-label={t('close')}><X size={20} /></button></div>
              <Sidebar onNavigate={() => setOpen(false)} />
            </div>
          </div>
        )}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10"><div className="mx-auto max-w-5xl">{children}</div></main>
      </div>
    </div>
  );
}
