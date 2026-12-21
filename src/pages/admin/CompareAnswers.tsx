import { bare } from '../../lib/space';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { Card, cx } from '../../components/ui';
import { parseAnswers } from '../../lib/data';
import { questionsOf } from '../../lib/autocheck';
import type { L10n, Question } from '../../data/types';
import { useCohort } from './Admin';
import { PersonName } from './PersonPanel';

/** Grade by activity: one question at a time, every participant's answer one under the other, to compare and grade fairly. Read only. */
export function CompareAnswers() {
  const { pick } = useI18n();
  const c = useCohort();
  const { grades } = useSession();
  const withSubs = c.kept.filter((a) => a.content && c.submissions.some((s) => s.activityId === a.id && c.members.some((m) => m.id === s.uid)));
  const [aid, setAid] = useState('');
  const act = withSubs.find((a) => a.id === aid) ?? withSubs[0];
  const qs = useMemo(() => (act?.content ? questionsOf(act.content) : []), [act]);
  const [qi, setQi] = useState(0);
  const q = qs[Math.min(qi, qs.length - 1)];
  const [onlySub, setOnlySub] = useState(true);
  if (!act) return <Card className="p-8 text-center text-muted">{pick({ en: 'No submission yet.', fr: 'Aucun rendu pour le moment.' })}</Card>;
  const subs = c.submissions.filter((s) => s.activityId === act.id && c.members.some((m) => m.id === s.uid) && (!onlySub || s.status === 'submitted'))
    .sort((x, y) => c.nameOf(x.uid).localeCompare(c.nameOf(y.uid)));
  const sel = 'rounded-lg border border-line bg-surface max-w-full px-3 py-2 text-sm';
  return (
    <div data-compare className="min-w-0">
      <p className="mb-3 max-w-read text-sm text-muted">{pick({ en: 'Pick an activity and a question: every participant’s answer appears one under the other, so you can compare them and grade fairly. Click a name for the participant panel, or Grade to open their submission.', fr: 'Choisissez une activité et une question : la réponse de chaque participant apparaît l’une sous l’autre, pour comparer et noter équitablement. Cliquez sur un nom pour la fiche du participant, ou Noter pour ouvrir son rendu.' })}</p>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select className={cx(sel, "w-full sm:w-auto")} value={act.id} onChange={(e) => { setAid(e.target.value); setQi(0); }} aria-label={pick({ en: 'Activity', fr: 'Activité' })} data-compare-act>
          {withSubs.map((a) => <option key={a.id} value={a.id}>{bare(a.id)} · {pick(a.title)}</option>)}</select>
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={onlySub} onChange={(e) => setOnlySub(e.target.checked)} /> {pick({ en: 'Submitted only', fr: 'Rendus seulement' })}</label>
      </div>
      {qs.length > 0 && <div className="mb-3 flex flex-wrap gap-1.5" data-compare-qs>{qs.map((x, i) => (
        <button key={x.id} type="button" onClick={() => setQi(i)} aria-pressed={i === qi} title={pick(x.prompt)} className={cx('rounded-full border px-2.5 py-0.5 text-xs tabular-nums', i === qi ? 'border-accent bg-accent-soft font-semibold' : 'border-line hover:bg-raised')}>{i + 1}</button>))}</div>}
      {q && <Card className="mb-3 p-4"><div className="text-xs text-muted">{pick({ en: `Question ${qi + 1} of ${qs.length}`, fr: `Question ${qi + 1} sur ${qs.length}` })}</div><div className="mt-1 font-semibold">{pick(q.prompt)}</div></Card>}
      <div className="space-y-2">{subs.map((s) => { const g = grades.find((x) => x.id === s.id); const v = q ? parseAnswers(s)[q.id] : undefined; return (
        <Card key={s.id} className="p-3" data-compare-row={s.uid}>
          <div className="mb-1 flex flex-wrap items-center gap-2 text-sm"><PersonName uid={s.uid} name={c.nameOf(s.uid)} />
            <span className="text-xs text-muted">{s.status === 'submitted' ? pick({ en: 'submitted', fr: 'rendu' }) : pick({ en: 'draft', fr: 'brouillon' })}</span>
            {g && <span className={cx('text-xs font-bold tabular-nums', g.grade >= 10 ? 'text-ok' : 'text-bad')}>{g.grade}/20</span>}
            {s.status === 'submitted' && <Link to={`/admin/grading?s=${encodeURIComponent(s.id)}`} className="ml-auto text-xs font-semibold text-accent">{g ? pick({ en: 'Open', fr: 'Ouvrir' }) : pick({ en: 'Grade', fr: 'Noter' })}</Link>}</div>
          <div className="whitespace-pre-wrap break-words text-sm">{q ? fmt(q, v, pick) || <i className="text-muted">{pick({ en: 'No answer', fr: 'Pas de réponse' })}</i> : null}</div>
        </Card>); })}
        {subs.length === 0 && <Card className="p-6 text-center text-sm text-muted">{pick({ en: 'No submission for this activity.', fr: 'Aucun rendu pour cette activité.' })}</Card>}</div>
    </div>
  );
}

/** An answer as readable text, whatever the question type. */
function fmt(q: Question, v: unknown, pick: (x: L10n) => string): string {
  if (v === undefined || v === null || v === '') return '';
  switch (q.kind) {
    case 'single': return typeof v === 'number' ? pick(q.options[v] ?? { en: String(v) }) : String(v);
    case 'multi': return (Array.isArray(v) ? v : [v]).map((k) => (typeof k === 'number' ? pick(q.options[k] ?? { en: String(k) }) : String(k))).join(' · ');
    case 'match': { const m = v as Record<string, string>; return q.items.map((it) => `${it.n}. ${pick(it.text)} → ${m[it.n] ? pick(q.options.find((o) => o.id === m[it.n])?.label ?? { en: m[it.n] }) : '—'}`).join('\n'); }
    case 'table': {
      const rows = Array.isArray(v) ? v : typeof v === 'object' ? Object.values(v as object) : [v];
      return rows.map((r, i) => { const cells = Array.isArray(r) ? r : typeof r === 'object' && r ? Object.values(r) : [r]; const lab = q.rowLabels?.[i]; return `${lab ? `${typeof lab === 'string' ? lab : pick(lab)}: ` : ''}${cells.map((x) => String(x ?? '')).join(' | ')}`; }).filter((x) => x.replace(/[|:\s]/g, '')).join('\n');
    }
    default: return typeof v === 'string' ? v : JSON.stringify(v);
  }
}
