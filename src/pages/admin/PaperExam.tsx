import { xid, examKind, isFinal, partTag } from '../../lib/space';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer, RefreshCw } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { courseById, modules } from '../../data/courses';
import { drawExercises, drawPaper, minutesOf, perPartOf, pointsOf, poolPerPart, spread, useBank, useExercises, type BankQ, type ExBank, type ExamId, type PaperQ, type PaperX } from '../../lib/exam';
import { useExamData } from './Exams';
import { useCohortName } from './Admin';

// Paper exam (backup for "paper and pencil"): the professor draws one or more variants with the same rules as the online
// exam, prints the question papers (candidate details left blank) and, separately, the answer key of each variant.
// Nothing is saved: a new draw gives new variants, so print the keys together with the papers.

const L = 'ABCD';
const LETTERS = 'ABCDEFGH';

/** xs: exercises on this paper; xkey[k][i]: letter of the right choice for item i of exercise k. points: [QCM, A, B] when there are exercises. */
interface Variant { code: string; questions: PaperQ[]; key: string[]; xs: PaperX[]; xkey: string[][]; points?: number[] }

const correctLetter = (q: PaperQ, bank: Map<string, BankQ>) => {
  const b = bank.get(q.id); if (!b) return '?';
  return L[q.order ? q.order.indexOf(b.correct) : b.correct];
};
const exLetters = (x: PaperX, exs: Map<string, ExBank>) => { const b = exs.get(x.id); return x.items.map((_, i) => b ? LETTERS[x.order ? x.order.indexOf(b.items[i].correct) : b.items[i].correct] : '?'); };

export function PaperExamPage() {
  const { examId: raw = 'final' } = useParams();
  const examId: ExamId = xid(examKind(raw));
  const { pick } = useI18n();
  const bank = useBank(true);
  const exs = useExercises(true);
  const exById = useMemo(() => new Map(exs.map((x) => [x.id, x])), [exs]);
  const d = useExamData();
  const cohort = useCohortName();
  const st = d.cfg?.[examId];
  const [course, setCourse] = useState<string | null>(null);
  const c = course ?? d.course;
  const pools = useMemo(() => poolPerPart(bank, c), [bank, c]);
  const [counts, setCounts] = useState<number[] | null>(null);
  const per = counts ?? perPartOf(c, st);
  const [shuffleQ, setShuffleQ] = useState(true);
  const [shuffleO, setShuffleO] = useState(true);
  const [minutes, setMinutes] = useState<number | null>(null);
  const mins = minutes ?? minutesOf(examId, c, st);
  const [nVar, setNVar] = useState(2);
  const [withEx, setWithEx] = useState<boolean | null>(null);
  const exOn = isFinal(examId) && (withEx ?? !!st?.exercises) && exs.length > 0;
  const [variants, setVariants] = useState<Variant[]>([]);
  const [mode, setMode] = useState<'papers' | 'keys'>('papers');
  const byId = useMemo(() => new Map(bank.map((q) => [q.id, q])), [bank]);
  const total = examKind(examId) === 'diagnostic' ? 10 : per.reduce((a, b) => a + b, 0);

  const generate = () => {
    const vs = Array.from({ length: nVar }, (_, i) => {
      const questions = drawPaper(bank, examId, c, { ...st, perPart: per, shuffleQuestions: shuffleQ, shuffleOptions: shuffleO });
      const xs = exOn ? drawExercises(exs, { shuffleOptions: shuffleO, exMode: st?.exMode }) : [];
      return { code: LETTERS[i], questions, key: questions.map((q) => correctLetter(q, byId)), xs, xkey: xs.map((x) => exLetters(x, exById)), ...(exOn ? { points: pointsOf(st) } : {}) };
    });
    setVariants(vs);
  };
  const print = (m: 'papers' | 'keys') => { setMode(m); setTimeout(() => window.print(), 50); };
  const inp = 'w-16 rounded border border-stone-400 bg-white px-2 py-1 text-right tabular-nums';
  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen bg-stone-200 py-6 text-stone-900 print:bg-white print:py-0" data-paper-mode={mode}>
      <div className="no-print mx-auto mb-4 max-w-[210mm] space-y-3 px-2 text-sm">
        <Link to="/admin/exams" className="underline">← {pick({ en: 'Exams', fr: 'Examens' })}</Link>
        <div className="rounded-xl bg-white p-4 shadow">
          <h1 className="text-lg font-semibold">{pick({ en: 'Paper exam (backup)', fr: 'Examen sur papier (secours)' })} · {isFinal(examId) ? pick({ en: 'Final exam', fr: 'Examen final' }) : pick({ en: 'Diagnostic test', fr: 'Test diagnostique' })}</h1>
          <p className="mt-1 text-stone-600">{pick({ en: 'For a class without internet: draw one or more variants with the same rules as the online exam, print the papers (name left blank, filled in by hand) and print the answer key of each variant. Nothing is saved: a new draw gives new variants, so print the keys before drawing again.', fr: 'Pour une classe sans internet : tirez une ou plusieurs variantes avec les mêmes règles que l’examen en ligne, imprimez les copies (nom laissé vide, rempli à la main) et imprimez le corrigé de chaque variante. Rien n’est enregistré : un nouveau tirage donne de nouvelles variantes, imprimez donc les corrigés avant de retirer.' })}</p>
          {bank.length === 0 && <p className="mt-2 font-semibold text-red-700">{pick({ en: 'The question bank is not imported yet (Settings → Import).', fr: 'La banque de questions n’est pas encore importée (Paramètres → Import).' })}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            {isFinal(examId) && <label className="flex items-center gap-2">{pick({ en: 'Format', fr: 'Format' })}
              <select value={c} onChange={(e) => { setCourse(e.target.value); setCounts(null); setMinutes(null); }} className="rounded border border-stone-400 bg-white px-2 py-1">
                <option value="cdo-5day">{pick({ en: '5-day program (Core and Deep-dive)', fr: 'Programme 5 jours (Core et Deep-dive)' })}</option>
                <option value="cdo-exec">{pick({ en: 'Executive certificate (Core only)', fr: 'Certificat exécutif (Core seulement)' })}</option>
              </select></label>}
            <label className="flex items-center gap-2">{pick({ en: 'Variants', fr: 'Variantes' })}
              <select value={nVar} onChange={(e) => setNVar(Number(e.target.value))} className="rounded border border-stone-400 bg-white px-2 py-1">{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
            <label className="flex items-center gap-2">{pick({ en: 'Minutes', fr: 'Minutes' })}<input type="number" min={5} max={240} value={mins} onChange={(e) => setMinutes(Math.max(5, Math.min(240, Number(e.target.value) || 0)))} className={inp} /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={shuffleQ} onChange={(e) => setShuffleQ(e.target.checked)} /> {pick({ en: 'Shuffle question order', fr: 'Mélanger l’ordre des questions' })}</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={shuffleO} onChange={(e) => setShuffleO(e.target.checked)} /> {pick({ en: 'Shuffle answer order', fr: 'Mélanger l’ordre des réponses' })}</label>
            {isFinal(examId) && exs.length > 0 && <label className="flex items-center gap-2"><input type="checkbox" data-paper-ex checked={exOn} onChange={(e) => setWithEx(e.target.checked)} /> {pick({ en: `Add two exercises (${pointsOf(st).join(' + ')} points)`, fr: `Ajouter deux exercices (${pointsOf(st).join(' + ')} points)` })}</label>}
          </div>
          {isFinal(examId) ? (
            <div className="mt-3">
              <label className="flex flex-wrap items-center gap-2 font-medium">{pick({ en: 'Number of questions', fr: 'Nombre de questions' })}
                <input type="number" min={1} max={pools.reduce((a, b) => a + b, 0)} value={total} data-paper-total onChange={(e) => setCounts(spread(Number(e.target.value) || 0, perPartOf(c, st), pools))} className={inp} />
                <span className="text-xs font-normal text-stone-500">{pick({ en: 'shared out across the Parts like the online exam; adjust each Part below if you want', fr: 'réparties entre les Parties comme l’examen en ligne ; ajustez chaque Partie ci-dessous si vous voulez' })}</span></label>
              <div className="mt-2 font-medium">{pick({ en: 'Questions per Part', fr: 'Questions par Partie' })}</div>
              <div className="mt-1 flex flex-wrap gap-3">{modules.map((m, i) => (
                <label key={m.id} className="flex items-center gap-1.5"><span className="font-mono">{m.id}</span>
                  <input type="number" min={0} max={pools[i] ?? 0} value={per[i] ?? 0} aria-label={`${m.id} questions`} onChange={(e) => { const v = [...per]; v[i] = Math.max(0, Math.min(pools[i] ?? 0, Number(e.target.value) || 0)); setCounts(v); }} className={inp} />
                  <span className="text-xs text-stone-500">/ {pools[i] ?? 0}</span></label>))}</div>
              <p className="mt-1 text-xs text-stone-500">{pick({ en: 'Defaults come from the online exam settings. The 10 diagnostic questions are never drawn.', fr: 'Les valeurs par défaut viennent des paramètres de l’examen en ligne. Les 10 questions du diagnostic ne sont jamais tirées.' })}</p>
            </div>
          ) : <p className="mt-3 text-stone-600">{pick({ en: 'The diagnostic always has the same 10 questions; each variant can change their order and the order of the answers.', fr: 'Le diagnostic a toujours les mêmes 10 questions ; chaque variante peut changer leur ordre et l’ordre des réponses.' })}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button onClick={generate} disabled={!bank.length || total === 0} data-paper-generate className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 font-semibold text-white disabled:opacity-40"><RefreshCw size={16} /> {variants.length ? pick({ en: 'Draw new variants', fr: 'Tirer de nouvelles variantes' }) : pick({ en: 'Draw the variants', fr: 'Tirer les variantes' })}</button>
            <button onClick={() => print('papers')} disabled={!variants.length} data-paper-print className="inline-flex items-center gap-2 rounded-lg border border-stone-900 bg-white px-4 py-2 font-semibold disabled:opacity-40"><Printer size={16} /> {pick({ en: 'Print papers (PDF)', fr: 'Imprimer les copies (PDF)' })}</button>
            <button onClick={() => print('keys')} disabled={!variants.length} data-key-print className="inline-flex items-center gap-2 rounded-lg border border-stone-900 bg-white px-4 py-2 font-semibold disabled:opacity-40"><Printer size={16} /> {pick({ en: 'Print answer keys (PDF)', fr: 'Imprimer les corrigés (PDF)' })}</button>
          </div>
          {variants.length > 0 && <p className="mt-2 text-xs text-stone-600">{pick({ en: `${variants.length} variant(s) of ${total} questions ready below. In the print window choose “Save as PDF”, then print as many copies as you need. The papers carry no variant letter: each answer key names the first question of its paper, so you can match them. Staple each paper.`, fr: `${variants.length} variante(s) de ${total} questions prêtes ci-dessous. Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF », puis imprimez autant d’exemplaires que nécessaire. Les copies ne portent pas de lettre de variante : chaque corrigé indique la première question de sa copie, pour les associer. Agrafez chaque copie.` })}</p>}
        </div>
      </div>

      {variants.map((v) => <PaperSheet key={`p${v.code}`} v={v} examId={examId} course={c} cohort={cohort} minutes={mins} />)}
      {variants.map((v) => <KeySheet key={`k${v.code}`} v={v} examId={examId} course={c} cohort={cohort} date={today} exById={exById} />)}
    </div>
  );
}

function Head({ examId, course, cohort, code, right }: { examId: ExamId; course: string; cohort: string; code?: string; right: string }) {
  const ct = courseById(course)?.title.en ?? '5-Day Program in Cybersecurity: Cyber Defense Operations';
  return (
    <header className="flex items-start justify-between gap-6 border-b-2 border-stone-900 pb-2">
      <div><div className="text-[12.5pt] font-semibold">{ct}</div>{cohort !== ct && <div className="text-[9pt] text-stone-600">{cohort}</div>}
        <div className="text-[9.5pt] text-stone-600">{isFinal(examId) ? 'Final examination' : 'Diagnostic test'} · {right}</div></div>
      {code && <div className="shrink-0 rounded border-2 border-stone-900 px-3 py-1 text-center"><div className="text-[8pt] uppercase tracking-wide">Key</div><div className="text-[18pt] font-bold leading-none">{code}</div></div>}
    </header>
  );
}

function PaperSheet({ v, examId, course, cohort, minutes }: { v: Variant; examId: ExamId; course: string; cohort: string; minutes: number }) {
  const n = v.questions.length;
  return (
    <article className="exam-report paper-sheet mx-auto mb-8 max-w-[210mm] bg-white px-[16mm] py-[14mm] text-[10.5pt] leading-snug shadow-lg print:mb-0 print:max-w-none print:p-0 print:shadow-none" data-variant={v.code}>
      <Head examId={examId} course={course} cohort={cohort} right={`${n} questions${v.xs.length ? ` + ${v.xs.length} exercises` : ''} · ${minutes} minutes`} />
      <section className="mt-4 grid grid-cols-2 gap-x-8 gap-y-3 text-[10.5pt]">
        {['Full name', 'Date', 'Signature'].map((k) => <div key={k} className="flex items-end gap-2"><span className="w-24 shrink-0 text-stone-700">{k}</span><span className="h-6 flex-1 border-b border-stone-500" /></div>)}
      </section>
      <div className="mt-4 rounded border border-stone-400 bg-stone-50 p-3 text-[9.5pt]">
        <b>Instructions.</b> One correct answer per question: circle it or mark it with an X.{v.xs.length > 0 && <> {v.xs.some((x) => x.pool !== 'W') && <> In the exercise with lettered choices, write the letter of your choice on the line after each item.</>}{v.xs.some((x) => x.pool === 'W') && <> Answer the written exercise on the lines provided.</>}</>} {examKind(examId) === 'diagnostic' && <>This diagnostic is not graded: it shows your starting level.</>}
      </div>
      <ol className="mt-4 space-y-3">{v.questions.map((q, i) => (
        <li key={q.id} className="break-inside-avoid">
          <div className="flex gap-2"><span className="w-7 shrink-0 font-semibold tabular-nums">{i + 1}.</span><span className="font-medium">{q.stem}</span></div>
          <ul className="ml-9 mt-1 space-y-0.5">{q.options.map((o, k) => <li key={k} className="flex gap-2"><span className="inline-grid h-4 w-4 shrink-0 translate-y-0.5 place-items-center rounded-full border border-stone-600 text-[7.5pt] font-semibold">{L[k]}</span><span>{o}</span></li>)}</ul>
        </li>))}</ol>
      {v.xs.map((x, k) => (
        <section key={x.id} className="mt-6 break-inside-avoid" data-paper-exercise>
          <h2 className="border-b border-stone-500 pb-1 text-[11pt] font-semibold">Exercise {k + 1} · {x.title}{v.points && <span className="font-normal text-stone-600"> ({v.points[k + 1]} points)</span>}</h2>
          <p className="mt-1.5">{x.scenario}</p>
          {x.pool === 'W' ? <div className="mt-3 space-y-[7mm]">{Array.from({ length: 14 }, (_, i) => <div key={i} className="border-b border-stone-400" />)}</div> : <>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 rounded border border-stone-400 p-2 text-[9.5pt]">{x.choices.map((c, j) => <div key={j}><b className="mr-1.5">{LETTERS[j]}</b>{c}</div>)}</div>
          <ol className="mt-2 space-y-1.5">{x.items.map((it, i) => <li key={i} className="flex items-end gap-2"><span className="w-6 shrink-0 font-semibold">{i + 1}.</span><span className="flex-1">{it}</span><span className="shrink-0 whitespace-nowrap">Answer: ____</span></li>)}</ol></>}
        </section>))}
      <div className="mt-6 flex flex-wrap justify-end gap-4 break-inside-avoid text-[10pt]">{v.points ? <>
        <div className="rounded border border-stone-900 px-3 py-2">QCM: ______ / {v.points[0]}</div>
        {v.xs.map((x, k) => <div key={x.id} className="rounded border border-stone-900 px-3 py-2">Exercise {k + 1}: ______ / {v.points![k + 1]}</div>)}
        <div className="rounded border border-stone-900 px-3 py-2">Score: ______ / 20</div></> : <>
        <div className="rounded border border-stone-900 px-3 py-2">Correct: ______ / {n}</div>{isFinal(examId) && <div className="rounded border border-stone-900 px-3 py-2">Score: ______ / 20</div>}</>}</div>
      <footer className="mt-6 border-t border-stone-300 pt-2 text-[8pt] text-stone-500">Confidential</footer>
    </article>
  );
}

function KeySheet({ v, examId, course, cohort, date, exById }: { v: Variant; examId: ExamId; course: string; cohort: string; date: string; exById: Map<string, ExBank> }) {
  const n = v.questions.length;
  return (
    <article className="exam-report key-sheet mx-auto mb-8 max-w-[210mm] bg-white px-[16mm] py-[14mm] text-[10pt] leading-snug shadow-lg print:mb-0 print:max-w-none print:p-0 print:shadow-none" data-key={v.code}>
      <Head examId={examId} course={course} cohort={cohort} code={v.code} right={`ANSWER KEY · instructor only · ${date}`} />
      <p className="mt-3 text-[9.5pt]"><b>Matches the paper whose first question is:</b> “{v.questions[0]?.stem}”</p>
      <div className="mt-2 rounded border border-stone-900 p-2 font-mono text-[10.5pt] tracking-wide">{v.key.map((k, i) => `${i + 1}${k}`).join('  ')}</div>
      <table className="mt-3 w-full border-collapse text-[9pt]">
        <thead><tr className="bg-stone-100"><Th>#</Th><Th>Key</Th><Th>Part</Th><Th>Question</Th><Th>Bank ID</Th></tr></thead>
        <tbody>{v.questions.map((q, i) => (
          <tr key={q.id} className="break-inside-avoid align-top"><Td c>{i + 1}</Td><Td c><b>{v.key[i]}</b></Td><Td c>{partTag(q.part)}</Td><Td>{q.stem.length > 120 ? `${q.stem.slice(0, 117)}…` : q.stem}</Td><Td c>{q.id}</Td></tr>))}</tbody>
      </table>
      {v.xs.map((x, k) => (
        <div key={x.id} className="mt-3 break-inside-avoid" data-key-exercise>
          <div className="font-semibold">Exercise {k + 1} · {x.title} <span className="font-normal text-stone-600">({x.id})</span></div>
          {x.pool === 'W' ? <ol className="mt-1 list-decimal pl-5 text-[9pt]">{(exById.get(x.id)?.criteria ?? []).map((c, i) => <li key={i}><b>{c.label}</b> ({v.points ? Math.round((v.points[k + 1] / Math.max(1, exById.get(x.id)?.criteria?.length ?? 1)) * 100) / 100 : 1} pt): {c.ideas}</li>)}</ol> : <>
          <div className="mt-1 rounded border border-stone-900 p-2 font-mono text-[10.5pt] tracking-wide">{v.xkey[k].map((l, i) => `${i + 1}${l}`).join('  ')}</div>
          <ol className="mt-1 list-decimal pl-5 text-[9pt]">{x.items.map((it, i) => <li key={i}>{it} <b>{v.xkey[k][i]}. {x.choices[LETTERS.indexOf(v.xkey[k][i])]}</b></li>)}</ol></>}
        </div>))}
      <p className="mt-3 text-[9pt] text-stone-600">{isFinal(examId) ? (v.points ? `Score /20 = QCM correct × ${v.points[0]} / ${n} + each exercise's correct items × its points / items (no negative marking). ` : `Score /20 = correct answers × 20 / ${n} (one point per question, no negative marking). `) : 'Not graded. '}Keep this page away from participants.</p>
    </article>
  );
}

const Th = ({ children }: { children: React.ReactNode }) => <th className="border border-stone-400 px-1.5 py-1 text-left font-semibold">{children}</th>;
const Td = ({ children, c }: { children: React.ReactNode; c?: boolean }) => <td className={`border border-stone-300 px-1.5 py-1 ${c ? 'text-center' : ''}`}>{children}</td>;
