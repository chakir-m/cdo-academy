import { bare } from '../../lib/space';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileSpreadsheet, Scale } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { Button, Card, cx } from '../../components/ui';
import { finalMark, passMarkOf, finalOf } from '../../lib/exam';
import { downloadXlsx, type Cell } from '../../lib/xlsx';
import { useCohort } from './Admin';
import { useExamData } from './Exams';
import { PersonName } from './PersonPanel';

/** Marks summary: every activity mark and the exam marks of each participant on one screen, to evaluate them
 *  (and decide, if needed, to compensate a low exam mark with the activities). Read only: nothing is saved here. */
export function MarksSummary() {
  const { pick } = useI18n();
  const c = useCohort();
  const { grades } = useSession();
  const d = useExamData();
  const pass = passMarkOf(d.course, finalOf(d.cfg));
  const [sort, setSort] = useState<'name' | 'act' | 'exam' | 'final'>('name');
  const [low, setLow] = useState(false);
  const acts = c.kept;
  const rows = useMemo(() => c.members.map((m) => {
    const marks = acts.map((a) => {
      const g = grades.find((x) => x.uid === m.id && x.activityId === a.id);
      const s = c.submissions.find((x) => x.id === `${m.id}__${a.id}`);
      return { a, g: g?.grade, sub: s?.status === 'submitted', draft: s?.status === 'draft' };
    });
    const got = marks.filter((x) => x.g !== undefined).map((x) => x.g as number);
    const avg = got.length ? Math.round((got.reduce((s, v) => s + v, 0) / got.length) * 100) / 100 : null;
    const r = d.results.find((x) => x.id === `${m.id}__final`);
    return { m, marks, avg, n: got.length, r, exam: r?.score, fin: finalMark(r) };
  }), [c.members, c.submissions, acts, grades, d.results]);
  const shown = rows.filter((x) => !low || (x.fin !== undefined && x.fin < pass))
    .sort((x, y) => sort === 'name' ? x.m.name.localeCompare(y.m.name) : ((sort === 'act' ? y.avg : sort === 'exam' ? y.exam : y.fin) ?? -1) - ((sort === 'act' ? x.avg : sort === 'exam' ? x.exam : x.fin) ?? -1));
  const tone = (v?: number | null) => v === undefined || v === null ? 'text-muted' : v >= pass ? 'text-ok' : 'text-bad';
  const xls = () => {
    const head: Cell[] = ['Name', 'Organisation', 'Email', ...acts.map((a) => a.id), 'Activities graded', 'Activities average /20', 'Exam /20', 'Final mark /20', 'Compensated', 'Note'];
    const body: Cell[][] = shown.map((x) => [x.m.name, x.m.organisation, x.m.email, ...x.marks.map((y) => y.g ?? (y.sub ? 'to grade' : '')), x.n, x.avg, x.exam, x.fin, x.r?.comp ? 'yes' : '', x.r?.comp?.note]);
    downloadXlsx(`cdo-marks-summary-${new Date().toISOString().slice(0, 10)}.xlsx`, [{ name: 'Marks summary', rows: [head, ...body] }]);
  };
  const SortBtn = ({ k, l }: { k: typeof sort; l: string }) => <button type="button" onClick={() => setSort(k)} aria-pressed={sort === k} className={cx('rounded-full border px-2.5 py-0.5 text-xs', sort === k ? 'border-accent bg-accent-soft font-semibold' : 'border-line hover:bg-raised')}>{l}</button>;
  return (
    <div data-marks-summary>
      <p className="mb-3 max-w-read text-sm text-muted">{pick({ en: `Every activity mark and the final exam of each participant. Green: ${pass}/20 or more, red: below. Click a name to see everything about the participant; their final mark opens the exam in Exams → Mark, where you can compensate a low exam mark with the activities (optional).`, fr: `Toutes les notes d’activités et l’examen final de chaque participant. Vert : ${pass}/20 ou plus, rouge : en dessous. Cliquez sur un nom pour tout voir sur le participant ; sa note finale ouvre l’examen dans Examens → Corriger, où vous pouvez compenser une note d’examen faible avec les activités (facultatif).` })}</p>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted">{pick({ en: 'Sort:', fr: 'Trier :' })}</span>
        <SortBtn k="name" l={pick({ en: 'Name', fr: 'Nom' })} /><SortBtn k="act" l={pick({ en: 'Activities', fr: 'Activités' })} /><SortBtn k="exam" l={pick({ en: 'Exam', fr: 'Examen' })} /><SortBtn k="final" l={pick({ en: 'Final mark', fr: 'Note finale' })} />
        <label className="ml-2 flex items-center gap-1.5 text-xs"><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} data-summary-low /> {pick({ en: `Only final mark below ${pass}`, fr: `Seulement note finale sous ${pass}` })}</label>
        <Button variant="secondary" className="ml-auto py-1 text-xs" disabled={!shown.length} onClick={xls} data-summary-xlsx><FileSpreadsheet size={14} /> Excel</Button>
      </div>
      <Card className="overflow-hidden"><div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm" data-summary-table>
          <thead><tr className="bg-raised text-xs text-muted">
            <th className="sticky left-0 z-10 bg-raised px-3 py-2 text-left font-semibold">{pick({ en: 'Participant', fr: 'Participant' })}</th>
            {acts.map((a) => <th key={a.id} title={pick(a.title)} className="px-1.5 py-2 text-center font-mono font-semibold">{bare(a.id)}</th>)}
            <th className="border-l border-line px-2 py-2 text-center font-semibold">{pick({ en: 'Activities', fr: 'Activités' })}</th>
            <th className="px-2 py-2 text-center font-semibold">{pick({ en: 'Exam', fr: 'Examen' })}</th>
            <th className="px-2 py-2 text-center font-semibold">{pick({ en: 'Final', fr: 'Finale' })}</th>
          </tr></thead>
          <tbody className="divide-y divide-line">{shown.map((x) => (
            <tr key={x.m.id} className="hover:bg-raised/50" data-summary-row={x.m.id}>
              <td className="sticky left-0 z-10 bg-surface px-3 py-1.5"><PersonName uid={x.m.id} name={x.m.name} />{x.m.organisation && <div className="text-xs text-muted">{x.m.organisation}</div>}</td>
              {x.marks.map((y) => <td key={y.a.id} className={cx('px-1.5 py-1.5 text-center tabular-nums', y.g !== undefined ? tone(y.g) : 'text-muted')}>
                {y.g !== undefined ? <Link to={`/admin/grading?s=${encodeURIComponent(`${x.m.id}__${y.a.id}`)}`} className="font-semibold hover:underline">{y.g}</Link> : y.sub ? <Link to={`/admin/grading?s=${encodeURIComponent(`${x.m.id}__${y.a.id}`)}`} title={pick({ en: 'Submitted, to grade', fr: 'Rendu, à noter' })} className="text-warn">●</Link> : y.draft ? <span title={pick({ en: 'In progress', fr: 'En cours' })}>…</span> : '·'}</td>)}
              <td className={cx('border-l border-line px-2 py-1.5 text-center font-semibold tabular-nums', tone(x.avg))}>{x.avg ?? '—'}<div className="text-[10px] font-normal text-muted">{x.n}/{acts.length}</div></td>
              <td className={cx('px-2 py-1.5 text-center tabular-nums', tone(x.exam))}>{x.exam ?? '—'}</td>
              <td className={cx('px-2 py-1.5 text-center font-bold tabular-nums', tone(x.fin))}>{x.r ? <Link to={`/admin/exams?tab=mark&a=${encodeURIComponent(`${x.m.id}__final`)}`} className="hover:underline">{x.fin}</Link> : '—'}{x.r?.comp && <Scale size={11} className="ml-0.5 inline text-accent" aria-label={pick({ en: 'compensated', fr: 'compensée' })} />}</td>
            </tr>))}
          </tbody>
        </table>
      </div></Card>
      <p className="mt-2 text-xs text-muted">{pick({ en: 'Marks out of 20. ● submitted, to grade · … in progress · · not started. Activities: average of the graded activities. ⚖ final mark compensated with the activities.', fr: 'Notes sur 20. ● rendu, à noter · … en cours · · pas commencé. Activités : moyenne des activités notées. ⚖ note finale compensée avec les activités.' })}</p>
    </div>
  );
}
