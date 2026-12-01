import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarDays, FlaskConical, Layers, Presentation, Wrench } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { courses, courseById, moduleById, modules } from '../data/courses';
import { activities, activitiesOf, activityById } from '../data/activities';
import type { Activity } from '../data/types';
import { ButtonLink, Card, Chip, PageHeader, ProgressBar, ProgressRing, StatusChip } from '../components/ui';
import { ContentRenderer, tocOf } from '../components/Content';
import { moduleProgress, overallProgress } from '../lib/progress';
import { demoCertificate } from '../data/demo';

export function ActivityRow({ a, courseId = 'cdo-5day' }: { a: Activity; courseId?: string }) {
  const { pick, t } = useI18n();
  const { statuses } = useSession();
  const Icon = a.kind === 'lab' ? FlaskConical : a.kind === 'workshop' ? Wrench : a.kind === 'reference' ? BookOpen : Layers;
  return (
    <Link to={`/course/${courseId}/activity/${a.id}`} className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition hover:border-accent">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-raised text-accent"><Icon size={20} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="font-mono font-semibold">{a.id}</span><span>·</span><span>{t(`k_${a.kind}` as never)}</span><span>·</span><span>{pick(a.time)}</span>
        </div>
        <div className="mt-0.5 font-semibold leading-snug">{pick(a.title)}</div>
        <div className="mt-1 line-clamp-2 text-sm text-muted">{pick(a.summary)}</div>
      </div>
      <StatusChip status={statuses[a.id] ?? 'locked'} />
    </Link>
  );
}

export function Dashboard() {
  const { t, pick } = useI18n();
  const { userName, statuses } = useSession();
  const overall = overallProgress(statuses);
  const next = activities.find((a) => statuses[a.id] === 'in-progress') ?? activities.find((a) => statuses[a.id] === 'available');
  const pending = activities.filter((a) => ['submitted', 'under-evaluation'].includes(statuses[a.id]));
  const released = activities.filter((a) => statuses[a.id] === 'corrected');
  const upcoming = activities.filter((a) => statuses[a.id] === 'locked').slice(0, 3);
  const doneMods = modules.filter((m) => moduleProgress(m.id, statuses) === 100).length;
  return (
    <>
      <PageHeader eyebrow={pick(courses[0].title)} title={t('hello', { name: userName.split(' ')[0] })} />
      <div className="grid gap-4 md:grid-cols-3">
        {next && (
          <Card className="p-5 md:col-span-2">
            <div className="text-sm font-semibold text-accent">{t('continueTitle')}</div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted"><span className="font-mono font-semibold">{next.id}</span>·<span>{pick(moduleById(next.moduleId)!.title)}</span></div>
            <div className="mt-1 text-xl font-semibold">{pick(next.title)}</div>
            <p className="mt-2 text-sm text-muted">{pick(next.summary)}</p>
            <div className="mt-4 flex items-center gap-3"><ButtonLink to={`/course/cdo-5day/activity/${next.id}`}>{t('continueBtn')} <ArrowRight size={16} /></ButtonLink><StatusChip status={statuses[next.id]} /></div>
          </Card>
        )}
        <Card className="flex items-center gap-4 p-5">
          <ProgressRing value={overall} size={84} />
          <div><div className="font-semibold">{t('overallProgress')}</div><div className="text-sm text-muted">{t('modulesDone', { done: doneMods, total: modules.length })}</div></div>
        </Card>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <MiniList title={t('pendingSubmissions')} items={pending} />
        <MiniList title={t('releasedCorrections')} items={released} />
        <MiniList title={t('upcoming')} items={upcoming} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Card className="p-5 md:col-span-2">
          <div className="mb-4 font-semibold">{t('progressByModule')}</div>
          <div className="space-y-3">{modules.map((m) => (
            <Link key={m.id} to={`/course/cdo-5day/module/${m.id}`} className="grid grid-cols-[2.5rem_1fr] items-center gap-3 sm:grid-cols-[2.5rem_14rem_1fr]">
              <span className="font-mono text-sm font-semibold text-muted">{m.id}</span>
              <span className="hidden truncate text-sm sm:block">{pick(m.title)}</span>
              <ProgressBar value={moduleProgress(m.id, statuses)} label={pick(m.title)} />
            </Link>))}</div>
        </Card>
        <div className="space-y-4">
          <Card className="p-5"><div className="text-sm text-muted">{t('examStatus')}</div><div className="mt-1 font-semibold">{t('notYetOpen')}</div><Link to="/exam" className="mt-2 inline-block text-sm font-semibold text-accent">{t('examTitle')} →</Link></Card>
          <Card className="p-5"><div className="text-sm text-muted">{t('certificateStatus')}</div><div className="mt-1 font-semibold">{t('notYetOpen')}</div><Link to="/certificate" className="mt-2 inline-block text-sm font-semibold text-accent">{demoCertificate.number} →</Link></Card>
        </div>
      </div>
    </>
  );
}

function MiniList({ title, items }: { title: string; items: Activity[] }) {
  const { t, pick } = useI18n();
  return (
    <Card className="min-w-0 p-5">
      <div className="mb-3 flex items-center justify-between"><span className="font-semibold">{title}</span><span className="rounded-full bg-raised px-2 text-sm tabular-nums">{items.length}</span></div>
      {items.length ? <ul className="space-y-2">{items.map((a) => (
        <li key={a.id}><Link to={`/course/cdo-5day/activity/${a.id}`} className="flex min-w-0 gap-2 text-sm hover:text-accent"><span className="shrink-0 whitespace-nowrap font-mono font-semibold text-muted">{a.id}</span><span className="truncate">{pick(a.title)}</span></Link></li>))}</ul>
        : <div className="text-sm text-muted">{t('noneYet')}</div>}
    </Card>
  );
}

export function Courses() {
  const { t, pick } = useI18n();
  const { statuses } = useSession();
  return (
    <>
      <PageHeader title={t('navCourses')} />
      <div className="grid gap-4 md:grid-cols-2">{courses.map((c) => {
        const acts = activities.filter((a) => c.schedule.some((d) => d.activityIds.includes(a.id)));
        const labs = acts.filter((a) => a.kind === 'lab').length;
        return (
          <Card key={c.id} className="flex flex-col p-5">
            <Chip className="self-start font-mono">{c.code}</Chip>
            <h2 className="mt-3 text-xl font-semibold leading-snug">{pick(c.title)}</h2>
            <p className="mt-1 text-sm text-muted">{pick(c.tagline)}</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
              <span className="flex items-center gap-1.5"><Layers size={16} /> {c.moduleIds.length} {t('statModules')}</span>
              <span className="flex items-center gap-1.5"><CalendarDays size={16} /> {c.schedule.length} {t('statSessions')}</span>
              <span className="flex items-center gap-1.5"><FlaskConical size={16} /> {labs} {t('statLabs')}</span>
            </div>
            {c.id === 'cdo-5day' && <div className="mt-4"><ProgressBar value={overallProgress(statuses)} /></div>}
            <div className="mt-auto pt-5"><ButtonLink to={`/course/${c.id}`} variant={c.id === 'cdo-5day' ? 'primary' : 'secondary'}>{t('openCourse')} <ArrowRight size={16} /></ButtonLink></div>
          </Card>);
      })}</div>
    </>
  );
}

export function CoursePage() {
  const { courseId = '' } = useParams();
  const { t, pick } = useI18n();
  const { statuses } = useSession();
  const c = courseById(courseId);
  if (!c) return <Navigate to="/courses" replace />;
  const ids = new Set(c.schedule.flatMap((d) => d.activityIds));
  const acts = activities.filter((a) => ids.has(a.id));
  const n = (k: Activity['kind'][]) => acts.filter((a) => k.includes(a.kind)).length;
  return (
    <>
      <PageHeader eyebrow={<Chip className="font-mono">{c.code}</Chip>} title={pick(c.title)}>{pick(c.description)}</PageHeader>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[[c.moduleIds.length, t('statModules')], [c.schedule.length, t('statSessions')], [n(['lab']), t('statLabs')], [n(['exercise', 'usecase', 'workshop']), `${t('statExercises')} · ${t('statWorkshops')}`]].map(([v, l]) => (
          <Card key={String(l)} className="p-4"><div className="text-2xl font-semibold tabular-nums">{v}</div><div className="text-sm text-muted">{l}</div></Card>))}
      </div>
      <div className="mb-8 flex flex-wrap gap-3"><ButtonLink to={`/course/${c.id}/programme`}><CalendarDays size={16} /> {t('programme')}</ButtonLink></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section>
          <h2 className="mb-3 text-lg font-semibold">{t('statModules')}</h2>
          <div className="space-y-3">{c.moduleIds.map((id) => {
            const m = moduleById(id)!;
            return (
              <Link key={id} to={`/course/${c.id}/module/${id}`} className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 hover:border-accent">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent-soft font-mono text-sm font-bold text-accent">{id}</span>
                <div className="min-w-0 flex-1"><div className="font-semibold">{pick(m.title)}</div><div className="line-clamp-1 text-sm text-muted">{pick(m.summary)}</div></div>
                <div className="hidden w-32 sm:block"><ProgressBar value={moduleProgress(id, statuses)} /></div>
              </Link>);
          })}</div>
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
  const c = courseById(courseId);
  if (!c) return <Navigate to="/courses" replace />;
  return (
    <>
      <PageHeader eyebrow={<Link to={`/course/${c.id}`} className="hover:text-accent">← {pick(c.title)}</Link>} title={t('programme')} />
      <ol className="relative space-y-6 border-l-2 border-line pl-6">{c.schedule.map((d, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[33px] top-1 grid h-4 w-4 place-items-center rounded-full border-2 border-accent bg-bg" />
          <div className="text-sm font-semibold text-accent">{pick(d.day)}</div>
          <h2 className="text-lg font-semibold">{pick(d.title)}</h2>
          <div className="mt-2 flex flex-wrap gap-2">{d.moduleIds.map((m) => <Link key={m} to={`/course/${c.id}/module/${m}`}><Chip className="hover:border-accent"><Presentation size={13} /> {m} · {pick(moduleById(m)!.title)}</Chip></Link>)}</div>
          {d.activityIds.length > 0 && <div className="mt-3 grid gap-2">{d.activityIds.map((a) => <ActivityRow key={a} a={activityById(a)!} courseId={c.id} />)}</div>}
        </li>))}
      </ol>
    </>
  );
}

export function ModulePage() {
  const { courseId = 'cdo-5day', moduleId = '' } = useParams();
  const { t, pick, untranslated } = useI18n();
  const m = moduleById(moduleId);
  if (!m) return <Navigate to={`/course/${courseId}`} replace />;
  const toc = m.content ? tocOf(m.content) : [];
  return (
    <>
      <PageHeader eyebrow={<Link to={`/course/${courseId}`} className="hover:text-accent">← {t('backToCourse')}</Link>} title={<><span className="mr-2 font-mono text-accent">{m.id}</span>{pick(m.title)}</>}>
        {pick(m.summary)}
      </PageHeader>
      {untranslated(m.summary) && <p className="-mt-3 mb-5 text-xs text-muted">{t('notTranslated')}</p>}
      <div className="grid gap-8 lg:grid-cols-[1fr_15rem]">
        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-5"><div className="mb-2 font-semibold">{t('moduleObjectives')}</div><ul className="list-disc space-y-1 pl-5 text-sm">{m.objectives.map((o, i) => <li key={i}>{pick(o)}</li>)}</ul></Card>
            <Card className="p-5"><div className="mb-2 flex items-center justify-between font-semibold">{t('moduleTopics')}<span className="flex items-center gap-1 text-xs font-normal text-muted"><Presentation size={14} />{t('slides', { n: m.slides })}</span></div>
              <div className="flex flex-wrap gap-2">{m.topics.map((o, i) => <Chip key={i}>{pick(o)}</Chip>)}</div></Card>
          </div>
          {m.content && <ContentRenderer blocks={m.content} />}
          <h2 className="mb-3 mt-10 text-[22px] font-semibold">{t('moduleActivities')}</h2>
          <div className="grid gap-3">{activitiesOf(m.id).map((a) => <ActivityRow key={a.id} a={a} courseId={courseId} />)}</div>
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
