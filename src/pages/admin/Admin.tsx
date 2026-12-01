import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { AlertTriangle, ClipboardList, Download, Gauge, Lock, Send as SendIcon, Sparkles, Unlock, Users as UsersIcon } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { courses, modules } from '../../data/courses';
import { activities, activitiesOf, activityById } from '../../data/activities';
import { bankSummary, demoCohort, demoParticipants, demoQueue } from '../../data/demo';
import type { Activity } from '../../data/types';
import { Button, Callout, Card, Chip, Hero, PageHeader, PartTile, ProgressBar, Stat, StatusChip, cx } from '../../components/ui';
import { DONE } from '../../lib/progress';

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : 0);

function submissionRate(a: Activity) {
  return pct(demoParticipants.filter((p) => DONE.includes(p.statuses[a.id])).length, demoParticipants.length);
}

function Toast({ show }: { show: boolean }) {
  const { t } = useI18n();
  return show ? createPortal(<div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-2 text-sm text-bg shadow-lg" role="status">{t('demoAction')}</div>, document.body) : null;
}
function useToast() {
  const [show, setShow] = useState(false);
  return { show, ping: () => { setShow(true); setTimeout(() => setShow(false), 2200); } };
}

export function AdminOverview() {
  const { t, pick } = useI18n();
  const opened = activities.filter((a) => demoParticipants.some((p) => p.statuses[a.id] !== 'locked'));
  const rate = avg(opened.map(submissionRate));
  const hardest = [...opened].sort((a, b) => submissionRate(a) - submissionRate(b)).slice(0, 4);
  return (
    <>
      <Hero className="bg-gradient-to-br from-stone-800 via-red-800 to-orange-600">
        <div className="text-sm font-medium text-white/80">{t('cohort')}: {demoCohort.name}</div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{t('adminTitle')}</h1>
        <p className="mt-2 max-w-lg text-white/85">{t('toGrade')}: {demoQueue.length} · {t('submissionRate')}: {rate}%</p>
      </Hero>
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('participants')} value={demoParticipants.length} icon={<UsersIcon size={16} />} />
        <Stat label={t('submissionRate')} value={`${rate}%`} icon={<SendIcon size={16} />} />
        <Stat label={t('toGrade')} value={demoQueue.length} icon={<ClipboardList size={16} />} />
        <Stat label={t('averageScore')} value="—" hint={t('notYetOpen')} icon={<Gauge size={16} />} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between font-semibold">{t('toGrade')}<Link to="/admin/grading" className="text-sm text-accent">{t('viewAll')} →</Link></div>
          <ul className="divide-y divide-line text-sm">{demoQueue.map((q, i) => <li key={i} className="flex items-center gap-3 py-2"><span className="font-mono font-semibold text-muted">{q.activity}</span><span className="flex-1 truncate">{q.participant}</span><span className="text-xs text-muted">{q.at}</span></li>)}</ul>
        </Card>
        <Card className="p-5">
          <div className="mb-3 font-semibold">{t('hardest')}</div>
          <div className="space-y-3">{hardest.map((a) => <div key={a.id}><div className="mb-1 flex items-center gap-2 text-sm"><PartTile id={a.moduleId} size="sm" /><span className="font-mono font-semibold text-muted">{a.id}</span><span className="truncate">{pick(a.title)}</span></div><ProgressBar value={submissionRate(a)} /></div>)}</div>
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
          <div className="mt-3 text-sm text-muted">{c.schedule.length} {t('statSessions')} · {c.moduleIds.length} {t('statModules')} · {c.exam.questions} {t('questions')} / {c.exam.minutes} min</div>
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
  const all = demoParticipants.flatMap((p) => activities.map((a) => p.statuses[a.id] ?? 'locked'));
  const n = (f: (s: string) => boolean) => all.filter(f).length;
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label={pick({ en: 'Submissions', fr: 'Rendus' })} value={n((s) => DONE.includes(s as never))} icon={<SendIcon size={16} />} />
      <Stat label={pick({ en: 'To grade', fr: 'À noter' })} value={n((s) => s === 'submitted' || s === 'under-evaluation')} icon={<ClipboardList size={16} />} />
      <Stat label={pick({ en: 'In progress', fr: 'En cours' })} value={n((s) => s === 'in-progress')} icon={<Gauge size={16} />} />
      <Stat label={pick({ en: 'Not started', fr: 'Non commencés' })} value={n((s) => s === 'available' || s === 'locked')} icon={<Lock size={16} />} />
    </div>
  );
}

/** Per-activity counts for the cohort: submitted, in progress, not started, to grade. */
function ActivityCounts({ a }: { a: Activity }) {
  const { pick } = useI18n();
  const n = (f: (s: string) => boolean) => demoParticipants.filter((p) => f(p.statuses[a.id] ?? 'locked')).length;
  const items = [
    { v: n((s) => DONE.includes(s as never)), l: { en: 'submitted', fr: 'rendus' }, c: 'text-ok' },
    { v: n((s) => s === 'in-progress'), l: { en: 'in progress', fr: 'en cours' }, c: 'text-accent' },
    { v: n((s) => s === 'available' || s === 'locked'), l: { en: 'not started', fr: 'non commencés' }, c: 'text-muted' },
    { v: n((s) => s === 'submitted' || s === 'under-evaluation'), l: { en: 'to grade', fr: 'à noter' }, c: 'text-warn' },
  ];
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
      {items.map((x, i) => <span key={i}><b className={cx('tabular-nums', x.c)}>{x.v}</b> {pick(x.l)}</span>)}
    </span>
  );
}

const RULES = ['rule_manual', 'rule_immediate', 'rule_date', 'rule_all'] as const;

export function AdminActivities() {
  const { t, pick } = useI18n();
  const { opened, setOpened } = useSession();
  const [rules, setRules] = useState<Record<string, string>>({});
  const toast = useToast();
  const ids = (f: (a: Activity) => boolean) => activities.filter(f).map((a) => a.id);
  return (
    <>
      <PageHeader title={t('navAdminActivities')}>{demoCohort.name}</PageHeader>
      <CohortSummary />
      <Card className="mb-4 flex flex-wrap items-center gap-2 p-4">
        <Button variant="secondary" onClick={() => setOpened(ids(() => true), true)}><Unlock size={16} /> {t('openAll')}</Button>
        <Button variant="secondary" onClick={() => setOpened(ids(() => true), false)}><Lock size={16} /> {t('closeAll')}</Button>
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
        <Button variant="ghost" onClick={() => setOpened(ids((a) => a.kind === 'lab'), true)}>{t('open')}: {t('bulkLabs')}</Button>
        <Button variant="ghost" onClick={() => setOpened(ids((a) => a.kind !== 'lab'), true)}>{t('open')}: {t('bulkExercises')}</Button>
      </Card>
      <div className="space-y-4">{modules.map((m) => {
        const acts = activitiesOf(m.id);
        const allOpen = acts.every((a) => opened[a.id]);
        return (
          <Card key={m.id} className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-line bg-raised/60 px-4 py-3">
              <PartTile id={m.id} size="sm" /><span className="flex-1 font-semibold">{pick(m.title)}</span>
              <Button variant="secondary" className="py-1.5" onClick={() => setOpened(acts.map((a) => a.id), !allOpen)}>{allOpen ? <><Lock size={15} /> {t('closeAll')}</> : <><Unlock size={15} /> {t('openModule')}</>}</Button>
            </div>
            <ul className="divide-y divide-line">{acts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <label className="relative inline-flex cursor-pointer items-center" title={opened[a.id] ? t('open') : t('closed')}>
                  <input type="checkbox" className="peer sr-only" checked={!!opened[a.id]} onChange={(e) => setOpened([a.id], e.target.checked)} aria-label={`${a.id} ${opened[a.id] ? t('open') : t('closed')}`} />
                  <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-accent" /><span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                </label>
                <span className="font-mono text-sm font-semibold text-muted">{a.id}</span>
                <span className="min-w-[12rem] flex-1 text-sm">{pick(a.title)}</span>
                <ActivityCounts a={a} />
                {a.hasKey && (
                  <select value={rules[a.id] ?? 'rule_manual'} onChange={(e) => setRules({ ...rules, [a.id]: e.target.value })} aria-label={t('releaseRule')} className="rounded-lg border border-line bg-bg px-2 py-1.5 text-sm">
                    {RULES.map((r) => <option key={r} value={r}>{t('releaseRule')}: {t(r)}</option>)}
                  </select>)}
                {a.hasKey && <Button variant="secondary" className="py-1.5" onClick={toast.ping}>{t('releaseCorrections')}</Button>}
              </li>))}</ul>
          </Card>);
      })}</div>
      <Toast show={toast.show} />
    </>
  );
}

export function AdminGrading() {
  const { t, pick } = useI18n();
  const [sel, setSel] = useState(0);
  const [grade, setGrade] = useState('');
  const toast = useToast();
  const item = demoQueue[sel];
  const a = activityById(item.activity)!;
  const rubric = [t('rub1'), t('rub2'), t('rub3'), t('rub4')];
  return (
    <>
      <PageHeader title={t('navAdminGrading')}>{t('toGrade')}: {demoQueue.length}</PageHeader>
      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <Card className="h-fit overflow-hidden"><ul className="divide-y divide-line">{demoQueue.map((q, i) => (
          <li key={i}><button onClick={() => setSel(i)} className={cx('w-full px-4 py-3 text-left text-sm', i === sel ? 'bg-accent-soft' : 'hover:bg-raised')}>
            <div className="font-semibold">{q.participant}</div><div className="text-xs text-muted"><span className="font-mono">{q.activity}</span> · {q.at}</div></button></li>))}</ul></Card>
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{item.participant}</span><StatusChip status="submitted" /></div>
          <div className="mt-1 text-sm text-muted">{a.id} · {pick(a.title)}</div>
          <div className="mt-4 rounded-lg border border-dashed border-line p-4 text-sm text-muted">{t('gradingNote')}</div>
          <div className="mt-5 font-semibold">{t('rubric')}</div>
          <div className="mt-2 space-y-2">{rubric.map((r) => (
            <div key={r} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{r}</span>
              <div className="flex gap-1">{[0, 1, 2, 3, 4, 5].map((n) => <label key={n} className="cursor-pointer"><input type="radio" name={r} className="peer sr-only" /><span className="grid h-8 w-8 place-items-center rounded-md border border-line peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-ink">{n}</span></label>)}</div></div>))}</div>
          <div className="mt-5 grid gap-3 sm:grid-cols-[8rem_1fr]">
            <label className="text-sm font-medium">{t('grade')} / 20<input value={grade} onChange={(e) => setGrade(e.target.value)} inputMode="decimal" className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" /></label>
            <label className="text-sm font-medium">{t('comment')}<textarea className="mt-1 min-h-[80px] w-full rounded-lg border border-line bg-bg px-3 py-2" /></label>
          </div>
          <div className="mt-4 flex flex-wrap gap-3"><Button onClick={toast.ping}>{t('saveGrade')}</Button><Button variant="secondary" disabled><Sparkles size={16} /> {t('aiSuggest')}</Button></div>
        </Card>
      </div>
      <Toast show={toast.show} />
    </>
  );
}

export function AdminParticipants() {
  const { t } = useI18n();
  const toast = useToast();
  const [q, setQ] = useState('');
  const rows = demoParticipants.filter((p) => (p.name + p.organisation).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title={t('navAdminParticipants')}>{demoCohort.name} · {t('fictional')}</PageHeader>
      <div className="mb-4 flex flex-wrap gap-3"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className="w-full max-w-xs rounded-lg border border-line bg-surface px-3 py-2 text-sm" /><Button variant="secondary" onClick={toast.ping}><Download size={16} /> {t('export')} CSV</Button></div>
      <Card className="overflow-x-auto"><table className="w-full min-w-[680px] text-sm">
        <thead className="bg-raised text-left"><tr><th className="px-4 py-2">{t('name')}</th><th className="px-4 py-2">{t('organisation')}</th><th className="px-4 py-2">{t('progress')}</th><th className="px-4 py-2">{t('status')}</th><th className="px-4 py-2">{t('actions')}</th></tr></thead>
        <tbody>{rows.map((p) => {
          const prog = Math.round(Object.values(p.progress).reduce((s, x) => s + x, 0) / 7);
          return (
            <tr key={p.id} className="border-t border-line">
              <td className="px-4 py-2 font-medium">{p.name}</td><td className="px-4 py-2 text-muted">{p.organisation}</td>
              <td className="w-48 px-4 py-2"><ProgressBar value={prog} /></td>
              <td className="px-4 py-2"><Chip className={p.active ? 'text-ok' : ''}>{p.active ? t('active') : t('inactive')}</Chip></td>
              <td className="px-4 py-2"><Button variant="ghost" className="px-2 py-1" onClick={toast.ping}>{t('grantAttempt')}</Button></td>
            </tr>);
        })}</tbody>
      </table></Card>
      <Toast show={toast.show} />
    </>
  );
}

export function AdminBank() {
  const { t } = useI18n();
  const total = bankSummary.reduce((s, b) => s + b.total, 0);
  return (
    <>
      <PageHeader title={t('navAdminBank')}>{t('bankNote', { n: total })}</PageHeader>
      <Card className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm">
        <thead className="bg-raised text-left"><tr><th className="px-4 py-2">{t('part')}</th><th className="px-4 py-2">{t('core')}</th><th className="px-4 py-2">{t('deep')}</th><th className="px-4 py-2">{t('total')}</th><th className="px-4 py-2 w-1/3" /></tr></thead>
        <tbody>{bankSummary.map((b) => (
          <tr key={b.part} className="border-t border-line"><td className="px-4 py-2 font-mono font-semibold">P{b.part}</td><td className="px-4 py-2 tabular-nums">{b.core}</td><td className="px-4 py-2 tabular-nums">{b.deep}</td><td className="px-4 py-2 font-semibold tabular-nums">{b.total}</td>
            <td className="px-4 py-2"><div className="flex h-2 overflow-hidden rounded-full bg-raised"><div className="bg-accent" style={{ width: `${pct(b.core, 30)}%` }} /><div className="bg-accent/40" style={{ width: `${pct(b.deep, 30)}%` }} /></div></td></tr>))}</tbody>
      </table></Card>
    </>
  );
}

export function AdminAnalytics() {
  const { t, pick } = useI18n();
  return (
    <>
      <PageHeader title={t('navAdminAnalytics')} />
      <Card className="mb-4 p-5"><div className="mb-4 font-semibold">{t('submissionRate')}</div>
        <div className="space-y-3">{activities.map((a) => <div key={a.id} className="grid grid-cols-[3.5rem_1fr] items-center gap-3 sm:grid-cols-[3.5rem_16rem_1fr]"><span className="font-mono text-sm font-semibold text-muted">{a.id}</span><span className="hidden truncate text-sm sm:block">{pick(a.title)}</span><ProgressBar value={submissionRate(a)} /></div>)}</div>
      </Card>
      <Card className="flex flex-wrap items-center gap-3 p-5"><span className="mr-auto font-semibold">{t('export')}</span>{[t('exportCsv'), t('exportXlsx'), t('exportPdf')].map((x) => <Button key={x} variant="secondary" disabled title={t('phaseNote', { n: 5 })}><Download size={16} /> {x}</Button>)}<span className="w-full text-xs text-muted">{t('phaseNote', { n: 5 })}</span></Card>
    </>
  );
}

export function AdminCohorts() {
  const { t } = useI18n();
  const [typed, setTyped] = useState('');
  const toast = useToast();
  return (
    <>
      <PageHeader title={t('navAdminCohorts')} />
      <Card className="mb-4 p-5"><div className="text-sm text-muted">{t('cohort')}</div><div className="text-lg font-semibold">{demoCohort.name}</div><div className="text-sm text-muted">{demoParticipants.length} {t('participants').toLowerCase()}</div></Card>
      <Card className="max-w-read border-bad/40 p-5">
        <div className="flex items-center gap-2 font-semibold text-bad"><AlertTriangle size={18} /> {t('newCohort')}</div>
        <p className="mt-2 text-sm text-muted">{t('newCohortText')}</p>
        <Button variant="secondary" className="mt-4" onClick={toast.ping}><Download size={16} /> {t('exportFirst')}</Button>
        <label className="mt-4 block text-sm font-medium">{t('typeToConfirm')}: <span className="font-mono">{demoCohort.name}</span>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" /></label>
        <Button variant="danger" className="mt-4" disabled={typed !== demoCohort.name} onClick={toast.ping}>{t('newCohort')}</Button>
      </Card>
      <Toast show={toast.show} />
    </>
  );
}

export function AdminSettings() {
  const { t, pick } = useI18n();
  const { slideLinks, setSlideLink, docLinks, setDocLink } = useSession();
  return (
    <>
      <PageHeader title={t('navAdminSettings')} />
      <div className="grid max-w-read gap-4">
        <Card className="p-5"><div className="font-semibold">{t('settingsInstitution')}</div><p className="mt-1 text-sm text-muted">UM6P · CDO Academy</p></Card>
        <Card className="p-5"><div className="font-semibold">{t('settingsCert')}</div><p className="mt-1 text-sm text-muted">Chakir El Mostapha</p></Card>
        <Card className="p-5"><div className="font-semibold">{t('settingsLanguages')}</div><p className="mt-1 text-sm text-muted">{t('langList')}</p></Card>
        <Card className="p-5"><div className="font-semibold">{t('settingsSlides')}</div><p className="mt-1 text-sm text-muted">{t('settingsSlidesText')}</p>
          <div className="mt-4 space-y-2">{modules.map((m) => (
            <label key={m.id} className="flex items-center gap-3"><PartTile id={m.id} size="sm" /><span className="sr-only">{pick(m.title)}</span>
              <input type="url" placeholder="https://drive.google.com/…" value={slideLinks[m.id] ?? ''} onChange={(e) => setSlideLink(m.id, e.target.value)} className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-sm" /></label>))}</div>
          <p className="mt-3 text-xs text-muted">{t('demoAction')}</p>
        </Card>
        <Card className="p-5"><div className="font-semibold">{t('settingsDocs')}</div><p className="mt-1 text-sm text-muted">{t('settingsDocsText')}</p>
          <div className="mt-4 space-y-4">{modules.map((m) => { const list = activities.filter((x) => x.moduleId === m.id); return list.length === 0 ? null : (
            <div key={m.id}><div className="mb-2 flex items-center gap-2 text-sm font-semibold"><PartTile id={m.id} size="sm" /> {pick(m.title)}</div>
              <div className="space-y-2 pl-8">{list.map((x) => (
                <label key={x.id} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3"><span className="w-56 shrink-0 truncate text-sm"><span className="font-mono text-xs text-muted">{x.id}</span> {pick(x.title)}</span>
                  <input type="url" placeholder="https://drive.google.com/…" value={docLinks[x.id] ?? ''} onChange={(e) => setDocLink(x.id, e.target.value)} className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-sm" /></label>))}</div>
            </div>); })}</div>
          <p className="mt-3 text-xs text-muted">{t('demoAction')}</p>
        </Card>
        <Callout tone="instructor">{t('settingsFirebase', { n: 4 })}</Callout>
      </div>
    </>
  );
}
