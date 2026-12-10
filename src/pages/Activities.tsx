import { useMemo, useState } from 'react';
import { CalendarClock, CheckCheck, Hourglass, ListTodo, Lock } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { modules } from '../data/courses';
import { activities as allActivities, activityById } from '../data/activities';
import type { ActivityKind, ActivityStatus, L10n } from '../data/types';
import { Card, PageHeader, PartTile, ProgressBar, cx } from '../components/ui';
import { ActivityRow } from './Learn';

// One page with every activity of the course: what to do now, status, type and day, with filters.
type Group = 'todo' | 'waiting' | 'done' | 'locked';
const groupOf = (s: ActivityStatus | undefined): Group =>
  s === 'available' || s === 'in-progress' ? 'todo' : s === 'submitted' || s === 'under-evaluation' ? 'waiting' : s === 'corrected' || s === 'completed' ? 'done' : 'locked';

const GROUPS: { id: Group | 'all'; label: L10n }[] = [
  { id: 'all', label: { en: 'All', fr: 'Toutes' } },
  { id: 'todo', label: { en: 'To do', fr: 'À faire' } },
  { id: 'waiting', label: { en: 'Submitted, awaiting grading', fr: 'Rendues, en attente de note' } },
  { id: 'done', label: { en: 'Corrected', fr: 'Corrigées' } },
  { id: 'locked', label: { en: 'Not open yet', fr: 'Pas encore ouvertes' } },
];

export default function ActivitiesPage() {
  const { t, pick } = useI18n();
  const { statuses, myCourses, myActIds } = useSession();
  const course = myCourses[0];
  const activities = useMemo(() => allActivities.filter((a) => myActIds.has(a.id)), [myActIds]);
  const dayOf = useMemo(() => {
    const m: Record<string, L10n> = {};
    course.schedule.forEach((d) => d.activityIds.forEach((a) => { m[a] ??= d.day; }));
    return m;
  }, [course]);
  const [group, setGroup] = useState<Group | 'all'>('all');
  const [part, setPart] = useState('all');
  const [kind, setKind] = useState<ActivityKind | 'all'>('all');
  const [by, setBy] = useState<'part' | 'day'>('part');

  const count = (g: Group) => activities.filter((a) => groupOf(statuses[a.id]) === g).length;
  const finished = count('waiting') + count('done');
  // "Next to do": the first course day that still has open work for this participant.
  const todo = (a: string) => myActIds.has(a) && groupOf(statuses[a]) === 'todo';
  const today = course.schedule.find((d) => d.activityIds.some(todo)) ?? course.schedule[0];
  const nowIds = today.activityIds.filter(todo);

  const shown = activities.filter((a) => (group === 'all' || groupOf(statuses[a.id]) === group) && (part === 'all' || a.moduleId === part) && (kind === 'all' || a.kind === kind));
  const sections = by === 'part'
    ? modules.map((m) => ({ key: m.id, head: <><PartTile id={m.id} size="sm" /> {pick(m.title)}</>, items: shown.filter((a) => a.moduleId === m.id) }))
    : course.schedule.map((d, i) => ({ key: String(i), head: <><span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span> {pick(d.day)} · <span className="font-normal text-muted">{pick(d.title)}</span></>, items: shown.filter((a) => dayOf[a.id] === d.day) }));
  const kinds = [...new Set(activities.map((a) => a.kind))];
  const sel = 'rounded-lg border border-line bg-surface max-w-full px-3 py-2 text-sm';

  return (
    <>
      <PageHeader eyebrow={pick(course.title)} title={pick({ en: 'All activities', fr: 'Toutes les activités' })}>
        {pick({ en: 'Every lab, exercise, workshop and use case of the course in one place: what to do now, what is done, and what opens later.', fr: 'Tous les labs, exercices, ateliers et cas d’usage de la formation au même endroit : ce qu’il faut faire maintenant, ce qui est fait, et ce qui ouvrira plus tard.' })}
      </PageHeader>

      <Card className="mb-4 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-semibold">{pick({ en: `${finished} of ${activities.length} activities submitted`, fr: `Activités rendues : ${finished} sur ${activities.length}` })}</div>
        </div>
        <div className="mt-2"><ProgressBar value={activities.length ? Math.round((finished / activities.length) * 100) : 0} /></div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {([['todo', ListTodo, 'text-accent'], ['waiting', Hourglass, 'text-warn'], ['done', CheckCheck, 'text-ok'], ['locked', Lock, 'text-muted']] as const).map(([g, Icon, tone]) => (
            <button key={g} onClick={() => setGroup(group === g ? 'all' : g)} aria-pressed={group === g} className={cx('flex items-center gap-3 rounded-xl border p-3 text-left transition', group === g ? 'border-accent bg-accent-soft' : 'border-line hover:bg-raised')}>
              <Icon size={18} className={tone} aria-hidden />
              <span className="min-w-0"><span className="block text-xl font-semibold tabular-nums">{count(g)}</span><span className="block truncate text-xs text-muted">{pick(GROUPS.find((x) => x.id === g)!.label)}</span></span>
            </button>))}
        </div>
      </Card>

      {nowIds.length > 0 && (
        <Card className="relative mb-6 overflow-hidden p-5">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-brand" />
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <CalendarClock size={18} className="text-accent" aria-hidden />
            <span className="font-semibold">{pick({ en: 'Next to do', fr: 'À faire ensuite' })} · {pick(today.day)}</span>
            <span className="text-sm text-muted">{pick(today.title)}</span>
          </div>
          <div className="grid gap-2">{nowIds.map((id) => <ActivityRow key={id} a={activityById(id)!} />)}</div>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select className={sel} value={group} onChange={(e) => setGroup(e.target.value as Group | 'all')} aria-label={pick({ en: 'Status', fr: 'Statut' })}>
          {GROUPS.map((g) => <option key={g.id} value={g.id}>{pick(g.label)}</option>)}
        </select>
        <select className={sel} value={part} onChange={(e) => setPart(e.target.value)} aria-label={t('part')}>
          <option value="all">{pick({ en: 'All Parts', fr: 'Toutes les parties' })}</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.id} · {pick(m.title)}</option>)}
        </select>
        <select className={sel} value={kind} onChange={(e) => setKind(e.target.value as ActivityKind | 'all')} aria-label={pick({ en: 'Type', fr: 'Type' })}>
          <option value="all">{pick({ en: 'All types', fr: 'Tous les types' })}</option>
          {kinds.map((k) => <option key={k} value={k}>{t(`k_${k}` as never)}</option>)}
        </select>
        <div className="ml-auto flex rounded-lg border border-line bg-surface p-0.5 text-sm" role="group" aria-label={pick({ en: 'Group by', fr: 'Regrouper par' })}>
          {(['part', 'day'] as const).map((v) => (
            <button key={v} onClick={() => setBy(v)} aria-pressed={by === v} className={cx('rounded-md px-3 py-1.5', by === v ? 'bg-brand font-semibold text-white' : 'text-muted hover:text-ink')}>
              {v === 'part' ? pick({ en: 'By Part', fr: 'Par partie' }) : pick({ en: 'By day', fr: 'Par jour' })}
            </button>))}
        </div>
      </div>

      {shown.length === 0 && <Card className="p-6 text-center text-muted">{pick({ en: 'No activity matches these filters.', fr: 'Aucune activité ne correspond à ces filtres.' })}</Card>}
      <div className="space-y-6">{sections.filter((s) => s.items.length).map((s) => (
        <section key={s.key}>
          <h2 className="mb-2 flex items-center gap-2 font-semibold">{s.head}</h2>
          <div className="grid gap-2">{s.items.map((a) => <ActivityRow key={a.id} a={a} day={by === 'part' ? dayOf[a.id] : undefined} />)}</div>
        </section>))}</div>
    </>
  );
}
