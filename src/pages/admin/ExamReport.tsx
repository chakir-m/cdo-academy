import { bare, isFinal, xid } from '../../lib/space';
import { useRef, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { FileSpreadsheet, FileText, Printer, SlidersHorizontal } from 'lucide-react';
import { downloadXlsx, type Cell, type Sheet } from '../../lib/xlsx';
import { useI18n } from '../../lib/i18n';
import { courseById, modules } from '../../data/courses';
import { finalMark, paperOf, type Attempt, type Paper, type Result } from '../../lib/exam';
import type { Member } from '../../lib/data';
import { useExamData } from './Exams';
import { useCohortName } from './Admin';
import { DEFAULT_OPTS, ExportOptionsPanel, useChosenActs, useExportOpts, type ExportOpts } from './ExportOptions';

type Acts = ReturnType<ReturnType<typeof useChosenActs>>;

// Examination reports for the administration: one A4 report per participant, with the full correction.
// Opened from Exams → "Exam reports (PDF)"; printed with the browser ("Save as PDF"), one page break per participant.

const L = 'ABCD';
const fmt = (ms?: number) => ms ? new Date(ms).toLocaleString('en-GB', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Casablanca' }) + ' (Casablanca)' : '—';
const level = (s: number) => s >= 16 ? 'Advanced' : s >= 12 ? 'Intermediate' : s >= 8 ? 'Basic' : 'Beginner';

export function ExamReportPage() {
  const { examId = xid('final'), uid } = useParams();
  const { pick } = useI18n();
  const d = useExamData();
  const cohort = useCohortName();
  const [sp, setSp] = useSearchParams();
  const view = sp.get('view') === 'paper' ? 'paper' : 'report';
  const box = useRef<HTMLDivElement>(null);
  const [o, setO] = useExportOpts();
  const [showOpts, setShowOpts] = useState(false);
  const actsOf = useChosenActs(o);
  const changed = JSON.stringify(o) !== JSON.stringify(DEFAULT_OPTS);
  const list = d.results
    .filter((r) => r.examId === examId && (!uid || r.uid === uid))
    .map((r) => ({ r, m: d.members.find((m) => m.id === r.uid), p: paperOf(d.papers, r.id, r.n ?? 1), a: d.attempts.find((a) => a.id === r.id) }))
    .filter((x): x is { r: Result; m: Member; p: Paper; a: Attempt | undefined } => !!x.m && !!x.p)
    .sort((x, y) => x.m.name.localeCompare(y.m.name));
  const stamp = new Date().toISOString().slice(0, 10);
  const base = `cdo-${isFinal(examId) ? 'final-exam' : 'diagnostic'}${uid && list[0] ? `-${list[0].m.name.replace(/[^\w]+/g, '-')}` : ''}`;
  const btn = 'inline-flex items-center gap-2 rounded-lg border border-stone-400 bg-white px-3 py-2 font-semibold text-stone-900 hover:bg-stone-100 disabled:opacity-40';
  return (
    <div className="min-h-screen bg-stone-200 py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 max-w-[210mm] space-y-3 px-2 text-sm text-stone-800">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/admin/exams" className="underline">← {pick({ en: 'Exams', fr: 'Examens' })}</Link>
          <span className="mr-auto">{list.length} {pick({ en: 'participant(s)', fr: 'participant(s)' })}</span>
          <div className="flex rounded-lg border border-stone-400 bg-white p-0.5" role="tablist">
            {(['report', 'paper'] as const).map((v) => <button key={v} role="tab" aria-selected={view === v} data-report-view={v} onClick={() => setSp((q) => { const n = new URLSearchParams(q); if (v === 'paper') n.set('view', 'paper'); else n.delete('view'); return n; }, { replace: true })} className={`rounded-md px-3 py-1.5 ${view === v ? 'bg-stone-900 font-semibold text-white' : 'text-stone-700'}`}>{v === 'report' ? pick({ en: 'Full correction', fr: 'Correction complète' }) : pick({ en: 'Papers with marks (administration)', fr: 'Copies notées (administration)' })}</button>)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setShowOpts((v) => !v)} aria-expanded={showOpts} data-export-options-toggle className={btn}><SlidersHorizontal size={16} /> {pick({ en: 'Export options', fr: 'Options d’export' })}{changed ? ' •' : ''}</button>
          <button onClick={() => window.print()} disabled={!list.length} data-export-pdf className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 font-semibold text-white disabled:opacity-40"><Printer size={16} /> PDF</button>
          <button onClick={() => box.current && downloadWord(`${base}-${view === 'paper' ? 'papers' : 'correction'}-${stamp}.doc`, box.current)} disabled={!list.length} data-export-word className={btn}><FileText size={16} /> Word</button>
          <button onClick={() => downloadXlsx(`${base}-answers-${stamp}.xlsx`, answersBook(list, o, actsOf))} disabled={!list.length} data-export-xlsx className={btn}><FileSpreadsheet size={16} /> {pick({ en: 'Excel: answers and corrections', fr: 'Excel : réponses et corrections' })}</button>
          <button onClick={() => downloadXlsx(`${base}-marks-${stamp}.xlsx`, [marksSheet(list, o, actsOf)])} disabled={!list.length} data-export-marks className={btn}><FileSpreadsheet size={16} /> {pick({ en: 'Excel: names and marks', fr: 'Excel : noms et notes' })}</button>
        </div>
        {showOpts && <ExportOptionsPanel o={o} set={setO} onReset={() => setO(DEFAULT_OPTS)} />}
        <p className="text-xs text-stone-600">{pick({ en: 'PDF: in the print window choose “Save as PDF”. Word: opens in Microsoft Word, where you can edit it. Excel: green ✓ correct, red ✗ wrong. Nothing is changed in the platform.', fr: 'PDF : dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ». Word : s’ouvre dans Microsoft Word, où vous pouvez le modifier. Excel : ✓ vert juste, ✗ rouge faux. Rien n’est modifié dans la plateforme.' })}</p>
      </div>
      {list.length === 0 && <p className="no-print mx-auto max-w-[210mm] px-2 text-stone-700">{pick({ en: 'No marked result yet. Mark the finished attempts on the Exams page first.', fr: 'Aucun résultat corrigé. Corrigez d’abord les copies terminées sur la page Examens.' })}</p>}
      <div ref={box} className="overflow-x-auto print:overflow-visible">{list.map((x) => view === 'paper' ? <PaperSheet key={x.r.id} {...x} cohort={cohort} course={d.course} o={o} acts={o.act.on ? actsOf(x.r.uid) : undefined} /> : <Report key={x.r.id} {...x} cohort={cohort} course={d.course} o={o} acts={o.act.on ? actsOf(x.r.uid) : undefined} />)}</div>
    </div>
  );
}

type Row4 = { r: Result; m: Member; p: Paper; a: Attempt | undefined };
const ok = (v: boolean): Cell => ({ v: v ? '✓' : '✗', s: v ? 'ok' : 'bad' });

/** Names and marks only (for the administration). */
function marksSheet(list: Row4[], o: ExportOpts, actsOf: (uid: string) => Acts): Sheet {
  const ex = o.xl.sections && list.some((x) => x.r.parts?.length);
  const ah = actHead(o, actsOf);
  return { name: 'Marks', rows: [
    ['Name', ...(o.id.org ? ['Organisation'] : []), ...(o.xl.email ? ['Email'] : []), ...(ex ? ['QCM', 'Exercise 1', 'Exercise 2'] : []), ...(o.xl.exam ? ['Exam mark /20'] : []), ...(o.xl.final ? ['Final mark /20'] : []), ...(o.xl.comp ? ['Compensated'] : []), ...(o.xl.released ? ['Released'] : []), ...ah],
    ...list.map(({ r, m }) => [m.name, ...(o.id.org ? [m.organisation] : []), ...(o.xl.email ? [m.email] : []), ...(ex ? [0, 1, 2].map((k) => r.parts?.[k] ? `${r.parts[k].score}/${r.parts[k].points}` : '') : []), ...(o.xl.exam ? [r.score] : []), ...(o.xl.final ? [{ v: finalMark(r), s: (finalMark(r) ?? 0) >= (r.passMark ?? 10) ? 'ok' : 'bad' } as Cell] : []), ...(o.xl.comp ? [r.comp ? 'yes' : ''] : []), ...(o.xl.released ? [r.released ? 'yes' : 'no'] : []), ...actCells(o, actsOf(r.uid))]),
  ] };
}

/** Activity columns: each chosen activity's mark and/or the average of the chosen ones (only when the professor adds them). */
function actHead(o: ExportOpts, actsOf: (uid: string) => Acts): string[] {
  if (!o.act.on) return [];
  const rows = actsOf('').rows;
  return [...(o.act.show !== 'avg' ? rows.map((a) => `${bare(a.id)} /20`) : []), ...(o.act.show !== 'each' ? ['Activities average /20'] : [])];
}
function actCells(o: ExportOpts, a: Acts): Cell[] {
  if (!o.act.on) return [];
  return [...(o.act.show !== 'avg' ? a.rows.map((x) => x.mark ?? 'not graded') : []), ...(o.act.show !== 'each' ? [a.avg ?? ''] : [])];
}

/** Every answer with its correction: a summary sheet, then one row per question, exercise item and written criterion. */
function answersBook(list: Row4[], o: ExportOpts, actsOf: (uid: string) => Acts): Sheet[] {
  const rows: Cell[][] = [['Name', 'Section', '#', 'Question id', 'Question / item', 'Candidate answer', 'Correct answer', 'Result', 'Mark']];
  const written: Cell[][] = [['Name', 'Exercise', 'Candidate written answer', ...[1, 2, 3, 4].map((k) => `Criterion ${k}`), 'Mark', 'Points', 'Status']];
  for (const { r, p, m } of list) {
    r.details.filter((dd) => !dd.ex).forEach((dd, i) => { const q = p.questions.find((x) => x.id === dd.id); const good = dd.mine === dd.correct;
      rows.push([m.name, 'QCM', i + 1, dd.id, { v: q?.stem, s: 'wrap' }, dd.mine >= 0 ? `${L[dd.mine]}. ${q?.options[dd.mine] ?? ''}` : 'No answer', `${L[dd.correct]}. ${q?.options[dd.correct] ?? ''}`, ok(good), good ? 1 : 0]); });
    for (const e of p.exercises ?? []) {
      const wp = r.parts?.find((x) => x.id === e.id && x.written);
      if (wp) {
        (wp.crit ?? []).forEach((c, k) => { const v = wp.marks?.[k] ?? 0; rows.push([m.name, `Written ${e.id}`, `W${k + 1}`, e.id, { v: c.label, s: 'wrap' }, k === 0 ? { v: wp.text || 'No answer', s: 'wrap' } : '', { v: c.ideas, s: 'wrap' }, v >= 1 ? ok(true) : v > 0 ? { v: '½', s: 'bold' } : ok(false), v]); });
        written.push([m.name, `${e.id} · ${e.title}`, { v: wp.text || 'No answer', s: 'wrap' }, ...(wp.crit ?? []).map((c, k) => `${c.label}: ${wp.marks?.[k] ?? 0}`), wp.score, wp.points, wp.pending ? 'proposed, to confirm' : 'confirmed']);
        continue;
      }
      r.details.filter((dd) => dd.ex === e.id).forEach((dd, k) => { const good = dd.mine === dd.correct;
        rows.push([m.name, `Exercise ${e.id}`, k + 1, dd.id, { v: e.items[k], s: 'wrap' }, dd.mine >= 0 ? e.choices[dd.mine] : 'No answer', e.choices[dd.correct], ok(good), good ? 1 : 0]); });
    }
  }
  const sum: Cell[][] = [['Name', ...(o.id.org ? ['Organisation'] : []), ...(o.id.email ? ['Email'] : []), 'Correct', 'Questions', ...[0, 1, 2].map((k) => `Section ${k + 1}`), 'Exam mark /20', 'Final mark /20', 'Compensation note', 'Released', ...actHead(o, actsOf)],
    ...list.map(({ r, m }) => [m.name, ...(o.id.org ? [m.organisation] : []), ...(o.id.email ? [m.email] : []), r.correct, r.total, ...[0, 1, 2].map((k) => r.parts?.[k] ? `${r.parts[k].id === 'qcm' ? 'QCM' : r.parts[k].id} ${r.parts[k].score}/${r.parts[k].points}` : ''), r.score, { v: finalMark(r), s: (finalMark(r) ?? 0) >= (r.passMark ?? 10) ? 'ok' : 'bad' } as Cell, r.comp?.note, r.released ? 'yes' : 'no', ...actCells(o, actsOf(r.uid))])];
  return [
    { name: 'Summary', rows: sum },
    { name: 'Answers', rows, widths: [22, 14, 5, 10, 60, 40, 40, 8, 6] },
    ...(written.length > 1 ? [{ name: 'Written answers', rows: written, widths: [22, 30, 80, 24, 24, 24, 24, 8, 8, 18] }] : []),
  ];
}

/** Word: the pages as shown, with their styles written inline (Word ignores the site's stylesheet), saved as a .doc that Word opens and edits. */
const KEEP_CSS = ['color', 'background-color', 'font-weight', 'font-style', 'font-size', 'font-family', 'text-align', 'vertical-align', 'white-space', 'border-top', 'border-right', 'border-bottom', 'border-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom', 'width', 'text-transform', 'letter-spacing', 'border-collapse'];
function downloadWord(name: string, root: HTMLElement) {
  const clone = root.cloneNode(true) as HTMLElement;
  const src = [root, ...root.querySelectorAll<HTMLElement>('*')];
  const dst = [clone, ...clone.querySelectorAll<HTMLElement>('*')];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el); const out = dst[i];
    const css = KEEP_CSS.map((k) => { const v = cs.getPropertyValue(k); if (!v || v === 'none' || v === 'normal' || v === 'auto' || v.startsWith('0px none') || v === 'rgba(0, 0, 0, 0)' || (k === 'width' && el.tagName !== 'TD' && el.tagName !== 'TH' && el.tagName !== 'TABLE')) return ''; return `${k}:${v}`; }).filter(Boolean).join(';');
    out.removeAttribute('class'); out.setAttribute('style', css);
  });
  clone.querySelectorAll('article').forEach((a, i) => { if (i > 0) a.setAttribute('style', `${a.getAttribute('style') ?? ''};page-break-before:always`); });
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${name}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]--><style>@page{size:21cm 29.7cm;margin:1.6cm}body{font-family:Calibri,Arial,sans-serif;font-size:10.5pt}table{border-collapse:collapse}</style></head><body>${clone.innerHTML}</body></html>`;
  const url = URL.createObjectURL(new Blob(['\ufeff', html], { type: 'application/msword' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Report({ r, m, p, a, cohort, course, o, acts }: { r: Result; m: Member; p: Paper; a?: Attempt; cohort: string; course: string; o: ExportOpts; acts?: Acts }) {
  const final = isFinal(r.examId);
  const c = courseById(course);
  const q = new Map(p.questions.map((x) => [x.id, x]));
  const parts = modules.map((mod, i) => {
    const ds = r.details.filter((dd) => q.get(dd.id)?.part === i + 1);
    return { id: mod.id, title: mod.title.en, n: ds.length, ok: ds.filter((dd) => dd.mine === dd.correct).length };
  }).filter((x) => x.n > 0);
  const unanswered = r.details.filter((dd) => dd.mine < 0).length;
  const qcm = r.details.filter((dd) => !dd.ex);
  const xs = p.exercises ?? [];
  const pts = r.parts;
  const letter = (k: number) => String.fromCharCode(65 + k);
  const start = a?.startedAt?.toMillis(); const end = a?.submittedAt?.toMillis() ?? (start ? start + p.minutes * 60000 : undefined);
  const used = start && end ? Math.min(p.minutes, Math.max(1, Math.round((end - start) / 60000))) : undefined;
  const ref = `${final ? 'FE' : 'DG'}-${r.id.slice(0, 6).toUpperCase()}`;
  const anyCorr = o.sec.correction || (o.sec.exercises && xs.some((e) => !pts?.find((x) => x.id === e.id && x.written))) || (o.sec.written && xs.some((e) => pts?.find((x) => x.id === e.id && x.written)));
  const order = [(o.sec.parts || (o.sec.sections && pts)) && 'res', acts && acts.rows.length && 'act', anyCorr && 'corr'].filter(Boolean) as string[];
  const num = { res: String(order.indexOf('res') + 1), act: String(order.indexOf('act') + 1), corr: String(order.indexOf('corr') + 1) };
  return (
    <article className="exam-report mx-auto mb-8 max-w-[210mm] bg-white px-[16mm] py-[14mm] text-[10.5pt] leading-snug text-stone-900 shadow-lg print:mb-0 print:max-w-none print:p-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b-2 border-stone-900 pb-3">
        <div>
          <div className="text-[13pt] font-semibold">{c?.title.en ?? '5-Day Program in Cybersecurity: Cyber Defense Operations'}</div>
          {o.id.cohort && cohort !== c?.title.en && <div className="text-[9.5pt] text-stone-600">{cohort}</div>}
        </div>
        <div className="text-right text-[9pt] text-stone-600"><div>Reference</div><div className="font-mono text-[10pt] text-stone-900">{ref}</div><div className="mt-1">Issued {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</div></div>
      </header>

      <h1 className="mt-5 text-center text-[16pt] font-semibold tracking-wide">{final ? 'FINAL EXAMINATION REPORT' : 'DIAGNOSTIC ASSESSMENT REPORT'}</h1>
      <p className="text-center text-[9.5pt] text-stone-600">{final ? (xs.length && pts ? `Multiple-choice questions (${qcm.length}, ${pts[0]?.points} points) and ${xs.length} exercises (${pts.slice(1).map((x) => x.points).join(' + ')} points) · ${p.minutes} minutes` : `Multiple-choice examination · ${r.total} questions · ${p.minutes} minutes`) : `Diagnostic test · ${r.total} questions · ${p.minutes} minutes · formative, not graded`}</p>

      <Ident o={o} m={m} start={fmt(start)} end={a?.status === 'submitted' ? fmt(end) : `${fmt(end)} (time limit)`} used={used ? `${used} of ${p.minutes} min` : '—'} />

      <table className="mt-5 w-full border-collapse border border-stone-900 text-center"><tbody><tr>
        {r.comp ? <><Box k="Final mark" v={`${finalMark(r)} / 20`} big /><Box k="Exam mark" v={`${r.score} / 20`} /></> : <Box k="Score" v={`${r.score} / 20`} big />}
        <Box k="Correct answers" v={`${r.correct} / ${r.total}`} />
        <Box k="Unanswered" v={String(unanswered)} />
        {!final && <Box k="Starting level" v={level(r.score)} />}
      </tr></tbody></table>
      {o.sec.comp && r.comp && <p className="mt-1 text-[9pt] text-stone-700" data-report-comp>Final mark compensated by the examiner with the activities (activities average {r.comp.act ?? '—'}/20; exam mark {r.score}/20).{r.comp.note ? ` ${r.comp.note}` : ''}</p>}
      {!final && <p className="mt-1 text-[9pt] text-stone-600">Starting level: Beginner &lt; 8 ≤ Basic &lt; 12 ≤ Intermediate &lt; 16 ≤ Advanced.</p>}

      {(o.sec.parts || (o.sec.sections && pts)) && <h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">{num.res}. Results by Part</h2>}
      {o.sec.parts && <table className="mt-2 w-full border-collapse text-[9.5pt]" data-report-parts>
        <thead><tr className="bg-stone-100"><Th>Part</Th><Th>Topic</Th><Th right>Correct</Th><Th right>Rate</Th></tr></thead>
        <tbody>{parts.map((x) => <tr key={x.id}><Td>{x.id}</Td><Td>{x.title}</Td><Td right>{x.ok} / {x.n}</Td><Td right>{Math.round((x.ok / x.n) * 100)}%</Td></tr>)}</tbody>
      </table>}

      {o.sec.sections && pts && <table className="mt-3 w-full border-collapse text-[9.5pt]" data-report-sections>
        <thead><tr className="bg-stone-100"><Th>Section</Th><Th right>Correct</Th><Th right>Points</Th></tr></thead>
        <tbody>{pts.map((x) => { const e = xs.find((y) => y.id === x.id); return <tr key={x.id}><Td>{x.id === 'qcm' ? 'Multiple-choice questions' : `${x.written ? 'Written exercise' : `Exercise ${e?.pool ?? ''}`} · P${e?.part ?? ''} · ${e?.title ?? x.id}${x.pending ? ' (proposed, to confirm)' : ''}`}</Td><Td right>{x.correct} / {x.total}</Td><Td right>{x.score} / {x.points}</Td></tr>; })}</tbody>
      </table>}

      {acts && <ActsTable acts={acts} show={o.act.show} n={num.act} />}

      {anyCorr && <><h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">{num.corr}. Detailed correction</h2>
      <table className="mt-2 w-full border-collapse text-[9pt]" data-report-correction>
        <thead><tr className="bg-stone-100"><Th>#</Th><Th>Question and explanation</Th><Th>Answer</Th><Th>Key</Th><Th>Mark</Th></tr></thead>
        <tbody>{(o.sec.correction ? qcm : []).map((dd, i) => {
          const x = q.get(dd.id); const ok = dd.mine === dd.correct;
          return (
            <tr key={dd.id} className="break-inside-avoid align-top">
              <Td>{i + 1}</Td>
              <Td><div className="font-medium">{x?.stem}</div>
                <div className="mt-0.5 text-stone-700">{dd.mine >= 0 && <>Candidate: {L[dd.mine]}. {x?.options[dd.mine]}<br /></>}{!ok && <>Correct: {L[dd.correct]}. {x?.options[dd.correct]}<br /></>}<i>{dd.why}</i> <span className="whitespace-nowrap text-stone-500">[{dd.id} · {dd.source}]</span></div></Td>
              <Td center>{dd.mine >= 0 ? L[dd.mine] : '—'}</Td><Td center>{L[dd.correct]}</Td>
              <Td center><Sign ok={ok} /> <b>{ok ? '1' : '0'}</b></Td>
            </tr>);
        })}
        {xs.map((e) => { const ds = r.details.filter((dd) => dd.ex === e.id); const wp = pts?.find((x) => x.id === e.id && x.written);
          if (wp && !o.sec.written) return [];
          if (!wp && !o.sec.exercises) return [];
          if (wp) return [
            <tr key={e.id} className="break-inside-avoid bg-stone-50"><Td>{''}</Td><Td><b>Written exercise · P{e.part} · {e.title}</b><div className="text-stone-700">{e.scenario}</div></Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td></tr>,
            <tr key={`${e.id}-t`} className="break-inside-avoid align-top"><Td>{''}</Td><Td><div className="whitespace-pre-wrap">{wp.text || '—'}</div></Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td></tr>,
            ...(wp.crit ?? []).map((c, k) => (
              <tr key={`${e.id}-c${k}`} className="break-inside-avoid align-top"><Td>W{k + 1}</Td><Td><span className="font-medium">{c.label}</span> <span className="text-stone-700">{c.ideas}</span></Td><Td center>{''}</Td><Td center>1</Td><Td center><Sign ok={(wp.marks?.[k] ?? 0) >= 1} half={(wp.marks?.[k] ?? 0) > 0 && (wp.marks?.[k] ?? 0) < 1} /> <b>{wp.marks?.[k] ?? 0}</b></Td></tr>)),
            <tr key={`${e.id}-s`} className="break-inside-avoid"><Td>{''}</Td><Td><i>{wp.pending ? 'Proposed mark, not yet confirmed by the examiner' : 'Mark confirmed by the examiner'}: {wp.score} / {wp.points}</i></Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td></tr>];
          return [
          <tr key={e.id} className="break-inside-avoid bg-stone-50"><Td>{''}</Td><Td><b>Exercise {e.pool} · P{e.part} · {e.title}</b><div className="text-stone-700">{e.scenario}</div></Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td></tr>,
          ...ds.map((dd, k) => { const ok = dd.mine === dd.correct; return (
            <tr key={dd.id} className="break-inside-avoid align-top">
              <Td>{e.pool}{k + 1}</Td>
              <Td><div className="font-medium">{e.items[k]}</div>
                <div className="mt-0.5 text-stone-700">{dd.mine >= 0 && <>Candidate: {e.choices[dd.mine]}<br /></>}{!ok && <>Correct: {e.choices[dd.correct]}<br /></>}<i>{dd.why}</i> <span className="whitespace-nowrap text-stone-500">[{e.id}]</span></div></Td>
              <Td center>{dd.mine >= 0 ? letter(dd.mine) : '—'}</Td><Td center>{letter(dd.correct)}</Td>
              <Td center><Sign ok={ok} /> <b>{ok ? '1' : '0'}</b></Td>
            </tr>); })]; })}
        <tr className="break-inside-avoid bg-stone-100 font-semibold"><Td>{''}</Td><Td>Total</Td><Td>{''}</Td><Td>{''}</Td><Td center>{r.correct}/{r.total}</Td></tr></tbody>
      </table></>}

      <footer className="mt-6 border-t border-stone-300 pt-2 text-[8pt] text-stone-500">Confidential</footer>
    </article>
  );
}

/** Candidate block as a table (also keeps its layout in Word). */
const Ident = ({ m, start, end, used, o }: { m: Member; start: string; end: string; used: string; o: ExportOpts }) => {
  const f: [string, string][] = [['Candidate', m.name], ...(o.id.org ? [['Organisation', m.organisation || '—'] as [string, string]] : []), ...(o.id.email ? [['Email', m.email] as [string, string]] : []),
    ...(o.id.started ? [['Started', start] as [string, string]] : []), ...(o.id.submitted ? [['Submitted', end] as [string, string]] : []), ...(o.id.used ? [['Time used', used] as [string, string]] : [])];
  const rowsOf = f.reduce<[string, string][][]>((acc, x, i) => { if (i % 2 === 0) acc.push([x]); else acc[acc.length - 1].push(x); return acc; }, []);
  return (
  <table className="mt-5 w-full border-collapse text-[10pt]" data-ident><tbody>
    {rowsOf.map((row, i) => (
      <tr key={i}>{row.map(([k, v]) => [<td key={k} className="w-28 border-b border-dotted border-stone-300 py-0.5 pr-2 text-stone-600">{k}</td>, <td key={`${k}v`} className="border-b border-dotted border-stone-300 py-0.5 pr-6 font-medium">{v}</td>])}</tr>))}
  </tbody></table>);
};

/** The chosen activities with their marks and/or average (added only when the professor ticks it in Export options). */
function ActsTable({ acts, show, n }: { acts: Acts; show: ExportOpts['act']['show']; n?: string }) {
  if (!acts.rows.length) return null;
  return (
    <section className="break-inside-avoid" data-report-acts>
      <h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">{n ? `${n}. ` : ''}Activities</h2>
      <table className="mt-2 w-full border-collapse text-[9.5pt]">
        {show !== 'avg' && <thead><tr className="bg-stone-100"><Th>Activity</Th><Th>Title</Th><Th right>Mark</Th></tr></thead>}
        <tbody>
          {show !== 'avg' && acts.rows.map((x) => <tr key={x.id}><Td>{x.id}</Td><Td>{x.title}</Td><Td right>{x.mark === null ? 'not graded' : `${x.mark} / 20`}</Td></tr>)}
          {show !== 'each' && <tr className="bg-stone-100 font-semibold"><Td>{''}</Td><Td>{`Average of ${acts.n} graded activit${acts.n === 1 ? 'y' : 'ies'}${acts.n < acts.rows.length ? ` (of ${acts.rows.length} chosen)` : ''}`}</Td><Td right>{acts.avg === null ? '—' : `${acts.avg} / 20`}</Td></tr>}
        </tbody>
      </table>
    </section>);
}
/** Green tick for a correct answer, red cross for a wrong one (orange half for a half mark). */
export const Sign = ({ ok, half }: { ok: boolean; half?: boolean }) => <span style={{ color: half ? '#d97706' : ok ? '#15803d' : '#dc2626', fontWeight: 700 }} aria-label={half ? 'half' : ok ? 'correct' : 'incorrect'}>{half ? '½' : ok ? '✓' : '✗'}</span>;
const Box = ({ k, v, big }: { k: string; v: string; big?: boolean }) => <td className="border-l border-stone-900 px-2 py-2 first:border-l-0"><div className="text-[8.5pt] uppercase tracking-wide text-stone-600">{k}</div><div className={big ? 'text-[16pt] font-semibold' : 'text-[12pt] font-semibold'}>{v}</div></td>;
const Th = ({ children, right }: { children: React.ReactNode; right?: boolean }) => <th className={`border border-stone-400 px-1.5 py-1 font-semibold ${right ? 'text-right' : 'text-left'}`}>{children}</th>;
const Td = ({ children, right, center }: { children: React.ReactNode; right?: boolean; center?: boolean }) => <td className={`border border-stone-300 px-1.5 py-1 ${right ? 'text-right tabular-nums' : center ? 'text-center' : ''}`}>{children}</td>;

/** The candidate's paper as the administration expects it from a written exam: every question with its options,
 *  the box the candidate ticked, a green tick or red cross with the mark, the written answer with the examiner's
 *  marks, the total and the examiner's signature. No explanations. */
function PaperSheet({ r, m, p, a, cohort, course, o, acts }: { r: Result; m: Member; p: Paper; a?: Attempt; cohort: string; course: string; o: ExportOpts; acts?: Acts }) {
  const final = isFinal(r.examId);
  const c = courseById(course);
  const xs = p.exercises ?? [];
  const qcm = r.details.filter((dd) => !dd.ex);
  const start = a?.startedAt?.toMillis(); const end = a?.submittedAt?.toMillis() ?? (start ? start + p.minutes * 60000 : undefined);
  const used = start && end ? Math.min(p.minutes, Math.max(1, Math.round((end - start) / 60000))) : undefined;
  const box = (on: boolean) => <span style={{ fontFamily: 'monospace' }}>{on ? '☒' : '☐'}</span>;
  const sec = (id: string) => r.parts?.find((x) => x.id === id);
  return (
    <article className="exam-report exam-paper mx-auto mb-8 max-w-[210mm] bg-white px-[16mm] py-[14mm] text-[10.5pt] leading-snug text-stone-900 shadow-lg print:mb-0 print:max-w-none print:p-0 print:shadow-none" data-exam-paper={r.id}>
      <header className="border-b-2 border-stone-900 pb-2">
        <div className="text-[13pt] font-semibold">{c?.title.en ?? '5-Day Program in Cybersecurity: Cyber Defense Operations'}</div>
        {o.id.cohort && cohort !== c?.title.en && <div className="text-[9.5pt] text-stone-600">{cohort}</div>}
      </header>
      <h1 className="mt-4 text-center text-[15pt] font-semibold tracking-wide">{final ? 'FINAL EXAMINATION · CANDIDATE PAPER' : 'DIAGNOSTIC TEST · CANDIDATE PAPER'}</h1>
      <p className="text-center text-[9.5pt] text-stone-600">Corrected and marked by the examiner · {p.minutes} minutes</p>
      <Ident o={o} m={m} start={fmt(start)} end={a?.status === 'submitted' ? fmt(end) : `${fmt(end)} (time limit)`} used={used ? `${used} of ${p.minutes} min` : '—'} />

      {o.sec.correction && <><h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">{xs.length ? `Part 1 · Multiple-choice questions${sec('qcm') ? ` (${sec('qcm')!.points} points)` : ''}` : 'Multiple-choice questions'}</h2>
      <table className="mt-2 w-full border-collapse text-[9.5pt]">
        <thead><tr className="bg-stone-100"><Th>#</Th><Th>Question and answers (☒ = candidate’s answer)</Th><Th>Result</Th></tr></thead>
        <tbody>{qcm.map((dd, i) => { const q = p.questions.find((x) => x.id === dd.id); const ok = dd.mine === dd.correct; return (
          <tr key={dd.id} className="break-inside-avoid align-top">
            <Td>{i + 1}</Td>
            <Td><div className="font-medium">{q?.stem}</div>
              {(q?.options ?? []).map((o, k) => <div key={k} className={k === dd.correct ? 'font-semibold' : ''} style={k === dd.mine ? { color: ok ? '#15803d' : '#dc2626' } : undefined}>{box(k === dd.mine)} {L[k]}. {o}{k === dd.correct && !ok ? '  ← correct answer' : ''}</div>)}
              {dd.mine < 0 && <div className="italic text-stone-500">No answer</div>}</Td>
            <Td center><Sign ok={ok} /> <b>{ok ? 1 : 0}</b></Td>
          </tr>); })}
        <tr className="bg-stone-100 font-semibold"><Td>{''}</Td><Td>Correct answers</Td><Td center>{qcm.filter((dd) => dd.mine === dd.correct).length}/{qcm.length}{sec('qcm') ? ` · ${sec('qcm')!.score}/${sec('qcm')!.points} pts` : ''}</Td></tr></tbody>
      </table></>}

      {xs.map((e, n) => { const wp = r.parts?.find((x) => x.id === e.id && x.written); const ds = r.details.filter((dd) => dd.ex === e.id); const sp = sec(e.id); if (wp ? !o.sec.written : !o.sec.exercises) return null; return (
        <section key={e.id} className="break-inside-avoid">
          <h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">Part {n + 2} · {wp ? 'Written exercise' : 'Exercise'} · {e.title}{sp ? ` (${sp.points} points)` : ''}</h2>
          <p className="mt-1 text-[9.5pt] text-stone-700">{e.scenario}</p>
          {wp ? <table className="mt-2 w-full border-collapse text-[9.5pt]"><tbody>
            <tr className="align-top"><Td>{''}</Td><Td><div className="text-[8.5pt] uppercase tracking-wide text-stone-500">Candidate’s answer</div><div className="whitespace-pre-wrap">{wp.text || '—'}</div></Td><Td>{''}</Td></tr>
            {(wp.crit ?? []).map((cr, k) => { const v = wp.marks?.[k] ?? 0; return <tr key={k} className="break-inside-avoid align-top"><Td>W{k + 1}</Td><Td><span className="font-medium">{cr.label}</span></Td><Td center><Sign ok={v >= 1} half={v > 0 && v < 1} /> <b>{v}</b></Td></tr>; })}
            <tr className="bg-stone-100 font-semibold"><Td>{''}</Td><Td>{wp.pending ? 'Proposed mark (not yet confirmed)' : 'Mark'}</Td><Td center>{wp.score}/{wp.points} pts</Td></tr>
          </tbody></table> : <table className="mt-2 w-full border-collapse text-[9.5pt]">
            <thead><tr className="bg-stone-100"><Th>#</Th><Th>Item · candidate’s answer</Th><Th>Result</Th></tr></thead>
            <tbody>{ds.map((dd, k) => { const ok = dd.mine === dd.correct; return (
              <tr key={dd.id} className="break-inside-avoid align-top"><Td>{k + 1}</Td>
                <Td><div className="font-medium">{e.items[k]}</div><div style={{ color: ok ? '#15803d' : '#dc2626' }}>{dd.mine >= 0 ? e.choices[dd.mine] : 'No answer'}</div>{!ok && <div className="font-semibold">Correct answer: {e.choices[dd.correct]}</div>}</Td>
                <Td center><Sign ok={ok} /> <b>{ok ? 1 : 0}</b></Td></tr>); })}
              <tr className="bg-stone-100 font-semibold"><Td>{''}</Td><Td>Correct answers</Td><Td center>{ds.filter((dd) => dd.mine === dd.correct).length}/{ds.length}{sp ? ` · ${sp.score}/${sp.points} pts` : ''}</Td></tr></tbody>
          </table>}
        </section>); })}

      <table className="mt-6 w-full border-collapse border border-stone-900 text-center break-inside-avoid"><tbody><tr>
        <Box k={r.comp ? 'Exam mark' : 'Mark'} v={`${r.score} / 20`} big={!r.comp} />
        {r.comp && <Box k="Final mark (compensated)" v={`${finalMark(r)} / 20`} big />}
        <Box k="Correct answers" v={`${r.correct} / ${r.total}`} />
      </tr></tbody></table>
      {o.sec.comp && r.comp && <p className="mt-1 text-[9pt] text-stone-700">Compensated by the examiner with the activities (activities average {r.comp.act ?? '—'}/20).{r.comp.note ? ` ${r.comp.note}` : ''}</p>}
      {acts && <ActsTable acts={acts} show={o.act.show} />}
      {o.sec.sign && <table className="mt-8 w-full text-[10pt] break-inside-avoid" data-paper-sign><tbody><tr>
        <td className="w-1/2 pr-6 align-top"><div className="text-stone-600">Examiner</div><div className="mt-1 font-medium">Chakir El Mostapha</div></td>
        <td className="align-top"><div className="text-stone-600">Date and signature</div><div className="mt-10 border-b border-stone-500" /></td>
      </tr></tbody></table>}
      <footer className="mt-6 border-t border-stone-300 pt-2 text-[8pt] text-stone-500">Confidential · {r.id.slice(0, 6).toUpperCase()}</footer>
    </article>
  );
}
