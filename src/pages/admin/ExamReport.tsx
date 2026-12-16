import { useParams, Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { courseById, modules } from '../../data/courses';
import { paperOf, passMarkOf, type Attempt, type Paper, type Result } from '../../lib/exam';
import type { Member } from '../../lib/data';
import { useExamData } from './Exams';
import { useCohortName } from './Admin';

// Examination reports for the administration: one A4 report per participant, with the full correction.
// Opened from Exams → "Exam reports (PDF)"; printed with the browser ("Save as PDF"), one page break per participant.

const L = 'ABCD';
const fmt = (ms?: number) => ms ? new Date(ms).toLocaleString('en-GB', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Casablanca' }) + ' (Casablanca)' : '—';
const level = (s: number) => s >= 16 ? 'Advanced' : s >= 12 ? 'Intermediate' : s >= 8 ? 'Basic' : 'Beginner';
const mention = (s: number) => s >= 16 ? 'Very good (Très bien)' : s >= 14 ? 'Good (Bien)' : s >= 12 ? 'Fairly good (Assez bien)' : s >= 10 ? 'Pass (Passable)' : 'Not passed (Ajourné)';

export function ExamReportPage() {
  const { examId = 'final', uid } = useParams();
  const { pick } = useI18n();
  const d = useExamData();
  const cohort = useCohortName();
  const list = d.results
    .filter((r) => r.examId === examId && (!uid || r.uid === uid))
    .map((r) => ({ r, m: d.members.find((m) => m.id === r.uid), p: paperOf(d.papers, r.id, r.n ?? 1), a: d.attempts.find((a) => a.id === r.id) }))
    .filter((x): x is { r: Result; m: Member; p: Paper; a: Attempt | undefined } => !!x.m && !!x.p)
    .sort((x, y) => x.m.name.localeCompare(y.m.name));
  return (
    <div className="min-h-screen bg-stone-200 py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center gap-3 px-2 text-sm text-stone-800">
        <Link to="/admin/exams" className="underline">← {pick({ en: 'Exams', fr: 'Examens' })}</Link>
        <span className="mr-auto">{list.length} {pick({ en: 'report(s)', fr: 'rapport(s)' })} · {pick({ en: 'In the print window choose “Save as PDF”.', fr: 'Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ».' })}</span>
        <button onClick={() => window.print()} disabled={!list.length} className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 font-semibold text-white disabled:opacity-40"><Printer size={16} /> {pick({ en: 'Download PDF', fr: 'Télécharger le PDF' })}</button>
      </div>
      {list.length === 0 && <p className="no-print mx-auto max-w-[210mm] px-2 text-stone-700">{pick({ en: 'No marked result yet. Mark the finished attempts on the Exams page first.', fr: 'Aucun résultat corrigé. Corrigez d’abord les copies terminées sur la page Examens.' })}</p>}
      {list.map((x) => <Report key={x.r.id} {...x} cohort={cohort} course={d.course} />)}
    </div>
  );
}

function Report({ r, m, p, a, cohort, course }: { r: Result; m: Member; p: Paper; a?: Attempt; cohort: string; course: string }) {
  const final = r.examId === 'final';
  const c = courseById(course);
  const pass = r.passMark ?? passMarkOf(course);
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
  return (
    <article className="exam-report mx-auto mb-8 max-w-[210mm] bg-white px-[16mm] py-[14mm] text-[10.5pt] leading-snug text-stone-900 shadow-lg print:mb-0 print:max-w-none print:p-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b-2 border-stone-900 pb-3">
        <div>
          <div className="text-[13pt] font-semibold">{c?.title.en ?? '5-Day Program in Cybersecurity: Cyber Defense Operations'}</div>
          {cohort !== c?.title.en && <div className="text-[9.5pt] text-stone-600">{cohort}</div>}
        </div>
        <div className="text-right text-[9pt] text-stone-600"><div>Reference</div><div className="font-mono text-[10pt] text-stone-900">{ref}</div><div className="mt-1">Issued {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</div></div>
      </header>

      <h1 className="mt-5 text-center text-[16pt] font-semibold tracking-wide">{final ? 'FINAL EXAMINATION REPORT' : 'DIAGNOSTIC ASSESSMENT REPORT'}</h1>
      <p className="text-center text-[9.5pt] text-stone-600">{final ? (xs.length && pts ? `Multiple-choice questions (${qcm.length}, ${pts[0]?.points} points) and ${xs.length} exercises (${pts.slice(1).map((x) => x.points).join(' + ')} points) · ${p.minutes} minutes · pass mark ${pass}/20` : `Multiple-choice examination · ${r.total} questions · ${p.minutes} minutes · pass mark ${pass}/20`) : `Monday diagnostic · ${r.total} questions · ${p.minutes} minutes · formative, not graded`}</p>

      <section className="mt-5 grid grid-cols-2 gap-x-8 gap-y-1 text-[10pt]">
        <Row k="Candidate" v={m.name} /><Row k="Organisation" v={m.organisation || '—'} />
        <Row k="Email" v={m.email} /><Row k="Started" v={fmt(start)} />
        <Row k="Submitted" v={a?.status === 'submitted' ? fmt(end) : `${fmt(end)} (time limit)`} /><Row k="Time used" v={used ? `${used} of ${p.minutes} min` : '—'} />
      </section>

      <section className="mt-5 grid grid-cols-4 border border-stone-900 text-center">
        <Box k="Score" v={`${r.score} / 20`} big />
        <Box k="Correct answers" v={`${r.correct} / ${r.total}`} />
        <Box k="Unanswered" v={String(unanswered)} />
        <Box k={final ? 'Decision' : 'Starting level'} v={final ? (r.passed ? 'PASSED' : 'NOT PASSED') : level(r.score)} />
      </section>
      <p className="mt-1 text-[9pt] text-stone-600">{final ? `Mention: ${mention(r.score)}. ` : 'Starting level: Beginner < 8 ≤ Basic < 12 ≤ Intermediate < 16 ≤ Advanced. '}{pts ? `Score = QCM correct / ${qcm.length} × ${pts[0]?.points} + each exercise's correct items / items × its points, no negative marking.` : 'Score = correct answers / questions × 20, one point per question, no negative marking.'}</p>

      <h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">1. Results by Part</h2>
      <table className="mt-2 w-full border-collapse text-[9.5pt]">
        <thead><tr className="bg-stone-100"><Th>Part</Th><Th>Topic</Th><Th right>Correct</Th><Th right>Rate</Th></tr></thead>
        <tbody>{parts.map((x) => <tr key={x.id}><Td>{x.id}</Td><Td>{x.title}</Td><Td right>{x.ok} / {x.n}</Td><Td right>{Math.round((x.ok / x.n) * 100)}%</Td></tr>)}</tbody>
      </table>

      {pts && <table className="mt-3 w-full border-collapse text-[9.5pt]" data-report-sections>
        <thead><tr className="bg-stone-100"><Th>Section</Th><Th right>Correct</Th><Th right>Points</Th></tr></thead>
        <tbody>{pts.map((x) => { const e = xs.find((y) => y.id === x.id); return <tr key={x.id}><Td>{x.id === 'qcm' ? 'Multiple-choice questions' : `${x.written ? 'Written exercise' : `Exercise ${e?.pool ?? ''}`} · P${e?.part ?? ''} · ${e?.title ?? x.id}${x.pending ? ' (proposed, to confirm)' : ''}`}</Td><Td right>{x.correct} / {x.total}</Td><Td right>{x.score} / {x.points}</Td></tr>; })}</tbody>
      </table>}

      <h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">2. Detailed correction</h2>
      <table className="mt-2 w-full border-collapse text-[9pt]">
        <thead><tr className="bg-stone-100"><Th>#</Th><Th>Question and explanation</Th><Th>Answer</Th><Th>Key</Th><Th>Mark</Th></tr></thead>
        <tbody>{qcm.map((dd, i) => {
          const x = q.get(dd.id); const ok = dd.mine === dd.correct;
          return (
            <tr key={dd.id} className="break-inside-avoid align-top">
              <Td>{i + 1}</Td>
              <Td><div className="font-medium">{x?.stem}</div>
                <div className="mt-0.5 text-stone-700">{dd.mine >= 0 && <>Candidate: {L[dd.mine]}. {x?.options[dd.mine]}<br /></>}{!ok && <>Correct: {L[dd.correct]}. {x?.options[dd.correct]}<br /></>}<i>{dd.why}</i> <span className="whitespace-nowrap text-stone-500">[{dd.id} · {dd.source}]</span></div></Td>
              <Td center>{dd.mine >= 0 ? L[dd.mine] : '—'}</Td><Td center>{L[dd.correct]}</Td>
              <Td center><b>{ok ? '1' : '0'}</b></Td>
            </tr>);
        })}
        {xs.map((e) => { const ds = r.details.filter((dd) => dd.ex === e.id); const wp = pts?.find((x) => x.id === e.id && x.written);
          if (wp) return [
            <tr key={e.id} className="break-inside-avoid bg-stone-50"><Td>{''}</Td><Td><b>Written exercise · P{e.part} · {e.title}</b><div className="text-stone-700">{e.scenario}</div></Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td></tr>,
            <tr key={`${e.id}-t`} className="break-inside-avoid align-top"><Td>{''}</Td><Td><div className="whitespace-pre-wrap">{wp.text || '—'}</div></Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td></tr>,
            ...(wp.crit ?? []).map((c, k) => (
              <tr key={`${e.id}-c${k}`} className="break-inside-avoid align-top"><Td>W{k + 1}</Td><Td><span className="font-medium">{c.label}</span> <span className="text-stone-700">{c.ideas}</span></Td><Td center>{''}</Td><Td center>1</Td><Td center><b>{wp.marks?.[k] ?? 0}</b></Td></tr>)),
            <tr key={`${e.id}-s`} className="break-inside-avoid"><Td>{''}</Td><Td><i>{wp.pending ? 'Proposed mark, not yet confirmed by the examiner' : 'Mark confirmed by the examiner'}: {wp.score} / {wp.points}</i></Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td></tr>];
          return [
          <tr key={e.id} className="break-inside-avoid bg-stone-50"><Td>{''}</Td><Td><b>Exercise {e.pool} · P{e.part} · {e.title}</b><div className="text-stone-700">{e.scenario}</div></Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td></tr>,
          ...ds.map((dd, k) => { const ok = dd.mine === dd.correct; return (
            <tr key={dd.id} className="break-inside-avoid align-top">
              <Td>{e.pool}{k + 1}</Td>
              <Td><div className="font-medium">{e.items[k]}</div>
                <div className="mt-0.5 text-stone-700">{dd.mine >= 0 && <>Candidate: {e.choices[dd.mine]}<br /></>}{!ok && <>Correct: {e.choices[dd.correct]}<br /></>}<i>{dd.why}</i> <span className="whitespace-nowrap text-stone-500">[{e.id}]</span></div></Td>
              <Td center>{dd.mine >= 0 ? letter(dd.mine) : '—'}</Td><Td center>{letter(dd.correct)}</Td>
              <Td center><b>{ok ? '1' : '0'}</b></Td>
            </tr>); })]; })}
        <tr className="break-inside-avoid bg-stone-100 font-semibold"><Td>{''}</Td><Td>Total</Td><Td>{''}</Td><Td>{''}</Td><Td center>{r.correct}/{r.total}</Td></tr></tbody>
      </table>

      <footer className="mt-6 border-t border-stone-300 pt-2 text-[8pt] text-stone-500">Confidential</footer>
    </article>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div className="flex gap-2 border-b border-dotted border-stone-300 py-0.5"><span className="w-28 shrink-0 text-stone-600">{k}</span><span className="font-medium">{v}</span></div>;
const Box = ({ k, v, big }: { k: string; v: string; big?: boolean }) => <div className="border-l border-stone-900 px-2 py-2 first:border-l-0"><div className="text-[8.5pt] uppercase tracking-wide text-stone-600">{k}</div><div className={big ? 'text-[16pt] font-semibold' : 'text-[12pt] font-semibold'}>{v}</div></div>;
const Th = ({ children, right }: { children: React.ReactNode; right?: boolean }) => <th className={`border border-stone-400 px-1.5 py-1 font-semibold ${right ? 'text-right' : 'text-left'}`}>{children}</th>;
const Td = ({ children, right, center }: { children: React.ReactNode; right?: boolean; center?: boolean }) => <td className={`border border-stone-300 px-1.5 py-1 ${right ? 'text-right tabular-nums' : center ? 'text-center' : ''}`}>{children}</td>;
