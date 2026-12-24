import { courseNow } from '../lib/space';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { MessagesSquare, LifeBuoy, CalendarRange, Megaphone, Trophy, History, MessageSquareHeart, ClipboardList, Radio, CheckCircle2, Award, BarChart3, BookOpen, CalendarDays, ClipboardCheck, Database, DatabaseBackup, FileSpreadsheet, GraduationCap, LayoutDashboard, ListChecks, LogOut, Menu, Moon, RefreshCcw, Settings, Sun, Timer, UserCheck, Users, UserPlus, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { DEMO, useSession } from '../lib/session';
import { courseLabel, modules } from '../data/courses';
import { useCourse } from '../lib/course';
import { activitiesOf } from '../data/activities';
import { PartTile, cx } from './ui';
import type { Dict } from '../lib/strings';
import { CreatorFooter } from './Footer';
import { usePendingCount } from '../pages/admin/Registrations';
import type { MenuId } from '../lib/data';
import { useSurveyOpen } from '../pages/Survey';
import { NotificationBell } from './Notifications';
import { ChatDock, useUnreadChats } from '../pages/Messages';
import { PersonPanelHost } from '../pages/admin/PersonPanel';
import { QuickSearch, initDense } from './QuickSearch';
initDense();
import { PulseCount, useAnnouncementState } from '../pages/Community';
import { saveDirectory } from '../lib/chat';
import { useAuth } from '../lib/auth';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white shadow-[0_6px_16px_-6px_rgb(var(--accent)/.8)]">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" /><path d="M9 12l2 2 4-4" /></svg>
      </span>
      <span className={cx('whitespace-nowrap text-[17px]', compact && 'max-[420px]:sr-only')}>CDO</span>
    </Link>
  );
}

export function TopControls() {
  const { lang, setLang, t } = useI18n();
  const { theme, toggleTheme } = useSession();
  return (
    <div className="flex items-center gap-1">
      <div className="flex rounded-full border border-line bg-surface p-0.5 text-xs font-semibold" role="group" aria-label={t('language')}>
        {(['en', 'fr'] as const).map((l) => (
          <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} className={cx('rounded-full px-2.5 py-1 uppercase transition', lang === l ? 'bg-brand text-white shadow-sm' : 'text-muted hover:text-ink')}>{l}</button>
        ))}
      </div>
      <button onClick={toggleTheme} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-ink" aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')} title={theme === 'dark' ? t('themeLight') : t('themeDark')}>
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </div>
  );
}

type NavItem = { to: string; key: keyof Dict; Icon: typeof BookOpen; menu?: MenuId; survey?: boolean };
const participantNav: NavItem[] = [
  { to: '/', key: 'navDashboard', Icon: LayoutDashboard },
  { to: '/courses', key: 'navCourses', Icon: BookOpen , menu: 'courses' },
  { to: '/activities', key: 'navActivities', Icon: ListChecks , menu: 'activities' },
  { to: '/course/mine/programme', key: 'navProgramme', Icon: CalendarDays , menu: 'programme' },
  { to: '/exam', key: 'navExam', Icon: Timer , menu: 'exam' },
  { to: '/results', key: 'navResults', Icon: ClipboardCheck , menu: 'results' },
  { to: '/certificate', key: 'navCertificate', Icon: Award , menu: 'certificate' },
  { to: '/messages', key: 'navMessages', Icon: MessagesSquare, menu: 'messages' },
  { to: '/announcements', key: 'navAnnouncements', Icon: Megaphone, menu: 'announcements' },
  { to: '/calendar', key: 'navCalendar', Icon: CalendarRange, menu: 'calendar' },
  { to: '/badges', key: 'navBadges', Icon: Trophy, menu: 'badges' },
  { to: '/help', key: 'navHelp', Icon: LifeBuoy, menu: 'help' },
  { to: '/survey', key: 'navSurvey', Icon: MessageSquareHeart, menu: 'survey', survey: true },
];
const adminNav: NavItem[] = [
  { to: '/admin', key: 'navAdminDashboard', Icon: LayoutDashboard },
  { to: '/admin/courses', key: 'navAdminCourses', Icon: BookOpen },
  { to: '/admin/activities', key: 'navAdminActivities', Icon: ListChecks },
  { to: '/admin/live', key: 'navAdminLive', Icon: Radio },
  { to: '/messages', key: 'navMessages', Icon: MessagesSquare },
  { to: '/admin/announcements', key: 'navAnnouncements', Icon: Megaphone },
  { to: '/admin/calendar', key: 'navCalendar', Icon: CalendarRange },
  { to: '/admin/attendance', key: 'navAdminAttendance', Icon: ClipboardList },
  { to: '/admin/survey', key: 'navAdminSurvey', Icon: MessageSquareHeart },
  { to: '/admin/grading', key: 'navAdminGrading', Icon: GraduationCap },
  { to: '/admin/exams', key: 'navAdminExams', Icon: Timer },
  { to: '/admin/certificates', key: 'navAdminCertificates', Icon: Award },
  { to: '/admin/registrations', key: 'navAdminRegistrations', Icon: UserCheck },
  { to: '/admin/participants', key: 'navAdminParticipants', Icon: Users },
  { to: '/admin/enrolment', key: 'navAdminEnrolment', Icon: UserPlus },
  { to: '/admin/bank', key: 'navAdminBank', Icon: Database },
  { to: '/admin/analytics', key: 'navAdminAnalytics', Icon: BarChart3 },
  { to: '/admin/cohorts', key: 'navAdminCohorts', Icon: RefreshCcw },
  { to: '/admin/backup', key: 'navAdminBackup', Icon: DatabaseBackup },
  { to: '/admin/log', key: 'navAdminLog', Icon: History },
  { to: '/admin/settings', key: 'navAdminSettings', Icon: Settings },
  { to: '/help', key: 'navHelp', Icon: LifeBuoy },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t, pick } = useI18n();
  const { role, statuses, hiddenMenus, myActIds } = useSession();
  const surveyOpen = useSurveyOpen(!DEMO && role === 'participant' && !hiddenMenus.survey);
  const nav = role === 'professor' ? adminNav : participantNav.filter((n) => (!n.menu || !hiddenMenus[n.menu]) && (!n.survey || surveyOpen));
  const pending = usePendingCount(role === 'professor');
  const newAnn = useAnnouncementState().unread.length;
  const unreadChats = useUnreadChats(!DEMO && !!role && !(role === 'participant' && hiddenMenus.messages)).length;
  return (
    <nav className="flex flex-col gap-6 p-4 text-[15px]" aria-label={t('menu')}>
      <CourseSwitch />
      <ul className="space-y-0.5">
        {nav.map(({ to, key, Icon }) => (
          <li key={to}>
            <NavLink to={to} end onClick={onNavigate} className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 py-2', isActive ? 'bg-brand font-semibold text-white shadow-[0_8px_18px_-10px_rgb(var(--accent)/.9)]' : 'text-muted hover:bg-raised hover:text-ink')}>
              <Icon size={18} aria-hidden /> {t(key)}
              {to === '/announcements' && <PulseCount n={newAnn} label={`${newAnn} new`} />}
              {to === '/messages' && unreadChats > 0 && <span className="ml-auto rounded-full bg-red-600 px-2 text-xs font-bold text-white tabular-nums" aria-label={`${unreadChats} unread`}>{unreadChats}</span>}
              {to === '/admin/registrations' && pending > 0 && <span className="ml-auto rounded-full bg-red-600 px-2 text-xs font-bold text-white tabular-nums">{pending}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
      {role === 'participant' && !hiddenMenus.courses && (
        <div>
          <div className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-muted">{t('courseOutline')}</div>
          <ul className="space-y-0.5">
            {modules.filter((m) => activitiesOf(m.id).some((a) => myActIds.has(a.id))).map((m) => {
              const acts = activitiesOf(m.id).filter((a) => myActIds.has(a.id));
              const done = acts.filter((a) => ['completed', 'corrected', 'submitted', 'under-evaluation'].includes(statuses[a.id])).length;
              return (
                <li key={m.id}>
                  <NavLink to={`/course/${courseNow()}/module/${m.id}`} onClick={onNavigate} className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 py-1.5', isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-raised hover:text-ink')}>
                    <PartTile id={m.id} size="sm" />
                    <span className="truncate text-sm">{pick(m.title)}</span>
                    {done === acts.length && acts.length > 0 && <CheckCircle2 size={15} className="ml-auto shrink-0 text-ok" aria-hidden />}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {role === 'professor' && (
        <NavLink to="/" onClick={onNavigate} className="mx-3 flex items-center gap-2 text-sm text-muted hover:text-ink"><FileSpreadsheet size={16} /> {t('participantView')}</NavLink>
      )}
    </nav>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { t, pick } = useI18n();
  const { signOut, userName, role, uid, hiddenMenus } = useSession();
  const [open, setOpen] = useState(false);
  const me = useAuth().profile;
  const nav = role === 'professor' ? adminNav : participantNav.filter((n) => !n.survey && (!n.menu || !hiddenMenus[n.menu]));
  // Keep my entry in the Messages directory current, so others can find me before I open Messages.
  useEffect(() => { if (!DEMO && uid && role && me?.name) void saveDirectory(uid, { name: me.name, organisation: me.organisation, role }); }, [uid, role, me?.name, me?.organisation]);
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [loc.pathname]);
  return (
    <div className="min-h-screen">
      {DEMO && <div className="bg-brand px-4 py-1.5 text-center text-xs font-medium text-white">{t('demoBanner')}</div>}
      <header className="glass sticky top-0 z-30 border-b border-line">
        <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-4">
          <button className="rounded-lg p-2 hover:bg-raised lg:hidden" onClick={() => setOpen(true)} aria-label={t('menu')}><Menu size={20} /></button>
          <Logo compact />
          {role === 'professor' && <span className="hidden rounded-full bg-accent2/10 px-2.5 py-0.5 text-xs font-semibold text-accent2 sm:inline">{t('adminTitle')}</span>}
          <div className="ml-auto flex items-center gap-0 sm:gap-2">
            <QuickSearch pages={nav.map((n) => ({ to: n.to, label: t(n.key) }))} />
            <TopControls />
            <NotificationBell />
            <Link to="/profile" title={pick({ en: 'My account', fr: 'Mon compte' })} aria-label={pick({ en: 'My account', fr: 'Mon compte' })} className="flex items-center gap-2 rounded-lg p-1 text-sm hover:bg-raised"><span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-pink-500 text-xs font-bold text-white">{userName.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span><span className="hidden md:inline">{userName}</span></Link>
            <button onClick={signOut} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-ink" aria-label={t('signOut')} title={t('signOut')}><LogOut size={18} /></button>
          </div>
        </div>
      </header>
      <div className="flex">
        <aside className="glass sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 overflow-y-auto border-r border-line lg:block"><Sidebar /></aside>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 left-0 w-[85%] max-w-xs overflow-y-auto bg-surface shadow-xl">
              <div className="flex h-14 items-center justify-between border-b border-line px-4"><Logo /><button onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-raised" aria-label={t('close')}><X size={20} /></button></div>
              <Sidebar onNavigate={() => setOpen(false)} />
            </div>
          </div>
        )}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10"><div key={loc.pathname} className="mx-auto max-w-5xl animate-fade-up">{children}</div><CreatorFooter className="mx-auto mt-12 max-w-5xl" /></main>
        <ChatDock />
        {role === 'professor' && <PersonPanelHost />}
      </div>
    </div>
  );
}

/** The course in use, and the switch to another one (only shown with more than one course). Switching opens that course's home page. */
function CourseSwitch() {
  const { pick } = useI18n();
  const { role } = useSession();
  const { course, available, choose } = useCourse();
  if (available.length < 2) return null;
  const go = (id: string) => { choose(id); window.location.hash = role === 'professor' ? '#/admin' : '#/'; };
  return (
    <label className="block px-1" data-course-switch>
      <span className="mb-1 block px-2 text-xs font-semibold uppercase tracking-wide text-muted">{pick({ en: 'Course', fr: 'Cours' })}</span>
      <select value={course} onChange={(e) => go(e.target.value)} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold">
        {available.map((c) => <option key={c.id} value={c.id}>{pick(courseLabel(c.id))}</option>)}
      </select>
    </label>
  );
}
