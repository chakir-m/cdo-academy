import { bare, cfgPath, courseNow, isCdoSpace, isExecSpace, isFinal, partTag, space } from '../../lib/space';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarClock, AlertTriangle, EyeOff, Eye, ClipboardList, Gauge, Lock, Send as SendIcon, Sparkles, Unlock, Upload, Users as UsersIcon } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { courseActivityIds, courseById, courses, enrolledCourses, modules } from '../../data/courses';
import { activities, activitiesOf, activityById } from '../../data/activities';
import { bankSummary } from '../../data/demo';
import { copyCdoDocsToExec, archiveCohort, gradeIsCurrent, effectiveOpen, type LinkKind, MENU_IDS, setAccess, setMenuHidden, setSchedule, useKey, parseAnswers, releaseGrades, saveGrade, setKeyUrl, setRelease, statusOf, type Grade, type Member, type ReleaseRule, type Submission } from '../../lib/data';
import { ContentRenderer } from '../../components/Content';
import { checkImport, runImport, partsOf, useBank, useExercises, useOne } from '../../lib/exam';
import { useExamData } from './Exams';
import { CohortExports } from './Analytics';
import { MarksSummary } from './MarksSummary';
import { CompareAnswers } from './CompareAnswers';
import { PersonName } from './PersonPanel';
import { AttemptsPanel } from './Attempts';
import { MemberEditor } from './Registrations';
import type { Activity } from '../../data/types';
import { Button, Card, Chip, Hero, PageHeader, PartTile, ProgressBar, Stat, StatusChip, cx } from '../../components/ui';
import { DONE } from '../../lib/progress';
import { downloadJson, makeBackup } from '../../lib/backup';
import { checkOne, propose, questionsOf, type KeyItem, type Proposal } from '../../lib/autocheck';

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : 0);

/** Real cohort data for the console: approved participants, their submissions and each one's status per activity. */
export function useCohort() {
  const { members, submissions, opened, access, removed } = useSession();
  const byKey = new Map(submissions.map((x) => [`${x.uid}__${x.activityId}`, x]));
  const st = (m: Member, aId: string) => statusOf(effectiveOpen(opened, access[m.id], aId), byKey.get(`${m.id}__${aId}`));
  const rate = (a: Activity) => pct(members.filter((m) => DONE.includes(st(m, a.id))).length, members.length);
  // Self-scored game labs (a.lab) are not graded: their results show in the lab's own dashboard.
  const queue = submissions.filter((x) => x.status === 'submitted' && !activityById(x.activityId)?.lab && members.some((m) => m.id === x.uid))
    .sort((x, y) => (x.submittedAt?.toMillis() ?? 0) - (y.submittedAt?.toMillis() ?? 0));
  const nameOf = (uid: string) => members.find((m) => m.id === uid)?.name ?? uid;
  /** Activities still in the course (the ones the professor did not take out). */
  const kept = activities.filter((a) => !removed.has(a.id));
  return { members, submissions, opened, st, rate, queue, nameOf, kept, removed };
}
const when = (x: Submission) => x.submittedAt?.toDate().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) ?? '';
const COHORT = '5-Day Program in Cybersecurity: Cyber Defense Operations';

export function AdminOverview() {
  const { t, pick } = useI18n();
  const c = useCohort();
  const open = activities.filter((a) => c.opened[a.id]);
  const rate = avg(open.map(c.rate));
  const hardest = [...open].sort((a, b) => c.rate(a) - c.rate(b)).slice(0, 4);
  const cohortName = useCohortName();
  const d = useExamData();
  const finals = d.results.filter((r) => isFinal(r.examId) && c.members.some((m) => m.id === r.uid));
  return (
    <>
      <Hero className="bg-gradient-to-br from-stone-800 via-red-800 to-orange-600">
        <div className="text-sm font-medium text-white/80">{t('cohort')}: {cohortName}</div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{t('adminTitle')}</h1>
        <p className="mt-2 max-w-lg text-white/85">{t('toGrade')}: {c.queue.length} · {t('submissionRate')}: {rate}%</p>
      </Hero>
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('participants')} value={c.members.length} icon={<UsersIcon size={16} />} />
        <Stat label={t('submissionRate')} value={`${rate}%`} icon={<SendIcon size={16} />} />
        <Stat label={t('toGrade')} value={c.queue.length} icon={<ClipboardList size={16} />} />
        <Stat label={t('averageScore')} value={finals.length ? `${avg(finals.map((r) => r.score))}/20` : '—'} hint={finals.length ? pick({ en: `final exam · ${finals.length} marked`, fr: `examen final · ${finals.length} corrigés` }) : t('notYetOpen')} icon={<Gauge size={16} />} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between font-semibold">{t('toGrade')}<Link to="/admin/grading" className="text-sm text-accent">{t('viewAll')} →</Link></div>
          {c.queue.length === 0 ? <div className="text-sm text-muted">{t('noneYet')}</div> : <ul className="divide-y divide-line text-sm">{c.queue.slice(0, 8).map((q) => <li key={q.id} className="flex items-center gap-3 py-2"><span className="font-mono font-semibold text-muted">{bare(q.activityId)}</span><span className="min-w-0 flex-1 truncate">{c.nameOf(q.uid)}</span><span className="text-xs text-muted">{when(q)}</span></li>)}</ul>}
        </Card>
        <Card className="p-5">
          <div className="mb-3 font-semibold">{t('hardest')}</div>
          <div className="space-y-3">{hardest.map((a) => <div key={a.id}><div className="mb-1 flex items-center gap-2 text-sm"><PartTile id={a.moduleId} size="sm" /><span className="font-mono font-semibold text-muted">{bare(a.id)}</span><span className="truncate">{pick(a.title)}</span></div><ProgressBar value={c.rate(a)} /></div>)}</div>
        </Card>
      </div>
    </>
  );
}

export function AdminCourses() {
  const { t, pick } = useI18n();
  return (
    <>
      <PageHeader title={t('navAdminCourses')}>{t('editingSoon', { n: 3 })}</PageHeader>
      <div className="space-y-4">{courses.map((c) => (
        <Card key={c.id} className="p-5">
          <div className="flex flex-wrap items-center gap-2"><Chip className="font-mono">{c.code}</Chip><span className="font-semibold">{pick(c.title)}</span></div>
          <div className="mt-3 text-sm text-muted">{c.days ?? c.schedule.length} {t('statSessions')} · {c.moduleIds.length} {t('statModules')} · {c.exam.questions} {t('questions')} / {c.exam.minutes} min</div>
        </Card>))}
        <Card className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm">
          <thead className="bg-raised text-left"><tr><th className="px-4 py-2">{t('part')}</th><th className="px-4 py-2">{t('name')}</th><th className="px-4 py-2">{t('slidesCol')}</th><th className="px-4 py-2">{t('moduleActivities')}</th></tr></thead>
          <tbody>{modules.map((m) => <tr key={m.id} className="border-t border-line"><td className="px-4 py-2 font-mono font-semibold">{m.id}</td><td className="px-4 py-2">{pick(m.title)}</td><td className="px-4 py-2 tabular-nums">{m.slides}</td><td className="px-4 py-2">{m.activityIds.join(', ')}</td></tr>)}</tbody>
        </table></Card>
      </div>
    </>
  );
}

function CohortSummary() {
  const { pick } = useI18n();
  const c = useCohort();
  const all = c.members.flatMap((m) => c.kept.map((a) => c.st(m, a.id)));
  const n = (f: (s: string) => boolean) => all.filter(f).length;
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label={pick({ en: 'Submissions', fr: 'Rendus' })} value={n((s) => DONE.includes(s as never))} icon={<SendIcon size={16} />} />
      <Stat label={pick({ en: 'To grade', fr: 'À noter' })} value={n((s) => s === 'submitted')} icon={<ClipboardList size={16} />} />
      <Stat label={pick({ en: 'In progress', fr: 'En cours' })} value={n((s) => s === 'in-progress')} icon={<Gauge size={16} />} />
      <Stat label={pick({ en: 'Not started (open)', fr: 'Non commencés (ouvertes)' })} value={n((s) => s === 'available')} icon={<Lock size={16} />} />
    </div>
  );
}

/** Per-activity counts for the cohort: submitted, in progress, not started, to grade. */
function ActivityCounts({ a }: { a: Activity }) {
  const { pick } = useI18n();
  const c = useCohort();
  const n = (f: (s: string) => boolean) => c.members.filter((m) => f(c.st(m, a.id))).length;
  const items = [
    { v: n((s) => DONE.includes(s as never)), l: { en: 'submitted', fr: 'rendus' }, c: 'text-ok' },
    { v: n((s) => s === 'in-progress'), l: { en: 'in progress', fr: 'en cours' }, c: 'text-accent' },
    { v: n((s) => s === 'available' || s === 'locked'), l: { en: 'not started', fr: 'non commencés' }, c: 'text-muted' },
    { v: n((s) => s === 'submitted'), l: { en: 'to grade', fr: 'à noter' }, c: 'text-warn' },
  ];
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
      {items.map((x, i) => <span key={i}><b className={cx('tabular-nums', x.c)}>{x.v}</b> {pick(x.l)}</span>)}
    </span>
  );
}

const RULES: ReleaseRule[] = ['manual', 'immediate', 'date', 'all'];

/** Per activity: release grades, and for activities with an answer key, the key link and its release rule. */
/** One click: release every correction and every grade of a Part, or of the whole course. */
function BulkRelease({ ids, label }: { ids: string[]; label: string }) {
  const { pick } = useI18n();
  const { grades, release, submissions } = useSession();
  const [msg, setMsg] = useState('');
  const keyed = ids.filter((i) => activityById(i)?.hasKey && !(((release.rule?.[i] ?? 'manual') === 'manual' || release.rule?.[i] === 'all') && release.released?.[i]));
  const pending = grades.filter((g) => ids.includes(g.activityId) && !g.released && gradeIsCurrent(g, submissions.find((s) => s.id === g.id)));
  const go = async () => {
    if (!window.confirm(pick({ en: `Release now, for ${label}: ${keyed.length} correction(s) and ${pending.length} grade(s)? Participants see them at once.`, fr: `Publier maintenant, pour ${label} : ${keyed.length} correction(s) et ${pending.length} note(s) ? Les participants les voient aussitôt.` }))) return;
    setMsg('…');
    try {
      if (keyed.length) await setRelease({ rule: Object.fromEntries(keyed.map((i) => [i, 'manual' as ReleaseRule])), released: Object.fromEntries(keyed.map((i) => [i, true])) }, release);
      if (pending.length) await releaseGrades(pending.map((g) => g.id));
      setMsg(pick({ en: 'Released', fr: 'Publié' }));
    } catch (e) { setMsg(String((e as { code?: string }).code ?? e)); }
  };
  return <span className="inline-flex items-center gap-2"><Button variant="ghost" className="py-1.5" disabled={!keyed.length && !pending.length} onClick={() => void go()}><SendIcon size={15} /> {pick({ en: 'Release all', fr: 'Tout publier' })}{ids.length > 1 && label.length > 3 ? ` · ${label}` : ''} ({keyed.length + pending.length})</Button>{msg && <span className="text-xs text-muted" role="status">{msg}</span>}</span>;
}

function ReleaseControls({ a }: { a: Activity }) {
  const { t, pick } = useI18n();
  const { grades, release, submissions } = useSession();
  const key = useKey(a.id, a.hasKey, null);
  const [msg, setMsg] = useState('');
  const pendingGrades = grades.filter((g) => g.activityId === a.id && !g.released && gradeIsCurrent(g, submissions.find((s) => s.id === g.id)));
  const rule = release.rule?.[a.id] ?? 'manual';
  const released = !!release.released?.[a.id];
  const date = release.date?.[a.id]?.toDate();
  const local = date ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
  const run = (p: Promise<unknown>) => { setMsg('…'); p.then(() => setMsg(''), (e) => setMsg(String(e.code ?? e))); };
  return (
    <div className="flex w-full flex-wrap items-center gap-2 pl-14 text-sm">
      <Button variant="secondary" className="py-1" disabled={!pendingGrades.length} onClick={() => run(releaseGrades(pendingGrades.map((g) => g.id)))}>
        {pick({ en: 'Release grades', fr: 'Publier les notes' })} ({pendingGrades.length})</Button>
      {a.hasKey && <>
        <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
        <span className="text-muted">{pick({ en: 'Correction:', fr: 'Correction :' })}</span>
        <LinkInput value={key?.url ?? ''} save={(v) => setKeyUrl(a.id, v)} />
        <span className={cx('text-xs', key?.items ? 'text-ok' : 'text-muted')}>{key?.items ? pick({ en: `${Object.keys(key.items).length} answers imported`, fr: `${Object.keys(key.items).length} réponses importées` }) : pick({ en: 'no answers imported', fr: 'aucune réponse importée' })}</span>
        <select value={rule} onChange={(e) => run(setRelease({ rule: { [a.id]: e.target.value as ReleaseRule } }))} aria-label={t('releaseRule')} className="rounded-lg border border-line bg-bg px-2 py-1.5">
          {RULES.map((r) => <option key={r} value={r}>{t('releaseRule')}: {t(`rule_${r}` as never)}</option>)}
        </select>
        {rule === 'date' && <input type="datetime-local" defaultValue={local} onBlur={(e) => e.target.value && run(setRelease({ date: { [a.id]: new Date(e.target.value) } }))} aria-label={t('rule_date')} className="rounded-lg border border-line bg-bg px-2 py-1" />}
        {rule === 'all' && <span className={cx('text-xs', released ? 'text-ok' : 'text-muted')}>{released ? pick({ en: 'Released: everyone has submitted', fr: 'Publiée : tout le monde a rendu' }) : pick({ en: 'Released automatically when the last participant submits (while this console is open)', fr: 'Publiée automatiquement quand le dernier participant rend (console ouverte)' })}</span>}
        {rule === 'manual' && <Button variant={released ? 'ghost' : 'primary'} className="py-1" disabled={!key?.url && !key?.items} onClick={() => run(setRelease({ released: { [a.id]: !released } }, release))}>
          {released ? pick({ en: 'Released · withdraw', fr: 'Publiée · retirer' }) : t('releaseCorrections')}</Button>}
      </>}
      {msg && <span className="text-xs text-muted" role="status">{msg}</span>}
    </div>
  );
}

export function AdminActivities() {
  const { t, pick } = useI18n();
  const { opened, setOpened: setOpenedRaw, removed, setRemoved: setRemovedRaw } = useSession();
  const [err, setErr] = useState('');
  const setOpened = (ids: string[], v: boolean) => { setErr(''); setOpenedRaw(ids, v).catch((e) => setErr(String(e.code ?? e))); };
  const setRemoved = (ids: string[], v: boolean) => { setErr(''); setRemovedRaw(ids, v).catch((e) => setErr(String(e.code ?? e))); };
  const inCourse = activities.length - removed.size;
  const ids = (f: (a: Activity) => boolean) => activities.filter(f).map((a) => a.id);
  return (
    <>
      <PageHeader title={t('navAdminActivities')}>{pick({ en: 'Open an activity to let every approved participant answer it. A closed activity stays visible to them, greyed out, and still counts in their progress. "Remove from course" hides an activity from participants completely and leaves it out of their progress and certificate count; work already submitted stays and comes back if you add the activity again.', fr: 'Ouvrez une activité pour que chaque participant validé puisse y répondre. Une activité fermée reste visible pour eux, grisée, et compte toujours dans leur progression. « Retirer du cours » cache complètement une activité aux participants et la sort de leur progression et du calcul du certificat ; le travail déjà rendu est conservé et revient si vous remettez l’activité.' })}</PageHeader>
      <CohortSummary />
      {err && <Card className="mb-4 p-4 text-sm text-red-600" ><span role="alert">{err}</span></Card>}
      <Card className="mb-4 flex flex-wrap items-center gap-2 p-4">
        <Button variant="secondary" onClick={() => setOpened(ids(() => true), true)}><Unlock size={16} /> {t('openAll')}</Button>
        <Button variant="secondary" onClick={() => setOpened(ids(() => true), false)}><Lock size={16} /> {t('closeAll')}</Button>
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
        <Button variant="ghost" onClick={() => setOpened(ids((a) => a.kind === 'lab'), true)}>{t('open')}: {t('bulkLabs')}</Button>
        <Button variant="ghost" onClick={() => setOpened(ids((a) => a.kind !== 'lab'), true)}>{t('open')}: {t('bulkExercises')}</Button>
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
        <BulkRelease ids={activities.map((a) => a.id)} label={pick({ en: 'Whole course', fr: 'Tout le cours' })} />
        <span className="w-full text-sm text-muted sm:ml-auto sm:w-auto" data-in-course>{pick({ en: `${inCourse} of ${activities.length} activities in the course`, fr: `${inCourse} activités sur ${activities.length} dans le cours` })}{removed.size > 0 && <> · <button className="font-semibold text-accent hover:underline" onClick={() => setRemoved([...removed], false)}>{pick({ en: 'Add all back', fr: 'Tout remettre' })}</button></>}</span>
      </Card>
      <div className="space-y-4">{modules.map((m) => {
        const acts = activitiesOf(m.id);
        const allOpen = acts.every((a) => opened[a.id]);
        const allOut = acts.every((a) => removed.has(a.id));
        return (
          <Card key={m.id} className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-line bg-raised/60 px-4 py-3">
              <PartTile id={m.id} size="sm" /><span className="flex-1 font-semibold">{pick(m.title)}</span>
              <BulkRelease ids={acts.map((a) => a.id)} label={m.id} />
              <ScheduleEditor ids={acts.map((a) => a.id)} label={pick({ en: 'Dates for the whole Part', fr: 'Dates pour toute la Partie' })} />
              <Button variant="ghost" className="py-1.5" onClick={() => setRemoved(acts.map((a) => a.id), !allOut)}>{allOut ? <><Eye size={15} /> {pick({ en: 'Add Part back', fr: 'Remettre la Partie' })}</> : <><EyeOff size={15} /> {pick({ en: 'Remove Part', fr: 'Retirer la Partie' })}</>}</Button>
              <Button variant="secondary" className="py-1.5" onClick={() => setOpened(acts.map((a) => a.id), !allOpen)}>{allOpen ? <><Lock size={15} /> {t('closeAll')}</> : <><Unlock size={15} /> {t('openModule')}</>}</Button>
            </div>
            <ul className="divide-y divide-line">{acts.map((a) => { const out = removed.has(a.id); return (
              <li key={a.id} className={cx('flex flex-wrap items-center gap-3 px-4 py-3', out && 'bg-raised/50')} data-removed={out || undefined}>
                <label className="relative inline-flex cursor-pointer items-center" title={opened[a.id] ? t('open') : t('closed')}>
                  <input type="checkbox" className="peer sr-only" checked={!!opened[a.id]} onChange={(e) => setOpened([a.id], e.target.checked)} aria-label={`${a.id} ${opened[a.id] ? t('open') : t('closed')}`} />
                  <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-accent" /><span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                </label>
                <span className="font-mono text-sm font-semibold text-muted">{bare(a.id)}</span>
                <span className={cx('min-w-[12rem] flex-1 text-sm', out && 'text-muted line-through')}>{pick(a.title)}</span>
                {out && <span className="rounded-full bg-line px-2 py-0.5 text-xs font-semibold text-muted">{pick({ en: 'Not in course', fr: 'Hors du cours' })}</span>}
                <button onClick={() => setRemoved([a.id], !out)} data-remove={a.id} className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-sm text-muted hover:bg-raised hover:text-ink">{out ? <><Eye size={14} /> {pick({ en: 'Add back', fr: 'Remettre' })}</> : <><EyeOff size={14} /> {pick({ en: 'Remove from course', fr: 'Retirer du cours' })}</>}</button>
                {a.hasKey && <Link to={`/course/${courseNow()}/activity/${a.id}`} className="text-sm font-semibold text-accent hover:underline">{pick({ en: 'View with answers', fr: 'Voir avec les réponses' })}</Link>}
                <ActivityCounts a={a} />
                <ReleaseControls a={a} />
                <ScheduleEditor ids={[a.id]} />
                <PerPerson a={a} />
              </li>); })}</ul>
          </Card>);
      })}</div>
    </>
  );
}

const ago = (ms: number, fr: boolean) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 1 ? (fr ? 'à l’instant' : 'just now') : m < 60 ? (fr ? `il y a ${m} min` : `${m} min ago`) : (fr ? `il y a ${Math.floor(m / 60)} h` : `${Math.floor(m / 60)} h ago`); };
const filled = (x?: Submission) => Object.values(parseAnswers(x)).filter((v) => v !== '' && v !== null && v !== undefined && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && !Array.isArray(v) && !Object.values(v as object).some(Boolean))).length;

/** Live view for the classroom: who has started, saved and submitted one activity, updated in real time. */
export function AdminLive() {
  const { pick, lang } = useI18n();
  const c = useCohort();
  const fr = lang === 'fr';
  const firstOpen = activities.find((a) => c.opened[a.id])?.id ?? activities[0].id;
  const [aid, setAid] = useState<string>('');
  const id = aid || firstOpen;
  const a = activityById(id)!;
  const [hide, setHide] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const byKey = new Map(c.submissions.map((x) => [`${x.uid}__${x.activityId}`, x]));
  const order: Record<string, number> = { 'in-progress': 0, available: 1, locked: 3, submitted: 2, corrected: 2 };
  const rows = c.members.map((m) => ({ m, st: c.st(m, id), sub: byKey.get(`${m.id}__${id}`) }))
    .sort((x, y) => (order[x.st] ?? 4) - (order[y.st] ?? 4) || x.m.name.localeCompare(y.m.name));
  const n = (f: (s: string) => boolean) => rows.filter((r) => f(r.st)).length;
  const sub = n((s) => s === 'submitted' || s === 'corrected'), prog = n((s) => s === 'in-progress'), todo = n((s) => s === 'available'), shut = n((s) => s === 'locked');
  const stale = (r: typeof rows[number]) => r.st === 'in-progress' && !!r.sub?.updatedAt && now - r.sub.updatedAt.toMillis() > 10 * 60000;
  const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
  const tone: Record<string, string> = { submitted: 'border-ok/50 bg-ok-soft/50', corrected: 'border-ok/50 bg-ok-soft/50', 'in-progress': 'border-warn/50 bg-warn/10', available: 'border-line bg-surface', locked: 'border-dashed border-line bg-raised/50 opacity-60' };
  return (
    <>
      <PageHeader title={pick({ en: 'Live class view', fr: 'Vue en direct de la classe' })}>{pick({ en: 'Follow one activity during class: who has started, how far they are and who has submitted. It updates by itself.', fr: 'Suivez une activité pendant le cours : qui a commencé, où en est chacun et qui a rendu. La page se met à jour toute seule.' })}</PageHeader>
      <Card className="mb-4 flex flex-wrap items-center gap-3 p-4">
        <label className="flex min-w-0 max-w-full items-center gap-2 text-sm"><span className="text-muted">{pick({ en: 'Activity', fr: 'Activité' })}</span>
          <select value={id} onChange={(e) => setAid(e.target.value)} className="min-w-0 max-w-[26rem] flex-1 rounded-lg border border-line bg-surface px-2 py-1.5 text-sm">
            {modules.map((mod) => <optgroup key={mod.id} label={`${mod.id} · ${pick(mod.title)}`}>{activitiesOf(mod.id).map((x) => <option key={x.id} value={x.id}>{x.id} · {pick(x.title)}{c.opened[x.id] ? '' : fr ? ' (fermée pour tous)' : ' (closed for everyone)'}</option>)}</optgroup>)}
          </select></label>
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> {pick({ en: 'Initials only (for the projector)', fr: 'Initiales seulement (pour le projecteur)' })}</label>
        <Link to="/admin/grading" className="text-sm text-accent underline">{pick({ en: 'Grade submissions', fr: 'Corriger les rendus' })}</Link>
      </Card>
      {c.members.length === 0 ? <Card className="p-8 text-center text-muted">{pick({ en: 'No approved participant yet.', fr: 'Aucun participant validé pour le moment.' })}</Card> : <>
      <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={pick({ en: 'Submitted', fr: 'Rendus' })} value={`${sub} / ${rows.length}`} />
        <Stat label={pick({ en: 'Working on it', fr: 'En cours' })} value={String(prog)} />
        <Stat label={pick({ en: 'Not started', fr: 'Pas commencé' })} value={String(todo)} />
        <Stat label={pick({ en: 'Closed for them', fr: 'Fermée pour eux' })} value={String(shut)} />
      </div>
      <div className="mb-5"><ProgressBar value={pct(sub, rows.length - shut)} /></div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{rows.map(({ m, st, sub: x }) => (
        <li key={m.id} className={cx('rounded-xl border p-3', tone[st] ?? 'border-line', stale({ m, st, sub: x }) && 'ring-2 ring-red-500/60')}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0"><div className="truncate font-semibold">{hide ? initials(m.name) : m.name}</div>{!hide && <div className="truncate text-xs text-muted">{m.organisation || m.email}</div>}</div>
            <StatusChip status={st} />
          </div>
          <div className="mt-2 text-xs text-muted">
            {x ? <>{pick({ en: `Answers filled: ${filled(x)}`, fr: `Réponses remplies : ${filled(x)}` })} · {x.status === 'submitted' && x.submittedAt ? pick({ en: 'submitted ', fr: 'rendu ' }) + ago(now - x.submittedAt.toMillis(), fr) : x.updatedAt ? pick({ en: 'last saved ', fr: 'dernier enregistrement ' }) + ago(now - x.updatedAt.toMillis(), fr) : ''}</> : st === 'locked' ? pick({ en: 'Activity closed for this person', fr: 'Activité fermée pour cette personne' }) : pick({ en: 'Has not opened it yet', fr: 'Ne l’a pas encore ouverte' })}
            {stale({ m, st, sub: x }) && <div className="mt-1 font-semibold text-red-600">{pick({ en: 'No progress for 10 min: maybe stuck?', fr: 'Aucun progrès depuis 10 min : bloqué ?' })}</div>}
          </div>
        </li>))}</ul>
      <p className="mt-4 text-xs text-muted">{pick({ en: `${bare(a.id)}: answers are saved automatically every few seconds while participants type.`, fr: `${a.id} : les réponses s’enregistrent automatiquement toutes les quelques secondes pendant la saisie.` })}</p>
      </>}
    </>
  );
}

export function AdminGrading() {
  const { t, pick } = useI18n();
  const c = useCohort();
  const { grades } = useSession();
  const [tab, setTab] = useState<'todo' | 'done' | 'sum' | 'cmp'>(() => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('tab') === 'summary' ? 'sum' : 'todo');
  const subOf = (id: string) => c.submissions.find((x) => x.id === id);
  const [selId, setSelId] = useState('');
  const [msg, setMsg] = useState('');
  // A grade belongs to one attempt: a new attempt goes back to “To grade”.
  const gradeOf = (id: string) => grades.find((g) => g.id === id && gradeIsCurrent(g, subOf(id)));
  const graded = c.submissions.filter((x) => gradeOf(x.id) && c.members.some((m) => m.id === x.uid));
  const [partF, setPartF] = useState('');
  // Grouped by Part, then activity, then participant name.
  const list = (tab === 'todo' ? c.queue.filter((x) => !gradeOf(x.id)) : graded)
    .filter((x) => !partF || x.activityId.startsWith(partF + '-'))
    .sort((x, y) => x.activityId.localeCompare(y.activityId, undefined, { numeric: true }) || c.nameOf(x.uid).localeCompare(c.nameOf(y.uid)));
  const parts = [...new Set((tab === 'todo' ? c.queue.filter((x) => !gradeOf(x.id)) : graded).map((x) => x.activityId.split('-')[0]))].sort();
  // ?s=submissionId (from a notification): open that participant's submission, in whichever tab it is.
  const [sp] = useSearchParams();
  const wanted = sp.get('s') ?? '';
  useEffect(() => {
    if (!wanted || !subOf(wanted)) return;
    setSelId(wanted); setTab(gradeOf(wanted) ? 'done' : 'todo');
    if (window.innerWidth < 1024) setTimeout(() => document.getElementById('grade-detail')?.scrollIntoView({ block: 'start' }), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, !!subOf(wanted)]);
  const item = list.find((x) => x.id === selId) ?? list[0];
  // Keyboard: J / K (or the down / up arrows with Alt) go to the next / previous submission of the list.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (tab === 'sum' || tab === 'cmp' || e.ctrlKey || e.metaKey || (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable))) return;
      const k = e.key.toLowerCase(); const dir = k === 'j' || (e.altKey && k === 'arrowdown') ? 1 : k === 'k' || (e.altKey && k === 'arrowup') ? -1 : 0;
      if (!dir || !list.length) return;
      e.preventDefault();
      const i = Math.max(0, list.findIndex((x) => x.id === item?.id));
      const nx = list[Math.min(list.length - 1, Math.max(0, i + dir))];
      setSelId(nx.id); setMsg('');
      document.querySelector(`[data-grade-item="${nx.id}"]`)?.scrollIntoView({ block: 'nearest' });
    };
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on);
  });
  const a = item ? activityById(item.activityId) : undefined;
  const key = useKey(a?.id ?? '-', !!a?.hasKey, null);
  const keyItems = key?.items && Object.keys(key.items).length ? (key.items as Record<string, KeyItem>) : undefined;
  const answers = useMemo(() => parseAnswers(item), [item]);
  const qs = useMemo(() => (a?.content ? questionsOf(a.content) : []), [a]);
  const verdicts = useMemo(() => Object.fromEntries(qs.map((q) => [q.id, checkOne(q, answers[q.id], keyItems?.[q.id])])), [qs, answers, keyItems]);
  const proposal = useMemo(() => (keyItems ? propose(qs, answers, keyItems, verdicts) : undefined), [qs, answers, keyItems, verdicts]);
  return (
    <>
      <PageHeader title={t('navAdminGrading')}>{pick({ en: 'Grade each submission with the rubric, add a comment, then release it. Participants see nothing until you release.', fr: 'Notez chaque rendu avec la grille, ajoutez un commentaire, puis publiez. Les participants ne voient rien avant la publication.' })}</PageHeader>
      <div className="mb-4 flex max-w-full overflow-x-auto rounded-lg border border-line bg-surface p-0.5 text-sm w-fit [&>button]:shrink-0" role="tablist">
        {([['todo', { en: 'To grade', fr: 'À noter' }, c.queue.filter((x) => !gradeOf(x.id)).length], ['done', { en: 'Graded', fr: 'Notés' }, graded.length]] as const).map(([id, l, n]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setMsg(''); }} className={cx('flex items-center gap-2 rounded-md px-3 py-1.5', tab === id ? 'bg-brand font-semibold text-white' : 'text-muted hover:text-ink')}>{pick(l)} <span className={cx('rounded-full px-1.5 text-xs tabular-nums', tab === id ? 'bg-white/25' : 'bg-raised')}>{n}</span></button>))}
        <button role="tab" aria-selected={tab === 'sum'} data-grade-summary onClick={() => { setTab('sum'); setMsg(''); }} className={cx('flex items-center gap-2 rounded-md px-3 py-1.5', tab === 'sum' ? 'bg-brand font-semibold text-white' : 'text-muted hover:text-ink')}>{pick({ en: 'Marks summary', fr: 'Synthèse des notes' })}</button>
        <button role="tab" aria-selected={tab === 'cmp'} data-grade-compare onClick={() => { setTab('cmp'); setMsg(''); }} className={cx('flex items-center gap-2 rounded-md px-3 py-1.5', tab === 'cmp' ? 'bg-brand font-semibold text-white' : 'text-muted hover:text-ink')}>{pick({ en: 'Compare answers', fr: 'Comparer les réponses' })}</button>
      </div>
      {tab === 'sum' ? <MarksSummary /> : tab === 'cmp' ? <CompareAnswers /> : <>
      {parts.length > 1 && <div className="mb-4 flex flex-wrap gap-1.5 text-sm" data-grade-parts>
        {['', ...parts].map((pp) => <button key={pp || 'all'} onClick={() => setPartF(pp)} aria-pressed={partF === pp} className={cx('rounded-full border px-3 py-1', partF === pp ? 'border-accent bg-accent-soft font-semibold' : 'border-line hover:bg-raised')}>{pp || pick({ en: 'All Parts', fr: 'Toutes les Parties' })}</button>)}</div>}
      {msg && <div className="mb-4 rounded-lg bg-ok-soft px-4 py-2 text-sm text-ok" role="status">{msg}</div>}
      {!item || !a ? <Card className="p-8 text-center text-muted">{tab === 'todo' ? pick({ en: 'No submission waiting. Submitted work appears here as soon as a participant clicks Submit.', fr: 'Aucun rendu en attente. Les travaux rendus apparaissent ici dès qu’un participant clique sur Soumettre.' }) : pick({ en: 'Nothing graded yet.', fr: 'Rien de noté pour le moment.' })}</Card> : (
      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <Card className="h-fit overflow-hidden"><ul className="divide-y divide-line" data-grade-list>{list.map((q, i) => { const g = gradeOf(q.id); const prev = list[i - 1]; const pa = q.activityId.split('-')[0]; const act = activityById(q.activityId); const mod = modules.find((m) => m.id === pa); return (
          <li key={q.id}>
            {(!prev || prev.activityId.split('-')[0] !== pa) && <div className="bg-raised px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-muted" data-grade-part={pa}>{pa}{mod ? ` · ${pick(mod.title)}` : ''}</div>}
            {(!prev || prev.activityId !== q.activityId) && <div className="border-b border-line bg-raised/40 px-4 py-1.5 text-xs font-semibold"><span className="font-mono">{bare(q.activityId)}</span>{act ? ` · ${pick(act.title)}` : ''} <span className="font-normal text-muted">({list.filter((y) => y.activityId === q.activityId).length})</span></div>}
            <button data-grade-item={q.id} onClick={() => { setSelId(q.id); setMsg(''); }} className={cx('w-full px-4 py-3 text-left text-sm', q.id === item.id ? 'bg-accent-soft' : 'hover:bg-raised')}>
            <div className="flex items-center gap-2 font-semibold">{c.nameOf(q.uid)}{g && <span className="ml-auto tabular-nums">{g.grade}/20</span>}</div>
            <div className="text-xs text-muted"><span className="font-mono">{bare(q.activityId)}</span> · {when(q)}{g && <> · {g.released ? pick({ en: 'grade released', fr: 'note publiée' }) : pick({ en: 'grade not released', fr: 'note non publiée' })}{g.correction && pick({ en: ' · correction released', fr: ' · correction publiée' })}</>}</div></button></li>); })}</ul></Card>
        <Card className="min-w-0 scroll-mt-20 p-5" id="grade-detail">
          <div className="flex flex-wrap items-center gap-2"><PersonName uid={item.uid} name={c.nameOf(item.uid)} /><StatusChip status={gradeOf(item.id)?.released ? 'corrected' : 'submitted'} /></div>
          <div className="mt-1 text-sm text-muted">{bare(a.id)} · {pick(a.title)} · {when(item)}{(item.attempt ?? 1) > 1 && <> · {pick({ en: `attempt ${item.attempt}`, fr: `tentative ${item.attempt}` })}</>}</div>
          <GradeForm key={item.id + (item.attempt ?? 1) + (item.submittedAt?.toMillis() ?? '')} proposal={proposal} sub={item} existing={gradeOf(item.id)} previous={grades.find((g) => g.id === item.id)} setMsg={setMsg} onSaved={() => { setTab('done'); setSelId(item.id); }} />
          <details className="mt-6 rounded-xl border border-line" open>
            <summary className="cursor-pointer px-4 py-3 font-semibold">{pick({ en: 'Participant’s answers', fr: 'Réponses du participant' })}</summary>
            <div className="border-t border-line p-4">{keyItems ? <p className="mb-2 text-sm text-muted">{pick({ en: 'Under each answer: the automatic check, then the model answer. Only you see them.', fr: 'Sous chaque réponse : la vérification automatique, puis la réponse modèle. Vous seul les voyez.' })}</p> : a.hasKey ? <p className="mb-2 text-sm text-muted">{pick({ en: 'Load the answer key file in Settings → Answer keys and question bank to see the automatic checks and model answers here.', fr: 'Chargez le fichier des corrigés dans Paramètres → Corrigés et banque de questions pour voir ici les vérifications automatiques et les réponses modèles.' })}</p> : null}
              {a.content && <ContentRenderer key={item.id} blocks={a.content} answers={answers} readOnly corrections={keyItems} verdicts={keyItems ? verdicts : undefined} />}</div>
          </details>
        </Card>
      </div>)}
      </>}
    </>
  );
}

function GradeForm({ sub, existing, previous, onSaved, setMsg, proposal }: { sub: Submission; existing?: Grade; previous?: Grade; onSaved: () => void; setMsg: (m: string) => void; proposal?: Proposal }) {
  const { t, pick } = useI18n();
  const rubric = [t('rub1'), t('rub2'), t('rub3'), t('rub4')];
  const [r, setR] = useState<number[]>(existing?.rubric ?? [-1, -1, -1, -1]);
  const sum = r.every((x) => x >= 0) ? r.reduce((a, b) => a + b, 0) : null;
  const [grade, setGrade] = useState(existing ? String(existing.grade) : '');
  const [touched, setTouched] = useState(!!existing);
  const [feedback, setFeedback] = useState(existing?.feedback ?? '');
  const [corr, setCorr] = useState(!!existing?.correction);
  const { release } = useSession();
  const aid = sub.activityId; const rule = release.rule?.[aid] ?? 'manual';
  const forAll = rule === 'immediate' || (rule === 'date' && !!release.date?.[aid] && release.date[aid].toMillis() < Date.now()) || (['manual', 'all'].includes(rule) && !!release.released?.[aid]);
  const hasKey = !!activityById(aid)?.hasKey;
  const shown = touched ? grade : sum !== null ? String(sum) : grade;
  const value = Number(shown.replace(',', '.'));
  const valid = shown.trim() !== '' && !Number.isNaN(value) && value >= 0 && value <= 20;
  const save = async (released: boolean) => {
    if (!valid) { setMsg(pick({ en: 'Enter a grade between 0 and 20.', fr: 'Saisissez une note entre 0 et 20.' })); return; }
    setMsg('…');
    onSaved(); // move to the Graded tab first, so this form stays on screen when the grade arrives
    try {
      await saveGrade(sub.uid, sub.activityId, { grade: Math.round(value * 10) / 10, rubric: r.map((x) => Math.max(0, x)), feedback: feedback.trim(), released, attempt: sub.attempt ?? 1, correction: corr }, previous);
      setMsg((released ? pick({ en: 'Saved. The grade is released to the participant.', fr: 'Enregistré. La note est publiée au participant.' }) : pick({ en: 'Saved. The grade is not visible to the participant yet.', fr: 'Enregistré. La note n’est pas encore visible par le participant.' }))
        + (corr && !forAll ? ' ' + pick({ en: 'The correction is released to this participant.', fr: 'La correction est publiée à ce participant.' }) : ''));
    } catch (e) { setMsg(String((e as { code?: string }).code ?? e)); }
  };
  const applyProposal = () => { if (!proposal) return; setR([...proposal.marks]); setTouched(false); setFeedback(pick(proposal.comment)); };
  return (
    <div className="mt-5">
      {proposal && (
        <div className="mb-5 rounded-xl border border-accent/40 bg-accent-soft/50 p-4" data-proposal>
          <div className="flex flex-wrap items-center gap-2"><Sparkles size={16} className="text-accent" aria-hidden /><span className="font-semibold">{pick({ en: 'Proposed marks', fr: 'Notes proposées' })}</span>
            <span className="rounded-full bg-accent px-2 text-sm font-bold tabular-nums text-accent-ink">{proposal.marks.reduce((x, y) => x + y, 0)}/20</span></div>
          <ul className="mt-2 space-y-1 text-sm">{rubric.map((label, k) => (
            <li key={label} className="flex gap-2"><span className="w-6 shrink-0 text-right font-bold tabular-nums">{proposal.marks[k]}</span><span className="min-w-0"><span className="font-medium">{label}</span> <span className="text-muted">· {pick(proposal.basis[k])}</span></span></li>))}</ul>
          <div className="mt-3 flex flex-wrap items-center gap-3"><Button variant="secondary" onClick={applyProposal}>{pick({ en: 'Use these marks and comment', fr: 'Utiliser ces notes et ce commentaire' })}</Button>
            <span className="text-xs text-muted">{pick({ en: 'Fills the rubric and the comment below. You can change everything before saving.', fr: 'Remplit la grille et le commentaire ci-dessous. Vous pouvez tout modifier avant d’enregistrer.' })}</span></div>
        </div>)}
      <div className="font-semibold">{t('rubric')} <span className="text-sm font-normal text-muted">(4 × 5 = 20)</span></div>
      <div className="mt-2 space-y-2">{rubric.map((label, k) => (
        <div key={label} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{label}</span>
          <div className="flex gap-1" role="radiogroup" aria-label={label}>{[0, 1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={r[k] === n} onClick={() => setR(r.map((x, i) => (i === k ? n : x)))} className={cx('grid h-8 w-8 place-items-center rounded-md border', r[k] === n ? 'border-accent bg-accent text-accent-ink' : 'border-line hover:bg-raised')}>{n}</button>))}</div></div>))}</div>
      <div className="mt-5 grid gap-3 sm:grid-cols-[8rem_1fr]">
        <label className="text-sm font-medium">{t('grade')} / 20<input value={shown} onChange={(e) => { setGrade(e.target.value); setTouched(true); }} inputMode="decimal" className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" /></label>
        <label className="text-sm font-medium">{t('comment')}<textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} maxLength={5000} className="mt-1 min-h-[90px] w-full rounded-lg border border-line bg-bg px-3 py-2" /></label>
      </div>
      {hasKey && (forAll
        ? <p className="mt-4 rounded-lg bg-ok-soft px-3 py-2 text-sm text-ok">{pick({ en: 'The correction of this activity is already released to everyone (Activities page).', fr: 'La correction de cette activité est déjà publiée pour tous (page Activités).' })}</p>
        : <label className="mt-4 flex items-start gap-2 rounded-lg border border-line px-3 py-2 text-sm" data-corr>
            <input type="checkbox" checked={corr} onChange={(e) => setCorr(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]" />
            <span><b>{pick({ en: 'Release the correction to this participant', fr: 'Publier la correction à ce participant' })}</b><span className="block text-muted">{pick({ en: 'They see the expected answers and ✓/✗ under their own answers. Others see nothing until you release the correction for everyone in Activities.', fr: 'Il voit les réponses attendues et ✓/✗ sous ses propres réponses. Les autres ne voient rien tant que vous ne publiez pas la correction pour tous dans Activités.' })}</span></span>
          </label>)}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={() => save(true)}>{pick({ en: 'Save and release the grade', fr: 'Enregistrer et publier la note' })}</Button>
        <Button variant="secondary" onClick={() => save(false)}>{pick({ en: 'Save without releasing the grade', fr: 'Enregistrer sans publier la note' })}</Button>
      </div>
      {previous && previous !== existing && (previous.attempt ?? 1) !== (sub.attempt ?? 1) && <p className="mt-2 text-xs text-muted">{pick({ en: `Attempt ${previous.attempt ?? 1} was graded ${previous.grade}/20. Saving replaces it; the earlier grade stays in the activity log.`, fr: `La tentative ${previous.attempt ?? 1} a été notée ${previous.grade}/20. Enregistrer la remplace ; l’ancienne note reste dans le journal des actions.` })}</p>}
      <AttemptsPanel uid={sub.uid} activityId={sub.activityId} sub={sub} grade={existing ?? previous} onDone={setMsg} />
    </div>
  );
}

const toLocal = (ms?: number) => { if (!ms) return ''; const d = new Date(ms); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
export const fmtWhen = (ms: number, fr: boolean) => new Date(ms).toLocaleString(fr ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Planned opening and closing dates for one activity, or for every activity of a Part. */
function ScheduleEditor({ ids, label }: { ids: string[]; label?: string }) {
  const { pick, lang } = useI18n();
  const { schedule } = useSession();
  const fr = lang === 'fr';
  const first = schedule[ids[0]] ?? {};
  const same = ids.every((i) => (schedule[i]?.from?.toMillis() ?? 0) === (first.from?.toMillis() ?? 0) && (schedule[i]?.until?.toMillis() ?? 0) === (first.until?.toMillis() ?? 0));
  const [show, setShow] = useState(false);
  const [from, setFrom] = useState(''); const [until, setUntil] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { if (show) { setFrom(same ? toLocal(first.from?.toMillis()) : ''); setUntil(same ? toLocal(first.until?.toMillis()) : ''); setErr(''); } }, [show]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (f: string, u: string) => {
    const fd = f ? new Date(f) : null, ud = u ? new Date(u) : null;
    if (fd && ud && ud <= fd) { setErr(pick({ en: 'The closing date must be after the opening date.', fr: 'La date de fermeture doit suivre la date d’ouverture.' })); return; }
    try { await Promise.all(ids.map((i) => setSchedule(i, fd, ud))); setShow(false); } catch (e) { setErr(String((e as { code?: string }).code ?? e)); }
  };
  const now = Date.now();
  const chip = ids.length === 1 && (first.from || first.until) ? [
    first.from && first.from.toMillis() > now ? pick({ en: 'opens ', fr: 'ouvre ' }) + fmtWhen(first.from.toMillis(), fr) : '',
    first.until ? (first.until.toMillis() > now ? pick({ en: 'closes ', fr: 'ferme ' }) : pick({ en: 'closed ', fr: 'fermée ' })) + fmtWhen(first.until.toMillis(), fr) : '',
  ].filter(Boolean).join(' · ') : '';
  return (
    <div className={ids.length === 1 ? 'w-full sm:w-auto' : ''}>
      <button onClick={() => setShow(!show)} aria-expanded={show} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-muted hover:bg-raised hover:text-ink">
        <CalendarClock size={15} /> {label ?? pick({ en: 'Dates', fr: 'Dates' })}{chip && <span className="rounded-full bg-accent-soft px-2 text-xs font-semibold text-accent">{chip}</span>}
      </button>
      {show && (
        <div className="mt-2 flex flex-wrap items-end gap-3 rounded-xl border border-line bg-raised/40 p-3">
          <label className="text-sm"><span className="mb-1 block text-xs text-muted">{pick({ en: 'Opens automatically at', fr: 'Ouvre automatiquement le' })}</span><input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-1 text-sm" /></label>
          <label className="text-sm"><span className="mb-1 block text-xs text-muted">{pick({ en: 'Closes automatically at', fr: 'Ferme automatiquement le' })}</span><input type="datetime-local" value={until} onChange={(e) => setUntil(e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-1 text-sm" /></label>
          <Button className="py-1.5" onClick={() => void save(from, until)}>{pick({ en: 'Save', fr: 'Enregistrer' })}</Button>
          <Button variant="ghost" className="py-1.5" onClick={() => void save('', '')}>{pick({ en: 'Remove dates', fr: 'Retirer les dates' })}</Button>
          <p className="w-full text-xs text-muted">{pick({ en: 'Leave a field empty for no date. The switch still works: switching off cancels a planned opening. When it closes, drafts are kept but can no longer be changed.', fr: 'Laissez un champ vide pour ne pas fixer de date. L’interrupteur fonctionne toujours : l’éteindre annule une ouverture prévue. À la fermeture, les brouillons sont conservés mais ne peuvent plus être modifiés.' })}</p>
          {err && <p role="alert" className="w-full text-sm text-red-600">{err}</p>}
        </div>)}
    </div>
  );
}

type Choice = 'all' | 'open' | 'closed';
const choiceOf = (acc: Record<string, boolean> | undefined, aid: string): Choice => acc && aid in acc ? (acc[aid] ? 'open' : 'closed') : 'all';

/** Follow everyone / open for this person / closed for this person. */
function AccessSelect({ uid, aid, label }: { uid: string; aid: string; label: string }) {
  const { pick } = useI18n();
  const { access, opened } = useSession();
  const [err, setErr] = useState('');
  const v = choiceOf(access[uid], aid);
  return (
    <span className="inline-flex items-center gap-2">
      <select aria-label={label} value={v} onChange={(e) => { setErr(''); const c = e.target.value as Choice; setAccess([uid], aid, c === 'all' ? null : c === 'open').catch((x) => setErr(String(x.code ?? x))); }}
        className={cx('rounded-lg border bg-surface px-2 py-1 text-sm', v === 'all' ? 'border-line' : v === 'open' ? 'border-ok text-ok' : 'border-red-500 text-red-600')}>
        <option value="all">{pick({ en: `Like everyone (${opened[aid] ? 'open' : 'closed'})`, fr: `Comme tout le monde (${opened[aid] ? 'ouverte' : 'fermée'})` })}</option>
        <option value="open">{pick({ en: 'Open for this person', fr: 'Ouverte pour cette personne' })}</option>
        <option value="closed">{pick({ en: 'Closed for this person', fr: 'Fermée pour cette personne' })}</option>
      </select>
      {err && <span role="alert" className="text-xs text-red-600">{err}</span>}
    </span>
  );
}

/** Per-participant exceptions for one activity (Activities page). */
function PerPerson({ a }: { a: Activity }) {
  const { pick } = useI18n();
  const { members, access } = useSession();
  const [show, setShow] = useState(false);
  const [q, setQ] = useState('');
  const n = members.filter((m) => choiceOf(access[m.id], a.id) !== 'all').length;
  if (!members.length) return null;
  const rows = members.filter((m) => (m.name + ' ' + m.email + ' ' + m.organisation).toLowerCase().includes(q.toLowerCase()));
  const all = (v: boolean | null) => setAccess(rows.map((m) => m.id), a.id, v);
  return (
    <div className="w-full sm:w-auto">
      <button onClick={() => setShow(!show)} aria-expanded={show} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-muted hover:bg-raised hover:text-ink">
        <UsersIcon size={15} /> {pick({ en: 'Per participant', fr: 'Par participant' })}{n > 0 && <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-white">{n}</span>}
      </button>
      {show && (
        <div className="mt-2 w-full rounded-xl border border-line bg-raised/40 p-3 sm:min-w-[32rem]">
          <p className="mb-2 text-xs text-muted">{pick({ en: 'Exceptions to the setting for everyone. “Open for this person” works even when the activity is closed for the others.', fr: 'Exceptions au réglage pour tous. « Ouverte pour cette personne » fonctionne même si l’activité est fermée pour les autres.' })}</p>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick({ en: 'Search', fr: 'Rechercher' })} className="w-44 rounded-lg border border-line bg-surface px-2 py-1 text-sm" />
            <span className="text-xs text-muted">{pick({ en: 'For the list shown:', fr: 'Pour la liste affichée :' })}</span>
            <Button variant="ghost" className="py-1 text-xs" onClick={() => all(true)}>{pick({ en: 'Open', fr: 'Ouvrir' })}</Button>
            <Button variant="ghost" className="py-1 text-xs" onClick={() => all(false)}>{pick({ en: 'Close', fr: 'Fermer' })}</Button>
            <Button variant="ghost" className="py-1 text-xs" onClick={() => all(null)}>{pick({ en: 'Like everyone', fr: 'Comme tout le monde' })}</Button>
          </div>
          <ul className="max-h-72 space-y-1 overflow-y-auto">{rows.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="min-w-0 truncate">{m.name} <span className="text-xs text-muted">{m.organisation}</span></span><AccessSelect uid={m.id} aid={a.id} label={`${a.id} ${m.name}`} /></li>))}</ul>
        </div>)}
    </div>
  );
}

/** All activities for one participant (Participants page). */
function MemberAccess({ m }: { m: Member }) {
  const { pick } = useI18n();
  const { submissions, grades } = useSession();
  const [att, setAtt] = useState<string | null>(null);
  return (
    <div className="py-2">
      <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">{activities.map((a) => (
        <div key={a.id} className="flex items-center justify-between gap-2 text-sm"><span className="min-w-0 truncate"><span className="font-mono text-xs font-semibold text-muted">{bare(a.id)}</span> {pick(a.title)}</span>
          <span className="flex shrink-0 items-center gap-1"><button onClick={() => setAtt(att === a.id ? null : a.id)} aria-expanded={att === a.id} className="rounded-md px-1.5 py-1 text-xs text-muted hover:bg-raised hover:text-ink">{pick({ en: 'Attempts', fr: 'Tentatives' })}</button><AccessSelect uid={m.id} aid={a.id} label={`${a.id} ${m.name}`} /></span></div>))}
      </div>
      {att && <AttemptsPanel uid={m.id} activityId={att} sub={submissions.find((x) => x.id === `${m.id}__${att}`)} grade={grades.find((g) => g.id === `${m.id}__${att}`)} />}
    </div>
  );
}

export function AdminParticipants() {
  const { t, pick } = useI18n();
  const c = useCohort();
  const { access } = useSession();
  const [q, setQ] = useState('');
  const [open, setOpenRow] = useState<string | null>(null);
  const [mode, setMode] = useState<'acts' | 'edit'>('acts');
  const toggle = (id: string, md: 'acts' | 'edit') => { if (open === id && mode === md) setOpenRow(null); else { setOpenRow(id); setMode(md); } };
  const rows = c.members.filter((p) => (p.name + ' ' + p.organisation + ' ' + p.email).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title={t('navAdminParticipants')}>{pick({ en: 'Approved participants. New registrations are approved on the Registrations page, where you also choose their course(s). Edit changes the name, organisation and courses, or sends a password reset link.', fr: 'Participants validés. Les nouvelles inscriptions se valident dans la page Inscriptions, où vous choisissez aussi leur(s) cours. Modifier change le nom, l’organisation et les cours, ou envoie un lien de nouveau mot de passe.' })}</PageHeader>
      <div className="mb-4 flex flex-wrap gap-3"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className="w-full max-w-xs rounded-lg border border-line bg-surface px-3 py-2 text-sm" /></div>
      {rows.length === 0 ? <Card className="p-8 text-center text-muted">{pick({ en: 'No approved participant yet.', fr: 'Aucun participant validé pour le moment.' })}</Card> : (
      <Card className="overflow-x-auto"><table className="w-full min-w-[680px] text-sm">
        <thead className="bg-raised text-left"><tr><th className="px-4 py-2">{t('name')}</th><th className="px-4 py-2">{t('organisation')}</th><th className="px-4 py-2">{t('email')}</th><th className="px-4 py-2">{pick({ en: 'Submitted', fr: 'Rendus' })}</th><th className="px-4 py-2">{t('progress')}</th><th className="px-4 py-2">{pick({ en: 'Courses', fr: 'Cours' })}</th><th className="px-4 py-2">{pick({ en: 'Access', fr: 'Accès' })}</th></tr></thead>
        <tbody>{rows.map((m) => {
          const mine = c.kept.filter((a) => courseActivityIds(enrolledCourses(m.courses)).has(a.id));
          const done = mine.filter((a) => DONE.includes(c.st(m, a.id))).length;
          return ([
            <tr key={m.id} className="border-t border-line">
              <td className="px-4 py-2 font-medium"><PersonName uid={m.id} name={m.name} /></td><td className="px-4 py-2 text-muted">{m.organisation}</td><td className="px-4 py-2 text-muted">{m.email}</td>
              <td className="px-4 py-2 tabular-nums">{done} / {mine.length}</td>
              <td className="w-48 px-4 py-2"><ProgressBar value={pct(done, mine.length)} /></td>
              <td className="px-4 py-2"><div className="flex flex-wrap gap-1">{enrolledCourses(m.courses).map((x) => <span key={x.id} className="whitespace-nowrap rounded-full bg-accent-soft px-2 text-xs font-semibold text-accent">{x.code}</span>)}</div></td>
              <td className="px-4 py-2"><div className="flex gap-1"><button onClick={() => toggle(m.id, 'edit')} aria-expanded={open === m.id && mode === 'edit'} className="whitespace-nowrap rounded-lg px-2 py-1 text-muted hover:bg-raised hover:text-ink">{pick({ en: 'Edit', fr: 'Modifier' })}</button><button onClick={() => toggle(m.id, 'acts')} aria-expanded={open === m.id && mode === 'acts'} className="whitespace-nowrap rounded-lg px-2 py-1 text-muted hover:bg-raised hover:text-ink">{pick({ en: 'Activities', fr: 'Activités' })}{Object.keys(access[m.id] ?? {}).length > 0 && <span className="ml-1.5 rounded-full bg-accent px-1.5 text-xs font-bold text-white">{Object.keys(access[m.id] ?? {}).length}</span>}</button></div></td>
            </tr>,
            open === m.id && <tr key={m.id + '-acc'} className="bg-raised/40"><td colSpan={7} className="px-4 py-2"><div className="sticky left-4 max-w-[calc(100vw-4.5rem)] md:max-w-none">{mode === 'edit' ? <MemberEditor m={m} /> : <MemberAccess m={m} />}</div></td></tr>]);
        })}</tbody>
      </table></Card>)}
    </>
  );
}

export function AdminBank() {
  const { t, pick } = useI18n();
  const bank = useBank(true);
  const [part, setPart] = useState(0);
  const rows = Array.from({ length: partsOf() }, (_, i) => i + 1).map((n) => { const q = bank.filter((x) => x.part === n); const ref = (isCdoSpace() ? bankSummary[n - 1] : undefined) ?? { core: 0, deep: 0, total: 0 }; return { part: n, core: q.length ? q.filter((x) => x.tag === 'core').length : ref.core, deep: q.length ? q.filter((x) => x.tag === 'deep').length : ref.deep, total: q.length || ref.total }; });
  const total = rows.reduce((s, b) => s + b.total, 0);
  const list = bank.filter((q) => q.part === part).sort((x, y) => x.id.localeCompare(y.id));
  return (
    <>
      <PageHeader title={t('navAdminBank')}>{t('bankNote', { n: total })}</PageHeader>
      <Card className={cx('mb-4 p-4 text-sm', bank.length ? 'border-ok/40' : 'border-warn/40')}>{bank.length
        ? pick({ en: `${bank.length} questions imported in the private database. Only you can read them; participants receive their own paper without answers.`, fr: `${bank.length} questions importées dans la base privée. Vous seul pouvez les lire ; les participants reçoivent leur copie sans les réponses.` })
        : <>{pick({ en: 'Not imported yet: the counts below come from the instructor document. Import the private file in', fr: 'Pas encore importée : les chiffres ci-dessous viennent du document formateur. Importez le fichier privé dans' })} <Link to="/admin/settings" className="font-semibold text-accent underline">{pick({ en: 'Settings', fr: 'Paramètres' })}</Link>.</>}</Card>
      <Card className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm">
        <thead className="bg-raised text-left"><tr><th className="px-4 py-2">{t('part')}</th><th className="px-4 py-2">{t('core')}</th><th className="px-4 py-2">{t('deep')}</th><th className="px-4 py-2">{t('total')}</th><th className="px-4 py-2 w-1/3" /></tr></thead>
        <tbody>{rows.map((b) => (
          <tr key={b.part} className={cx('border-t border-line', bank.length > 0 && 'cursor-pointer hover:bg-raised', part === b.part && 'bg-accent-soft')} onClick={() => bank.length && setPart(part === b.part ? 0 : b.part)}><td className="px-4 py-2 font-mono font-semibold">{partTag(b.part)}</td><td className="px-4 py-2 tabular-nums">{b.core}</td><td className="px-4 py-2 tabular-nums">{b.deep}</td><td className="px-4 py-2 font-semibold tabular-nums">{b.total}</td>
            <td className="px-4 py-2"><div className="flex h-2 overflow-hidden rounded-full bg-raised"><div className="bg-accent" style={{ width: `${pct(b.core, 30)}%` }} /><div className="bg-accent/40" style={{ width: `${pct(b.deep, 30)}%` }} /></div></td></tr>))}</tbody>
      </table></Card>
      {bank.length > 0 && <p className="mt-2 text-xs text-muted">{pick({ en: 'Click a Part to see its questions with the answer.', fr: 'Cliquez sur une Partie pour voir ses questions avec la réponse.' })}</p>}
      {list.length > 0 && <div className="mt-4 space-y-2">{list.map((q) => (
        <Card key={q.id} className="p-4 text-sm"><div className="font-semibold"><span className="mr-2 font-mono text-muted">{bare(q.id)}</span>{q.stem} <Chip className="ml-1">{q.tag === 'core' ? t('core') : t('deep')}</Chip></div>
          <ol className="mt-2 space-y-0.5">{q.options.map((o, k) => <li key={k} className={k === q.correct ? 'font-semibold text-ok' : 'text-muted'}>{String.fromCharCode(65 + k)}. {o}</li>)}</ol>
          <p className="mt-2 text-muted">{q.why} <span className="whitespace-nowrap">({q.source})</span></p></Card>))}</div>}
      <ExerciseBank />
    </>
  );
}

/** Final exam exercises with their correction (professor only). */
function ExerciseBank() {
  const { pick } = useI18n();
  const exs = useExercises(true);
  const [open, setOpen] = useState('');
  if (!exs.length) return null;
  const sorted = [...exs].sort((a, b) => a.id.localeCompare(b.id));
  return (
    <section className="mt-8" data-exercise-bank>
      <h2 className="text-lg font-semibold">{pick({ en: 'Final exam exercises', fr: 'Exercices de l’examen final' })}</h2>
      <p className="mt-1 max-w-read text-sm text-muted">{pick({ en: 'When exercises are on (Exams → Settings), each participant gets one exercise from Pool A (P1, P4, P5) and one from P6: Pool B (drop-down) or Pool W (written answer, marked with the grid), drawn at random. Click an exercise to see its correction.', fr: 'Quand les exercices sont activés (Examens → Paramètres), chaque participant reçoit un exercice du groupe A (P1, P4, P5) et un de P6 : groupe B (liste déroulante) ou groupe W (réponse rédigée, notée avec la grille), tirés au hasard. Cliquez sur un exercice pour voir sa correction.' })}</p>
      <div className="mt-3 space-y-2">{sorted.map((x) => (
        <Card key={x.id} className="p-4 text-sm">
          <button className="flex w-full flex-wrap items-baseline gap-2 text-left font-semibold" onClick={() => setOpen(open === x.id ? '' : x.id)} aria-expanded={open === x.id}><span className="font-mono text-muted">{x.id}</span><Chip>{pick({ en: 'Pool', fr: 'Groupe' })} {x.pool} · P{x.part}</Chip>{x.title}</button>
          {open === x.id && <div className="mt-2">
            <p className="text-muted">{x.scenario}</p>
            {x.pool === 'W' ? <ul className="mt-2 space-y-1.5">{(x.criteria ?? []).map((c, i) => <li key={i}><b>{c.label}</b> (1 pt) <span className="text-muted">{c.ideas}</span><div className="text-xs text-muted">{pick({ en: 'Words looked for', fr: 'Mots recherchés' })}: {c.any.join(', ')}</div></li>)}</ul>
              : <ol className="mt-2 list-decimal space-y-1.5 pl-5">{x.items.map((it, i) => <li key={i}>{it.text}<div className="font-semibold text-ok">{x.choices[it.correct]}</div><div className="text-muted">{it.why}</div></li>)}</ol>}
          </div>}
        </Card>))}</div>
    </section>
  );
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => { const s = String(v); return /[";\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s; };
  const csv = '\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The current cohort's name (config/cohort), editable on the Cohorts page. */
export function useCohortName() {
  return useOne<{ id: string; name?: string }>(cfgPath('cohort'))?.name || (space() === 'cdo' ? COHORT : courseById(courseNow())?.title.en ?? COHORT);
}

export function AdminCohorts() {
  const { t, pick } = useI18n();
  const c = useCohort();
  const name = useCohortName();
  const { release } = useSession();
  const [typed, setTyped] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const start = async () => {
    setMsg('…');
    try {
      await archiveCohort(c.members.map((m) => m.id), { name: next.trim(), rule: release.rule ?? {} });
      setTyped(''); setNext('');
      setMsg(pick({ en: 'New cohort started. Past participants are in Registrations → Past cohorts.', fr: 'Nouveau groupe démarré. Les anciens participants sont dans Inscriptions → Anciens groupes.' }));
    } catch (e) { setMsg(String((e as { code?: string }).code ?? e)); }
  };
  return (
    <>
      <PageHeader title={t('navAdminCohorts')} />
      <Card className="mb-4 p-5"><div className="text-sm text-muted">{t('cohort')}</div><div className="text-lg font-semibold">{name}</div><div className="text-sm text-muted">{c.members.length} {t('participants').toLowerCase()}</div></Card>
      <div className="mb-4 max-w-read"><CohortExports /></div>
      <Card className="max-w-read border-bad/40 p-5">
        <div className="flex items-center gap-2 font-semibold text-bad"><AlertTriangle size={18} /> {t('newCohort')}</div>
        <p className="mt-2 text-sm text-muted">{pick({ en: 'Every approved participant of this cohort moves to “Past cohorts” and can no longer open the course (they keep their certificate). All activities and exams are closed and released corrections are withdrawn, so the next group starts clean. Their work stays in the database. Export the files above first.', fr: 'Chaque participant validé de ce groupe passe dans « Anciens groupes » et ne peut plus ouvrir le cours (il garde son certificat). Toutes les activités et les examens sont fermés et les corrections publiées sont retirées, pour que le groupe suivant démarre à neuf. Leur travail reste dans la base. Exportez d’abord les fichiers ci-dessus.' })}</p>
        <label className="mt-4 block text-sm font-medium">{pick({ en: 'Name of the new cohort', fr: 'Nom du nouveau groupe' })}
          <input value={next} onChange={(e) => setNext(e.target.value)} placeholder={pick({ en: 'e.g. 5-Day Program · March 2027', fr: 'ex. Programme 5 jours · mars 2027' })} maxLength={120} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" /></label>
        <label className="mt-4 block text-sm font-medium">{t('typeToConfirm')}: <span className="font-mono">{name}</span>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" /></label>
        <Button variant="danger" className="mt-4" disabled={typed !== name || next.trim().length < 3} onClick={() => void start()}>{t('newCohort')}</Button>
        {msg && <p className="mt-3 text-sm" role="status">{msg}</p>}
      </Card>
    </>
  );
}

/** A link field that saves to Firestore when you leave it. */
function LinkInput({ value, save }: { value: string; save: (v: string) => Promise<void> }) {
  const { pick } = useI18n();
  const [v, setV] = useState(value);
  const [state, setState] = useState<'' | 'saving' | 'saved' | 'error' | 'bad'>('');
  useEffect(() => setV(value), [value]);
  const commit = async () => {
    const x = v.trim();
    if (x === value) return;
    if (x && !/^https:\/\//.test(x)) { setState('bad'); return; }
    setState('saving');
    try { await save(x); setState('saved'); setTimeout(() => setState(''), 1800); } catch { setState('error'); }
  };
  const note = { '': '', saving: '…', saved: pick({ en: 'Saved', fr: 'Enregistré' }), error: pick({ en: 'Not saved', fr: 'Non enregistré' }), bad: pick({ en: 'Must start with https://', fr: 'Doit commencer par https://' }) }[state];
  return (
    <span className="flex min-w-[12rem] flex-1 items-center gap-2">
      <input type="url" placeholder="https://drive.google.com/…" value={v} onChange={(e) => { setV(e.target.value); setState(''); }} onBlur={() => void commit()} className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-sm" />
      {note && <span className={cx('w-20 shrink-0 text-xs', state === 'saved' ? 'text-ok' : state === 'saving' ? 'text-muted' : 'text-red-600')}>{note}</span>}
    </span>
  );
}

export function AdminSettings() {
  const { t, pick } = useI18n();
  const { slideLinks, setSlideLink, docLinks, setDocLink, linkShared, allLinksOff, setLinkShared, setAllLinksOff } = useSession();
  const [err, setErr] = useState('');
  const run = (p: Promise<unknown>) => { setErr(''); p.catch((x) => setErr(String((x as { code?: string }).code ?? x))); };
  const share = (kind: LinkKind, id: string, url: string) => url ? <ShareSwitch on={linkShared(kind, id)} disabled={allLinksOff} onChange={(v) => run(setLinkShared(kind, id, v))} /> : null;
  return (
    <>
      <PageHeader title={t('navAdminSettings')} />
      <div className="grid max-w-read grid-cols-[minmax(0,1fr)] gap-4">
        <BackupCard />
        <ImportCard />{isExecSpace() && <ExecCopyCard />}
        <MenusCard />
        <Card className="p-5"><div className="font-semibold">{t('settingsInstitution')}</div><p className="mt-1 text-sm text-muted">UM6P · CDO</p></Card>
        <Card className="p-5"><div className="font-semibold">{t('settingsCert')}</div><p className="mt-1 text-sm text-muted">Chakir El Mostapha</p></Card>
        <Card className="p-5"><div className="font-semibold">{t('settingsLanguages')}</div><p className="mt-1 text-sm text-muted">{t('langList')}</p></Card>
        <Card className="p-5"><div className="font-semibold">{pick({ en: 'Sharing documents with participants', fr: 'Partage des documents avec les participants' })}</div>
          <p className="mt-1 text-sm text-muted">{pick({ en: 'Each slides and documents link below has its own Shared switch. This main switch stops sharing all of them at once, for example when the course ends, and keeps your per-document choices for when you share again.', fr: 'Chaque lien de diapositives et de documents ci-dessous a son propre interrupteur Partagé. Cet interrupteur principal arrête le partage de tous d’un coup, par exemple à la fin du cours, et garde vos choix document par document pour le jour où vous partagez à nouveau.' })}</p>
          <div className="mt-4 flex items-center gap-3 rounded-lg border border-line px-3 py-2">
            <SwitchBox on={!allLinksOff} onChange={(v) => run(setAllLinksOff(!v))} label={pick({ en: 'Share course and activity documents with participants', fr: 'Partager les documents des cours et des activités avec les participants' })} />
            <span className="flex-1 text-sm font-medium">{pick({ en: 'Share course and activity documents with participants', fr: 'Partager les documents des cours et des activités avec les participants' })}</span>
            <span className={cx('text-xs font-semibold', allLinksOff ? 'text-red-600' : 'text-ok')}>{allLinksOff ? pick({ en: 'Nothing shared', fr: 'Rien n’est partagé' }) : pick({ en: 'On', fr: 'Activé' })}</span></div>
          <p className="mt-2 text-xs text-muted">{pick({ en: 'A link that is not shared is removed from what participants can read. Anyone who saved the Drive link earlier can still open it: to block that, also change the sharing of the file in Google Drive.', fr: 'Un lien non partagé est retiré de ce que les participants peuvent lire. Quelqu’un qui a gardé le lien Drive peut encore l’ouvrir : pour l’empêcher, changez aussi le partage du fichier dans Google Drive.' })}</p>
          {err && <p role="alert" className="mt-2 text-sm text-red-600">{err === 'permission-denied' ? pick({ en: 'Not saved: publish the new firestore.rules in the Firebase console first.', fr: 'Non enregistré : publiez d’abord les nouvelles firestore.rules dans la console Firebase.' }) : err}</p>}
        </Card>
        <Card className="p-5"><div className="font-semibold">{t('settingsSlides')}</div><p className="mt-1 text-sm text-muted">{t('settingsSlidesText')}</p>
          <div className="mt-4 space-y-2">{modules.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center gap-3"><PartTile id={m.id} size="sm" /><span className="sr-only">{pick(m.title)}</span>
              <LinkInput value={slideLinks[m.id] ?? ''} save={(v) => setSlideLink(m.id, v)} />{share('slides', m.id, slideLinks[m.id] ?? '')}</div>))}</div>
          <p className="mt-3 text-xs text-muted">{pick({ en: 'Each link is saved when you leave the field. If its switch is on (Shared), participants see it at once.', fr: 'Chaque lien est enregistré quand vous quittez le champ. Si son interrupteur est activé (Partagé), les participants le voient aussitôt.' })}</p>
        </Card>
        <Card className="p-5"><div className="font-semibold">{t('settingsDocs')}</div><p className="mt-1 text-sm text-muted">{t('settingsDocsText')}</p>
          <div className="mt-4 space-y-4">{modules.map((m) => { const list = activities.filter((x) => x.moduleId === m.id); return list.length === 0 ? null : (
            <div key={m.id}><div className="mb-2 flex items-center gap-2 text-sm font-semibold"><PartTile id={m.id} size="sm" /> {pick(m.title)}</div>
              <div className="space-y-2 pl-8">{list.map((x) => (
                <div key={x.id} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3"><span className="w-56 shrink-0 truncate text-sm"><span className="font-mono text-xs text-muted">{x.id}</span> {pick(x.title)}</span>
                  <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1"><LinkInput value={docLinks[x.id] ?? ''} save={(v) => setDocLink(x.id, v)} />{share('docs', x.id, docLinks[x.id] ?? '')}</span></div>))}</div>
            </div>); })}</div>
          <p className="mt-3 text-xs text-muted">{pick({ en: 'Each link is saved when you leave the field. If its switch is on (Shared), participants see it at once.', fr: 'Chaque lien est enregistré quand vous quittez le champ. Si son interrupteur est activé (Partagé), les participants le voient aussitôt.' })}</p>
        </Card>
      </div>
    </>
  );
}

const MENU_LABEL: Record<string, { en: string; fr: string }> = {
  courses: { en: 'Courses', fr: 'Cours' }, activities: { en: 'Activities', fr: 'Activités' }, programme: { en: 'Program', fr: 'Programme' },
  exam: { en: 'Exams', fr: 'Examens' }, results: { en: 'Results', fr: 'Résultats' }, certificate: { en: 'Certificate', fr: 'Certificat' },
  announcements: { en: 'Announcements', fr: 'Annonces' }, calendar: { en: 'Calendar', fr: 'Calendrier' }, badges: { en: 'Badges', fr: 'Badges' },
  survey: { en: 'Course feedback (shown only while you open it)', fr: 'Évaluation du cours (affichée seulement quand vous l’ouvrez)' }, help: { en: 'Help', fr: 'Aide' },
  messages: { en: 'Messages (chats and groups)', fr: 'Messages (discussions et groupes)' },
};
/** Show or hide participant menus. */
function MenusCard() {
  const { pick } = useI18n();
  const { hiddenMenus } = useSession();
  const [err, setErr] = useState('');
  return (
    <Card className="p-5"><div className="font-semibold">{pick({ en: 'Participant menus', fr: 'Menus des participants' })}</div>
      <p className="mt-1 text-sm text-muted">{pick({ en: 'Hide a menu to remove it from every participant’s sidebar; its page is closed too. The dashboard always stays.', fr: 'Masquez un menu pour le retirer de la barre latérale de chaque participant ; sa page est aussi fermée. Le tableau de bord reste toujours.' })}</p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">{MENU_IDS.map((id) => { const on = !hiddenMenus[id]; return (
        <li key={id}><label className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2">
          <span className="relative inline-flex items-center"><input type="checkbox" className="peer sr-only" checked={on} onChange={(e) => { setErr(''); setMenuHidden(id, !e.target.checked).catch((x) => setErr(String(x.code ?? x))); }} />
            <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-accent" /><span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" /></span>
          <span className="flex-1 text-sm">{pick(MENU_LABEL[id])}</span><span className="text-xs text-muted">{on ? pick({ en: 'Shown', fr: 'Affiché' }) : pick({ en: 'Hidden', fr: 'Masqué' })}</span>
        </label></li>); })}</ul>
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
    </Card>
  );
}

function SwitchBox({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer items-center"><input type="checkbox" role="switch" aria-label={label} className="peer sr-only" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-accent peer-disabled:opacity-50" /><span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" /></label>);
}
function ShareSwitch({ on, onChange, disabled }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const { pick } = useI18n();
  const l = disabled ? pick({ en: 'Off (all)', fr: 'Coupé (tout)' }) : on ? pick({ en: 'Shared', fr: 'Partagé' }) : pick({ en: 'Not shared', fr: 'Non partagé' });
  return <span className="flex shrink-0 items-center gap-2"><SwitchBox on={on && !disabled} disabled={disabled} onChange={onChange} label={l} /><span className={cx('w-20 text-xs', on && !disabled ? 'text-ok' : 'text-muted')}>{l}</span></span>;
}

/** Loads the private instructor file (question bank and per-question corrections) into Firestore. */
/** Full backup to the professor's own computer (read only: nothing is written to the database). */
function BackupCard() {
  const { pick } = useI18n();
  const { uid } = useSession();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const go = async () => {
    if (!uid) return;
    setMsg(''); setBusy('…');
    try {
      const b = await makeBackup(uid, (n) => setBusy(n));
      downloadJson(`cdo-backup-${b.at.slice(0, 16).replace(/[T:]/g, '-')}.json`, b);
      const total = Object.entries(b.counts).filter(([k]) => k !== 'chatMessages').reduce((s, [, v]) => s + v, 0);
      setMsg(pick({ en: `Backup saved: ${total} records (${b.counts.users ?? 0} accounts, ${b.counts.submissions ?? 0} submissions, ${b.counts.grades ?? 0} grades, ${b.counts.results ?? 0} exam results, ${b.counts.chatMessages} chat messages).${b.skipped.length ? ` Not readable: ${b.skipped.join(', ')}.` : ''}`, fr: `Sauvegarde enregistrée : ${total} enregistrements (${b.counts.users ?? 0} comptes, ${b.counts.submissions ?? 0} rendus, ${b.counts.grades ?? 0} notes, ${b.counts.results ?? 0} résultats d’examen, ${b.counts.chatMessages} messages).${b.skipped.length ? ` Non lisible : ${b.skipped.join(', ')}.` : ''}` }));
    } catch (e) { setMsg(String((e as { code?: string }).code ?? e)); } finally { setBusy(''); }
  };
  return (
    <Card className="p-5" data-backup-card>
      <div className="font-semibold">{pick({ en: 'Full backup', fr: 'Sauvegarde complète' })}</div>
      <p className="mt-1 text-sm text-muted">{pick({ en: 'Downloads everything in the platform to one file on this computer: accounts, settings, submissions, grades, exams, results, certificates, announcements, attendance and your conversations. Keep it in a safe place: it contains personal data and the answer keys. Nothing is changed in the platform. Private messages between participants and passwords are not included.', fr: 'Télécharge tout le contenu de la plateforme dans un fichier sur cet ordinateur : comptes, réglages, rendus, notes, examens, résultats, certificats, annonces, présences et vos conversations. Gardez-le en lieu sûr : il contient des données personnelles et les corrigés. Rien n’est modifié dans la plateforme. Les messages privés entre participants et les mots de passe n’y sont pas.' })}</p>
      <Button className="mt-3" onClick={go} disabled={!!busy} data-backup-go>{busy ? pick({ en: `Reading ${busy}…`, fr: `Lecture ${busy}…` }) : pick({ en: 'Download full backup', fr: 'Télécharger la sauvegarde complète' })}</Button>
      {msg && <p role="status" className="mt-2 text-sm" data-backup-msg>{msg}</p>}
    </Card>
  );
}

/** 3-day executive course: take the Drive links and answer keys of the 5-day program (same content). */
function ExecCopyCard() {
  const { pick } = useI18n();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const go = async () => {
    if (!window.confirm(pick({ en: 'Copy the Drive links and the answer keys of the 5-day program to the 3-day course? Links and keys already set for the 3-day course are replaced. The 5-day program does not change.', fr: 'Copier les liens Drive et les corrigés du programme 5 jours vers le cours de 3 jours ? Les liens et corrigés déjà réglés pour le cours de 3 jours sont remplacés. Le programme 5 jours ne change pas.' }))) return;
    setMsg({ ok: true, text: '…' });
    try { const r = await copyCdoDocsToExec(); setMsg({ ok: true, text: pick({ en: `Copied ${r.links} links and ${r.keys} answer keys. Check the Shared switches below.`, fr: `${r.links} liens et ${r.keys} corrigés copiés. Vérifiez les interrupteurs Partagé ci-dessous.` }) }); }
    catch (e) { setMsg({ ok: false, text: String((e as { code?: string }).code ?? e) }); }
  };
  return (
    <Card className="p-5" data-exec-copy>
      <div className="font-semibold">{pick({ en: 'Same documents as the 5-day program', fr: 'Mêmes documents que le programme 5 jours' })}</div>
      <p className="mt-1 text-sm text-muted">{pick({ en: 'The 3-day course uses the CDO content and question bank, but keeps its own participants, results and settings. One click copies the Drive links (slides and activity documents) and the answer keys of the 5-day program here.', fr: 'Le cours de 3 jours utilise le contenu et la banque de questions CDO, mais garde ses propres participants, résultats et réglages. Un clic copie ici les liens Drive (diapositives et documents des activités) et les corrigés du programme 5 jours.' })}</p>
      <Button className="mt-3" onClick={() => void go()}>{pick({ en: 'Copy from the 5-day program', fr: 'Copier depuis le programme 5 jours' })}</Button>
      {msg && <p className={cx('mt-2 text-sm', msg.ok ? 'text-ok' : 'text-red-600')} role="status">{msg.text}</p>}
    </Card>
  );
}

function ImportCard() {
  const { pick } = useI18n();
  const bank = useBank(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const onFile = async (f?: File) => {
    if (!f) return;
    setMsg({ ok: true, text: '…' });
    try {
      const r = await runImport(checkImport(JSON.parse(await f.text())));
      setMsg({ ok: true, text: pick({ en: `Imported ${r.questions} questions, ${r.exercises} exam exercises and the corrections of ${r.activities} activities.`, fr: `${r.questions} questions, ${r.exercises} exercices d’examen et les corrections de ${r.activities} activités importées.` }) });
    } catch (e) { setMsg({ ok: false, text: String((e as { code?: string; message?: string }).code ?? (e as Error).message ?? e) }); }
  };
  return (
    <Card className="p-5">
      <div className="font-semibold">{pick({ en: 'Answer keys and question bank', fr: 'Corrigés et banque de questions' })}</div>
      <p className="mt-1 text-sm text-muted">{pick({ en: 'Load the private file cdo-import-….json. It holds the 159 exam questions with their answers, the final exam exercises with their corrections and the per-question corrections of the activities. It goes into the private database only; participants see a correction only once you release it (Activities page) and exam answers only in their released result. Loading it again replaces the previous version.', fr: 'Chargez le fichier privé cdo-import-….json. Il contient les 159 questions d’examen avec leurs réponses, les exercices de l’examen final avec leurs corrections et les corrections question par question des activités. Il va uniquement dans la base privée ; les participants ne voient une correction qu’une fois publiée (page Activités) et les réponses d’examen que dans leur résultat publié. Le recharger remplace la version précédente.' })}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white"><Upload size={16} /> {pick({ en: 'Choose the file', fr: 'Choisir le fichier' })}
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} /></label>
        <span className={cx('text-sm', bank.length ? 'text-ok' : 'text-muted')}>{bank.length ? pick({ en: `${bank.length} questions in the database`, fr: `${bank.length} questions dans la base` }) : pick({ en: 'Nothing imported yet', fr: 'Rien d’importé pour le moment' })}</span>
      </div>
      {msg && <p className={cx('mt-2 text-sm', msg.ok ? 'text-ok' : 'text-red-600')} role="status">{msg.text}</p>}
    </Card>
  );
}
