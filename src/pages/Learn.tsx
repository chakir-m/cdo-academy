import { useState } from 'react';
import { bare, cfgPath, courseNow, xid } from '../lib/space';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ChevronDown, LayoutList, ListCollapse, Rows3, ArrowRight, BookOpen, CalendarCheck, CalendarDays, CalendarRange, FlaskConical, Layers, ListOrdered, Presentation, Wrench } from 'lucide-react';
import { useViewPref } from '../lib/viewPref';
import { useI18n } from '../lib/i18n';
import { DEMO, useSession } from '../lib/session';
import { AnnouncementsBanner, BadgesCard } from './Community';
import { canStart, useOne, type Attempt, type ExamCfg, finalOf, diagOf } from '../lib/exam';
import { courseActivityIds, courses, enrolledCourses, moduleById, modules } from '../data/courses';
import { useAuth } from '../lib/auth';

import { activities, activitiesOf, activityById } from '../data/activities';
import type { Activity, Course, L10n } from '../data/types';
import { Button, ButtonLink, Card, Chip, Hero, PageHeader, PartTile, ProgressBar, ProgressRing, StatusChip, ViewSwitch, cx } from '../components/ui';
import { toneOf } from '../lib/theme';
import { galleryOf } from '../data/gallery';
import { Gallery } from '../components/Gallery';
import { ExternalLink, FolderLock } from 'lucide-react';
import { Award, CheckCheck, Hourglass, Sparkles, Timer } from 'lucide-react';
import { ContentRenderer, tocOf } from '../components/Content';
import { useSurveyOpen } from './Survey';
import { setWanted, useDoc } from '../lib/data';
import { moduleProgress, overallProgress } from '../lib/progress';

/** A course whose program is made of numbered sessions ("Session 1"…), not of days. */
const bySession = (c: Course) => /^(session|week)\b/i.test(c.schedule[0]?.day.en ?? '');

export function ActivityRow({ a, courseId = courseNow(), day }: { a: Activity; courseId?: string; day?: L10n }) {
  const { pick, t } = useI18n();
  const { statuses, role, schedule } = useSession();
  const { lang } = useI18n();
  const sch = schedule[a.id];
  const now = Date.now();
  const when = (ms: number) => new Date(ms).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const dateNote = sch?.from && sch.from.toMillis() > now && statuses[a.id] === 'locked' ? pick({ en: 'Opens ', fr: 'Ouvre ' }) + when(sch.from.toMillis())
    : sch?.until && sch.until.toMillis() > now && ['available', 'in-progress'].includes(statuses[a.id]) ? pick({ en: 'Closes ', fr: 'Ferme ' }) + when(sch.until.toMillis()) : '';
  const Icon = a.kind === 'lab' ? FlaskConical : a.kind === 'workshop' ? Wrench : a.kind === 'reference' ? BookOpen : Layers;
  // A participant cannot open a locked activity: the card is grey and not a link.
  const locked = role === 'participant' && (statuses[a.id] ?? 'locked') === 'locked';
  const Box = ({ children }: { children: React.ReactNode }) => locked
    ? <div aria-disabled="true" title={t('locked')} className="flex cursor-not-allowed select-none items-start gap-3 rounded-2xl border border-dashed border-line bg-raised/50 p-4 opacity-60 grayscale">{children}</div>
    : <Link to={`/course/${courseId}/activity/${a.id}`} className="card-hover flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft hover:border-accent/50">{children}</Link>;
  return (
    <Box>
      <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white', toneOf(a.moduleId).grad)}><Icon size={20} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="font-mono font-semibold">{bare(a.id)}</span><span>·</span><span>{t(`k_${a.kind}` as never)}</span><span>·</span><span>{pick(a.time)}</span>{day && <><span>·</span><span className="inline-flex items-center gap-1"><CalendarDays size={12} aria-hidden />{pick(day)}</span></>}
        </div>
        <div className="mt-0.5 font-semibold leading-snug">{pick(a.title)}</div>
        <div className="mt-1 line-clamp-2 text-sm text-muted">{pick(a.summary)}</div>
        {dateNote && <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent"><CalendarDays size={12} aria-hidden />{dateNote}</div>}
      </div>
      <StatusChip status={statuses[a.id] ?? 'locked'} />
    </Box>
  );
}

function SurveyBanner() {
  const { pick } = useI18n();
  const { uid, role, hiddenMenus } = useSession();
  // Shown only when the Course feedback menu is on in Settings and the professor has opened the survey.
  const live = !DEMO && role === 'participant' && !!uid && !hiddenMenus.survey;
  const open = useSurveyOpen(live);
  const mine = useDoc<{ submittedAt?: unknown }>(`surveys/${uid ?? '_'}`, live && open);
  if (!live || !open || !mine || mine.submittedAt) return null;
  return (
    <Card className="mb-4 flex flex-wrap items-center gap-3 border-accent/40 p-4">
      <span className="flex-1 font-medium">{pick({ en: 'The course feedback survey is open. It takes about 3 minutes.', fr: 'Le questionnaire d’évaluation est ouvert. Comptez environ 3 minutes.' })}</span>
      <ButtonLink to="/survey">{pick({ en: 'Give my feedback', fr: 'Donner mon avis' })}</ButtonLink>
    </Card>
  );
}

export function Dashboard() {
  const { t, pick } = useI18n();
  const { userName, statuses, hiddenMenus, myCourses, myActIds, uid, role } = useSession();
  const myActs = activities.filter((a) => myActIds.has(a.id));
  const overall = overallProgress(statuses, myActIds);
  const next = myActs.find((a) => statuses[a.id] === 'in-progress') ?? myActs.find((a) => statuses[a.id] === 'available');
  const pending = myActs.filter((a) => ['submitted', 'under-evaluation'].includes(statuses[a.id]));
  const released = myActs.filter((a) => statuses[a.id] === 'corrected');
  const examCfg = useOne<ExamCfg & { id: string }>(DEMO ? null : cfgPath('exam'));
  const examOpenNow = canStart(finalOf(examCfg)) || canStart(diagOf(examCfg));
  // "Your next step": an open exam not started yet comes first, then the activity to continue, then the next one to start.
  const finalAtt = useOne<Attempt>(!DEMO && uid && role === 'participant' && !hiddenMenus.exam && canStart(finalOf(examCfg)) ? `attempts/${uid}__${xid('final')}` : null);
  const examStep = !hiddenMenus.exam && canStart(finalOf(examCfg)) && finalAtt === null;
  const toDo = myActs.filter((a) => ['in-progress', 'available'].includes(statuses[a.id])).length;
  const upcoming = myActs.filter((a) => statuses[a.id] === 'locked').slice(0, 3);
  const myMods = modules.filter((m) => myActs.some((a) => a.moduleId === m.id));
  const doneMods = myMods.filter((m) => moduleProgress(m.id, statuses, myActIds) === 100).length;
  return (
    <>
      <Hero>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-white/80">{myCourses.map((c) => pick(c.title)).join(' · ')}</div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{t('hello', { name: userName.split(' ')[0] })} 👋</h1>
            <p className="mt-2 max-w-lg text-white/85">{t('heroText')}</p>
          </div>
          <div className="flex items-center gap-4 rounded-2xl bg-white/15 p-4 backdrop-blur sm:mr-40">
            <ProgressRing value={overall} size={88} light />
            <div><div className="font-semibold">{t('overallProgress')}</div><div className="text-sm text-white/80">{t('modulesDone', { done: doneMods, total: myMods.length })}</div></div>
          </div>
        </div>
      </Hero>
      <AnnouncementsBanner />
      <SurveyBanner />
      {role === 'participant' && myCourses.length === 0 && (
        <Card className="mb-4 p-5" data-course-not-open>
          <div className="text-lg font-semibold">{pick({ en: 'Your course is not open yet', fr: 'Votre cours n’est pas encore ouvert' })}</div>
          <p className="mt-1 max-w-read text-muted">{pick({ en: 'Your account is approved and you are enrolled. The course appears here by itself as soon as your professor publishes it.', fr: 'Votre compte est validé et vous êtes inscrit. Le cours apparaîtra ici tout seul dès que votre professeur le publiera.' })}</p>
        </Card>)}
      {examStep && (
        <Card className="card-hover relative mb-4 overflow-hidden p-5" data-next-step="exam">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-orange-500 to-amber-500" />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-orange-500/15 text-orange-600 dark:text-orange-300"><Timer size={26} /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-accent"><Sparkles size={15} /> {pick({ en: 'Your next step', fr: 'Votre prochaine étape' })}</div>
              <div className="mt-1 text-xl font-semibold">{pick({ en: 'The final exam is open', fr: 'L’examen final est ouvert' })}</div>
              <p className="mt-1 text-sm text-muted">{pick({ en: 'Start it when you are ready: the timer starts at once.', fr: 'Commencez quand vous êtes prêt : le chronomètre démarre aussitôt.' })}</p>
            </div>
            <ButtonLink to="/exam">{pick({ en: 'Go to the exam', fr: 'Aller à l’examen' })} <ArrowRight size={16} /></ButtonLink>
          </div>
        </Card>
      )}
      {!examStep && !next && role === 'participant' && myActs.length > 0 && myActs.some((a) => statuses[a.id] !== 'locked') && (
        <Card className="mb-4 flex items-center gap-3 p-5" data-next-step="done"><CheckCheck size={22} className="text-ok" /><div><div className="font-semibold">{pick({ en: 'You are up to date', fr: 'Vous êtes à jour' })}</div><div className="text-sm text-muted">{pick({ en: 'Every open activity is submitted. New ones appear here when the professor opens them.', fr: 'Toutes les activités ouvertes sont rendues. Les nouvelles apparaîtront ici quand le professeur les ouvrira.' })}</div></div></Card>
      )}
      {next && !examStep && (
        <Card className="card-hover relative mb-4 overflow-hidden p-5" data-next-step="activity">
          <div className={cx('absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b', toneOf(next.moduleId).grad)} />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <PartTile id={next.moduleId} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-accent"><Sparkles size={15} /> {pick({ en: 'Your next step', fr: 'Votre prochaine étape' })}{toDo > 1 && <span className="font-normal text-muted">· {pick({ en: `${toDo - 1} more to do after this one`, fr: `encore ${toDo - 1} à faire après celle-ci` })}</span>}</div>
              <div className="mt-1 text-xl font-semibold">{pick(next.title)}</div>
              <p className="mt-1 text-sm text-muted">{pick(next.summary)}</p>
            </div>
            <div className="flex items-center gap-3"><StatusChip status={statuses[next.id]} /><ButtonLink to={`/course/${courseNow()}/activity/${next.id}`}>{t('continueBtn')} <ArrowRight size={16} /></ButtonLink></div>
          </div>
        </Card>
      )}
      <div className="stagger grid gap-4 md:grid-cols-3">
        <MiniList title={t('pendingSubmissions')} items={pending} icon={<Hourglass size={16} />} tone="bg-amber-500/15 text-amber-600 dark:text-amber-300" />
        <MiniList title={t('releasedCorrections')} items={released} icon={<CheckCheck size={16} />} tone="bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" />
        <MiniList title={t('upcoming')} items={upcoming} icon={<CalendarDays size={16} />} tone="bg-rose-500/15 text-rose-600 dark:text-rose-300" />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Card className="p-5 md:col-span-2">
          <div className="mb-4 font-semibold">{t('progressByModule')}</div>
          <div className="space-y-3">{myMods.map((m) => (
            <Link key={m.id} to={`/course/${courseNow()}/module/${m.id}`} className="grid grid-cols-[2rem_1fr] items-center gap-3 rounded-lg hover:bg-raised/60 sm:grid-cols-[2rem_14rem_1fr]">
              <PartTile id={m.id} size="sm" />
              <span className="hidden truncate text-sm sm:block">{pick(m.title)}</span>
              <ProgressBar value={moduleProgress(m.id, statuses, myActIds)} label={pick(m.title)} />
            </Link>))}</div>
        </Card>
        <div className="space-y-4">
          {!hiddenMenus.exam && <Card className="card-hover p-5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-300"><Timer size={18} /></span><div><div className="text-sm text-muted">{t('examStatus')}</div><div className="font-semibold">{examOpenNow ? pick({ en: 'Open now', fr: 'Ouvert maintenant' }) : t('notYetOpen')}</div></div></div><Link to="/exam" className="mt-3 inline-block text-sm font-semibold text-accent">{t('examTitle')} →</Link></Card>}
          {!hiddenMenus.badges && !DEMO && <BadgesCard />}
          {!hiddenMenus.certificate && <Card className="card-hover p-5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300"><Award size={18} /></span><div><div className="text-sm text-muted">{t('certificateStatus')}</div><div className="font-semibold">{pick({ en: 'Requirements and download', fr: 'Conditions et téléchargement' })}</div></div></div><Link to="/certificate" className="mt-3 inline-block text-sm font-semibold text-accent">{t('navCertificate')} →</Link></Card>}
        </div>
      </div>
    </>
  );
}

function MiniList({ title, items, icon, tone }: { title: string; items: Activity[]; icon: React.ReactNode; tone: string }) {
  const { t, pick } = useI18n();
  const { statuses, role } = useSession();
  return (
    <Card className="card-hover min-w-0 p-5">
      <div className="mb-3 flex items-center gap-3"><span className={cx('grid h-8 w-8 place-items-center rounded-lg', tone)}>{icon}</span><span className="flex-1 font-semibold">{title}</span><span className="rounded-full bg-raised px-2.5 text-sm font-semibold tabular-nums">{items.length}</span></div>
      {items.length ? <ul className="space-y-2">{items.map((a) => (
        <li key={a.id}>{statuses[a.id] === 'locked' && role === 'participant'
          ? <span aria-disabled="true" title={t('locked')} className="flex min-w-0 cursor-not-allowed gap-2 text-sm text-muted opacity-60"><span className="shrink-0 whitespace-nowrap font-mono font-semibold">{bare(a.id)}</span><span className="truncate">{pick(a.title)}</span></span>
          : <Link to={`/course/${courseNow()}/activity/${a.id}`} className="flex min-w-0 gap-2 text-sm hover:text-accent"><span className="shrink-0 whitespace-nowrap font-mono font-semibold text-muted">{bare(a.id)}</span><span className="truncate">{pick(a.title)}</span></Link>}</li>))}</ul>
        : <div className="text-sm text-muted">{t('noneYet')}</div>}
    </Card>
  );
}

export function Courses() {
  const { t, pick } = useI18n();
  const { statuses, myCourses, myActIds } = useSession();
  return (
    <>
      <PageHeader title={t('navCourses')} />
      <div className="stagger grid gap-4 md:grid-cols-2">{myCourses.map((c) => {
        const acts = activities.filter((a) => myActIds.has(a.id) && c.schedule.some((d) => d.activityIds.includes(a.id)));
        const labs = acts.filter((a) => a.kind === 'lab').length;
        return (
          <Card key={c.id} className="card-hover flex flex-col overflow-hidden">
            <div className={cx('relative h-32 overflow-hidden bg-gradient-to-br', c.id === 'cdo-5day' ? 'from-orange-500 via-red-600 to-rose-800' : 'from-stone-800 via-stone-700 to-orange-600')}>
              <div className="grid-pattern absolute inset-0" />
              <span className="absolute left-5 top-5 rounded-full bg-white/20 px-3 py-1 font-mono text-xs font-bold text-white backdrop-blur">{c.code}</span>
              <span className="absolute -bottom-6 right-4 text-[88px] font-bold leading-none text-white/20">{c.days ?? c.schedule.length}{!bySession(c) && t('daysShort')}</span>
            </div>
            <div className="flex flex-1 flex-col p-5">
            <h2 className="text-xl font-semibold leading-snug">{pick(c.title)}</h2>
            <p className="mt-1 text-sm text-muted">{pick(c.tagline)}</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
              <span className="flex items-center gap-1.5"><Layers size={16} /> {c.moduleIds.length} {t('statModules')}</span>
              <span className="flex items-center gap-1.5"><CalendarDays size={16} /> {c.days ?? c.schedule.length} {bySession(c) ? pick({ en: 'sessions', fr: 'séances' }) : t('statSessions')}</span>
              <span className="flex items-center gap-1.5"><FlaskConical size={16} /> {labs} {t('statLabs')}</span>
            </div>
            <div className="mt-4"><ProgressBar value={overallProgress(statuses, new Set([...courseActivityIds([c])].filter((x) => myActIds.has(x))))} /></div>
            <div className="mt-auto pt-5"><ButtonLink to={`/course/${c.id}`} variant={c.id === myCourses[0].id ? 'primary' : 'secondary'}>{t('openCourse')} <ArrowRight size={16} /></ButtonLink></div>
            </div>
          </Card>);
      })}</div>
      <OtherCourses />
    </>
  );
}

/** Participant: the other courses of the platform, with a button to ask the professor to join one. */
function OtherCourses() {
  const { pick } = useI18n();
  const { role } = useSession();
  const a = useAuth();
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const catalog = useDoc<{ joinable?: Record<string, boolean> }>('config/catalog', !DEMO && role === 'participant');
  if (DEMO || role !== 'participant' || !a.user || !a.profile) return null;
  const mine = new Set(enrolledCourses(a.profile.courses).map((c) => c.id));
  // Only the courses the professor opened to requests (Course enrolment page); a pending request stays visible.
  const others = courses.filter((c) => !mine.has(c.id) && (catalog?.joinable?.[c.id] || a.profile?.wanted?.includes(c.id)));
  if (!others.length) return null;
  const wanted = a.profile.wanted ?? [];
  const toggle = async (id: string) => {
    setBusy(id); setErr('');
    try { await setWanted(a.user!.uid, wanted.includes(id) ? wanted.filter((x) => x !== id) : [...wanted, id]); }
    catch { setErr(pick({ en: 'This did not work. Try again later or write to the professor in Messages.', fr: 'Cela n’a pas fonctionné. Réessayez plus tard ou écrivez au professeur dans Messages.' })); }
    setBusy('');
  };
  return (
    <section className="mt-10" data-other-courses>
      <h2 className="text-lg font-semibold">{pick({ en: 'Other courses', fr: 'Autres cours' })}</h2>
      <p className="mt-1 max-w-read text-sm text-muted">{pick({ en: 'Ask to join a course: the professor accepts the request, then the course appears in the Course list at the top of the menu.', fr: 'Demandez à rejoindre un cours : le professeur accepte la demande, puis le cours apparaît dans la liste Cours en haut du menu.' })}</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">{others.map((c) => {
        const asked = wanted.includes(c.id);
        return (
          <Card key={c.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="w-full min-w-0 sm:w-auto sm:flex-1"><div className="font-semibold">{pick(c.title)}</div><div className="text-sm text-muted">{pick(c.duration)}</div></div>
            {asked && <Chip className="text-warn">{pick({ en: 'Request sent', fr: 'Demande envoyée' })}</Chip>}
            <Button variant={asked ? 'ghost' : 'secondary'} className="py-1.5" disabled={busy === c.id} onClick={() => void toggle(c.id)} data-ask={c.id}>
              {asked ? pick({ en: 'Cancel the request', fr: 'Annuler la demande' }) : pick({ en: 'Ask to join', fr: 'Demander à rejoindre' })}</Button>
          </Card>);
      })}</div>
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
    </section>
  );
}

export function CoursePage() {
  const { courseId = '' } = useParams();
  const { t, pick } = useI18n();
  const { statuses, myCourses, myActIds } = useSession();
  const [view, setView] = useViewPref('course', ['cards', 'compact', 'fold'] as const, 'cards');
  const c = myCourses.find((x) => x.id === courseId);
  if (!c) return <Navigate to="/courses" replace />;
  const ids = new Set(c.schedule.flatMap((d) => d.activityIds).filter((x) => myActIds.has(x)));
  const acts = activities.filter((a) => ids.has(a.id));
  const n = (k: Activity['kind'][]) => acts.filter((a) => k.includes(a.kind)).length;
  return (
    <>
      <Hero>
        <span className="rounded-full bg-white/20 px-3 py-1 font-mono text-xs font-bold backdrop-blur">{c.code}</span>
        <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{pick(c.title)}</h1>
        <p className="mt-2 max-w-xl text-white/85">{pick(c.tagline)}</p>
        <div className="mt-6 flex flex-wrap gap-2 sm:max-w-xl">
          {[[c.moduleIds.length, t('statModules')], [c.days ?? c.schedule.length, bySession(c) ? pick({ en: 'sessions', fr: 'séances' }) : t('statSessions')], [n(['lab']), t('statLabs')], [n(['exercise', 'usecase', 'workshop']), t('statExercises')]].map(([v, l]) => (
            <div key={String(l)} className="rounded-2xl bg-white/15 px-4 py-2 backdrop-blur"><span className="text-2xl font-semibold tabular-nums">{v}</span> <span className="text-sm text-white/85">{l}</span></div>))}
        </div>
        <div className="mt-6"><ButtonLink to={`/course/${c.id}/programme`} variant="secondary" className="border-white/0 bg-white text-slate-900 hover:bg-white/90"><CalendarDays size={16} /> {t('programme')}</ButtonLink></div>
      </Hero>
      <p className="mb-8 max-w-read text-muted">{pick(c.description)}</p>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="mr-auto text-lg font-semibold">{t('statModules')}</h2>
            <ViewSwitch value={view} onChange={setView} label={pick({ en: 'View', fr: 'Affichage' })} options={[
              { id: 'cards', label: pick({ en: 'Cards', fr: 'Cartes' }), Icon: LayoutList },
              { id: 'compact', label: pick({ en: 'Compact', fr: 'Compact' }), Icon: Rows3 },
              { id: 'fold', label: pick({ en: 'Sections', fr: 'Sections' }), Icon: ListCollapse }]} /></div>
          {view === 'compact' && <Card className="divide-y divide-line overflow-hidden" data-course-compact>{c.moduleIds.map((id) => { const m = moduleById(id)!; const as = acts.filter((a) => a.moduleId === id);
            const done = as.filter((a) => ['submitted', 'under-evaluation', 'corrected', 'completed'].includes(statuses[a.id])).length;
            const nx = as.find((a) => ['in-progress', 'available'].includes(statuses[a.id]));
            return (
              <div key={id} className="flex items-center gap-3 px-3 py-2.5">
                <PartTile id={id} size="sm" />
                <Link to={`/course/${c.id}/module/${id}`} className="min-w-0 flex-1 truncate text-sm font-semibold hover:text-accent">{pick(m.title)}</Link>
                <span className="hidden w-24 sm:block"><ProgressBar value={moduleProgress(id, statuses)} /></span>
                <span className="w-10 text-right text-xs tabular-nums text-muted">{done}/{as.length}</span>
                {nx ? <Link to={`/course/${c.id}/activity/${nx.id}`} className="whitespace-nowrap rounded-lg bg-brand px-2 py-1 text-[11px] font-semibold text-white">{bare(nx.id)} <ArrowRight size={11} className="inline" /></Link> : <span className="w-12" />}
              </div>); })}</Card>}
          {view === 'fold' && <div className="space-y-2" data-course-fold>{c.moduleIds.map((id, i) => { const m = moduleById(id)!; const as = acts.filter((a) => a.moduleId === id); return (
            <details key={id} open={i === 0} className="group rounded-2xl border border-line bg-surface">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-3"><PartTile id={id} size="sm" /><span className="min-w-0 flex-1 truncate font-semibold">{pick(m.title)}</span><span className="hidden w-24 sm:block"><ProgressBar value={moduleProgress(id, statuses)} /></span><ChevronDown size={16} className="text-muted transition group-open:rotate-180" /></summary>
              <div className="space-y-2 border-t border-line p-3"><p className="text-sm text-muted">{pick(m.summary)}</p>
                <Link to={`/course/${c.id}/module/${id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-accent">{pick({ en: 'Open the Part', fr: 'Ouvrir la partie' })} <ArrowRight size={14} /></Link>
                {as.map((a) => <ActivityRow key={a.id} a={a} courseId={c.id} />)}</div>
            </details>); })}</div>}
          {view === 'cards' && <div className="stagger space-y-3">{c.moduleIds.map((id) => {
            const m = moduleById(id)!;
            return (
              <Link key={id} to={`/course/${c.id}/module/${id}`} className="card-hover flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-soft">
                <PartTile id={id} />
                <div className="min-w-0 flex-1"><div className="font-semibold">{pick(m.title)}</div><div className="line-clamp-1 text-sm text-muted">{pick(m.summary)}</div></div>
                <div className="hidden w-32 sm:block"><ProgressBar value={moduleProgress(id, statuses)} /></div>
                {galleryOf(id) && <img src={galleryOf(id)![0].src} alt="" loading="lazy" className="hidden aspect-video w-28 shrink-0 rounded-lg border border-line bg-white object-cover md:block" />}
              </Link>);
          })}</div>}
        </section>
        <aside className="space-y-4">
          <Card className="p-5"><div className="mb-2 font-semibold">{t('courseDuration')}</div><p className="text-sm text-muted">{pick(c.duration)}</p><div className="mb-2 mt-4 font-semibold">{t('courseFor')}</div><p className="text-sm text-muted">{pick(c.audience)}</p></Card>
          <Card className="p-5"><div className="mb-2 font-semibold">{t('coursePrereq')}</div><ul className="list-disc space-y-1 pl-5 text-sm text-muted">{c.prerequisites.map((p, i) => <li key={i}>{pick(p)}</li>)}</ul></Card>
          <Card className="p-5"><div className="mb-2 font-semibold">{t('courseOutcomes')}</div><ul className="list-disc space-y-1 pl-5 text-sm text-muted">{c.outcomes.map((p, i) => <li key={i}>{pick(p)}</li>)}</ul></Card>
        </aside>
      </div>
    </>
  );
}

export function Programme() {
  const { courseId = '' } = useParams();
  const { t, pick } = useI18n();
  const { myCourses, myActIds, statuses } = useSession();
  const [view, setView] = useViewPref('programme', ['timeline', 'week', 'current'] as const, 'timeline');
  const c = myCourses.find((x) => x.id === courseId) ?? (courseId === 'mine' ? myCourses[0] : undefined);
  if (!c) return <Navigate to="/courses" replace />;
  // Current day: the first day that still has open work for this person (or the first day).
  const open = (a: string) => myActIds.has(a) && ['available', 'in-progress'].includes(statuses[a]);
  const cur = Math.max(0, c.schedule.findIndex((d) => d.activityIds.some(open)));
  const mini = (a: string) => { const x = activityById(a)!; const st = statuses[a] ?? 'locked'; const locked = st === 'locked';
    const inner = <><div className="font-mono text-[11px] font-semibold text-muted">{bare(a)}</div><div className="text-xs font-medium leading-snug">{pick(x.title)}</div><div className="mt-1"><StatusChip status={st} /></div></>;
    return locked ? <div key={a} className="rounded-lg border border-dashed border-line p-2 opacity-60">{inner}</div> : <Link key={a} to={`/course/${c.id}/activity/${a}`} className="block rounded-lg border border-line bg-surface p-2 hover:border-accent/50">{inner}</Link>; };
  return (
    <>
      <PageHeader eyebrow={<Link to={`/course/${c.id}`} className="hover:text-accent">← {pick(c.title)}</Link>} title={t('programme')} />
      <div className="mb-5 flex justify-end"><ViewSwitch value={view} onChange={setView} label={pick({ en: 'View', fr: 'Affichage' })} options={[
        { id: 'timeline', label: pick({ en: 'Timeline', fr: 'Chronologie' }), Icon: ListOrdered },
        { id: 'week', label: bySession(c) ? pick({ en: 'Grid', fr: 'Grille' }) : pick({ en: 'Week grid', fr: 'Semaine' }), Icon: CalendarRange },
        { id: 'current', label: bySession(c) ? pick({ en: 'Current session', fr: 'Séance en cours' }) : pick({ en: 'Current day', fr: 'Jour en cours' }), Icon: CalendarCheck }]} /></div>
      {view === 'week' && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" data-week-grid>{c.schedule.map((d, i) => (
        <section key={i} className={cx('rounded-2xl border bg-surface p-3', i === cur ? 'border-accent ring-2 ring-accent/30' : 'border-line')} data-week-day={i}>
          <div className="flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">{i + 1}</span><span className="text-sm font-semibold text-brand">{pick(d.day)}</span>{i === cur && <span className="ml-auto rounded-full bg-accent-soft px-2 text-[10px] font-semibold text-accent">{pick({ en: 'now', fr: 'en cours' })}</span>}</div>
          <div className="mt-1 text-xs text-muted">{pick(d.title)}</div>
          <div className="mt-2 flex flex-wrap gap-1">{d.moduleIds.map((m) => <Link key={m} to={`/course/${c.id}/module/${m}`} className={cx('rounded-md px-1.5 py-0.5 text-[11px] font-semibold', toneOf(m).soft, toneOf(m).text)}>{m}</Link>)}</div>
          <div className="mt-2 space-y-1.5">{d.activityIds.filter((a) => myActIds.has(a)).map(mini)}</div>
        </section>))}</div>}
      {view === 'current' && (() => { const d = c.schedule[cur]; return (
        <Card className="p-5" data-current-day>
          <div className="text-sm font-semibold text-brand">{bySession(c) ? '' : `${pick({ en: `Day ${cur + 1}`, fr: `Jour ${cur + 1}` })} · `}{pick(d.day)}</div>
          <h2 className="text-lg font-semibold">{pick(d.title)}</h2>
          <div className="mt-2 flex flex-wrap gap-2">{d.moduleIds.map((m) => <Link key={m} to={`/course/${c.id}/module/${m}`}><Chip className={cx('border-transparent', toneOf(m).soft, toneOf(m).text)}><Presentation size={13} /> {m} · {pick(moduleById(m)!.title)}</Chip></Link>)}</div>
          <div className="mt-3 grid gap-2">{d.activityIds.filter((a) => myActIds.has(a)).map((a) => <ActivityRow key={a} a={activityById(a)!} courseId={c.id} />)}</div>
          <p className="mt-3 text-xs text-muted">{bySession(c) ? pick({ en: 'The current session is the first one that still has open work for you.', fr: 'La séance en cours est la première où il vous reste du travail ouvert.' }) : pick({ en: 'The current day is the first day that still has open work for you.', fr: 'Le jour en cours est le premier jour où il vous reste du travail ouvert.' })}</p>
        </Card>); })()}
      {view === 'timeline' && <ol className="stagger relative ml-3 space-y-8 border-l-2 border-dashed border-line pl-8">{c.schedule.map((d, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[39px] top-0 grid h-7 w-7 place-items-center rounded-full bg-brand text-xs font-bold text-white ring-4 ring-bg">{i + 1}</span>
          <div className="text-sm font-semibold text-brand">{pick(d.day)}</div>
          <h2 className="text-lg font-semibold">{pick(d.title)}</h2>
          <div className="mt-2 flex flex-wrap gap-2">{d.moduleIds.map((m) => <Link key={m} to={`/course/${c.id}/module/${m}`}><Chip className={cx('border-transparent', toneOf(m).soft, toneOf(m).text)}><Presentation size={13} /> {m} · {pick(moduleById(m)!.title)}</Chip></Link>)}</div>
          {d.activityIds.some((a) => myActIds.has(a)) && <div className="mt-3 grid gap-2">{d.activityIds.filter((a) => myActIds.has(a)).map((a) => <ActivityRow key={a} a={activityById(a)!} courseId={c.id} />)}</div>}
        </li>))}
      </ol>}
    </>
  );
}

export function ModulePage() {
  const { courseId = 'cdo-5day', moduleId = '' } = useParams();
  const { t, pick, untranslated } = useI18n();
  const { myActIds } = useSession();
  const m = moduleById(moduleId);
  if (!m) return <Navigate to={`/course/${courseId}`} replace />;
  const toc = m.content ? tocOf(m.content) : [];
  return (
    <>
      <Link to={`/course/${courseId}`} className="mb-3 inline-block text-sm text-muted hover:text-accent">← {t('backToCourse')}</Link>
      <Hero tone={m.id}>
        <div className="flex items-center gap-3"><span className="rounded-full bg-white/20 px-3 py-1 font-mono text-xs font-bold backdrop-blur">{/^M\d/.test(m.id) ? 'Module' : t('part')} {m.number}</span>{m.slides > 0 && <span className="flex items-center gap-1 text-sm text-white/85"><Presentation size={14} />{t('slides', { n: m.slides })}</span>}</div>
        <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{pick(m.title)}</h1>
        <p className="mt-2 max-w-xl text-white/90">{pick(m.summary)}</p>
      </Hero>
      {untranslated(m.summary) && <p className="-mt-3 mb-5 text-xs text-muted">{t('notTranslated')}</p>}
      <div className="grid gap-8 lg:grid-cols-[1fr_15rem]">
        <div className="min-w-0">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-5"><div className="mb-2 font-semibold">{t('moduleObjectives')}</div><ul className="list-disc space-y-1 pl-5 text-sm">{m.objectives.map((o, i) => <li key={i}>{pick(o)}</li>)}</ul></Card>
            <Card className="p-5"><div className="mb-2 font-semibold">{t('moduleTopics')}</div>
              <div className="flex flex-wrap gap-2">{m.topics.map((o, i) => <Chip key={i} className={cx('border-transparent', toneOf(m.id).soft, toneOf(m.id).text)}>{pick(o)}</Chip>)}</div></Card>
          </div>
          {galleryOf(m.id) && (
            <section className="mt-8">
              <h2 id="slides" className="mb-3 scroll-mt-24 text-[22px] font-semibold">{t('fromSlides')}</h2>
              <Gallery items={galleryOf(m.id)!} />
            </section>
          )}
          <SlidesCard moduleId={m.id} total={m.slides} />
          {m.content && <ContentRenderer blocks={m.content} />}
          <h2 className="mb-3 mt-10 text-[22px] font-semibold">{t('moduleActivities')}</h2>
          <div className="stagger grid gap-3">{activitiesOf(m.id).filter((a) => myActIds.has(a.id)).map((a) => <ActivityRow key={a.id} a={a} courseId={courseId} />)}</div>
        </div>
        {toc.length > 0 && (
          <aside className="hidden lg:block"><div className="sticky top-24"><div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{t('onThisPage')}</div>
            <ul className="space-y-1 border-l border-line text-sm">{toc.map((h) => <li key={h.id}><a href={`#${h.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(h.id!)?.scrollIntoView({ behavior: 'smooth' }); }} className="-ml-px block border-l border-transparent pl-3 text-muted hover:border-accent hover:text-ink">{pick(h.text)}</a></li>)}</ul>
          </div></aside>
        )}
      </div>
    </>
  );
}

function SlidesCard({ moduleId, total }: { moduleId: string; total: number }) {
  const { t, pick } = useI18n();
  const { slideLinks, role, linkShared } = useSession();
  const raw = slideLinks[moduleId] ?? '';
  const hiddenNote = role === 'professor' && raw && !linkShared('slides', moduleId);
  const url = /^https:\/\//.test(raw) ? raw : '';
  if (!total && !raw) return null; // a module without a deck (for example a final project)
  return (
    <Card className="mt-4 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white', toneOf(moduleId).grad)}><FolderLock size={22} /></span>
      <div className="min-w-0 flex-1"><div className="font-semibold">{t('fullSlides')}</div><div className="text-sm text-muted">{t('fullSlidesText', { n: total })}</div>{hiddenNote && <div className="mt-1 text-xs font-semibold text-red-600">{pick({ en: 'Not shared with participants (Settings)', fr: 'Non partagé avec les participants (Paramètres)' })}</div>}</div>
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">{t('openSlides')} <ExternalLink size={15} /></a>
        : <span className="text-sm text-muted">{t('slidesNotSet')}</span>}
    </Card>
  );
}
