import { cfgPath, defCourse, examKind, examsOf, isCdoSpace, isFinal, partTag, xid } from '../../lib/space';
import { finalMark, finalOf } from '../../lib/exam';
import { PersonName } from './PersonPanel';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExamMarking } from './ExamGrading';
import { QuestionPicker, type QStats } from './QuestionPicker';
import { Award, Ban, CheckCircle2, Clock3, ListChecks, Pause, Play, Power, ClipboardCheck, FileText, Lock, Printer, RotateCcw, Settings2, Unlock } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { courseById } from '../../data/courses';
import { DONE } from '../../lib/progress';
import { type Member } from '../../lib/data';
import { Button, Card, PageHeader, Stat, cx } from '../../components/ui';
import {
  diagEnabled, missingRetakePapers, paperOf, prepareRetakePapers, canStart, certRequirements, setCertCfg, useCertCfg, isRunning, issueCertificate, maxAttemptsOf, minutesOf, orDelete, passMarkOf, perPartOf, poolPerPart, preparePapers, spread, resetAttempt, revokeCertificate, setExamCfg,
  addTime, deadlineOf, pauseOne, resumeOne, pauseExam, resumeExam, restartAttempt, pickFor, rewritePapers, saveExamPick, useExamPicks, type ExamPick, type ExamPicks, useBank, useExercises, useExamAccess, blockExam, blockMany, allowExam, pointsOf, poolsOf, reviewWritten, DEFAULT_POINTS, type ExMode, useMine, useOne, type Attempt, type BankQ, type ExBank, type Certificate, type ExamCfg, type ExamHistory, type ExamId, type ExamState, type Paper, type Result,
} from '../../lib/exam';
import type { L10n } from '../../data/types';
import { useCohort } from './Admin';
import { useAttendance } from './Attendance';

const NAMES: Record<'final' | 'diagnostic', L10n> = { diagnostic: { en: 'Diagnostic test', fr: 'Test diagnostique' }, final: { en: 'Final exam', fr: 'Examen final' } };
const errText = (e: unknown) => String((e as { code?: string }).code ?? e);

/** Everything the professor needs about exams, live from Firestore. */
export function useExamData() {
  const { uid, members } = useSession();
  const cfg = useOne<ExamCfg & { id: string }>(cfgPath('exam')) ?? undefined;
  const papers = useMine<Paper>('papers', uid, true);
  const attempts = useMine<Attempt>('attempts', uid, true);
  const results = useMine<Result>('results', uid, true);
  const certs = useMine<Certificate>('certificates', uid, true);
  const history = useMine<ExamHistory>('examHistory', uid, true);
  const course = finalOf(cfg)?.course ?? defCourse();
  return { cfg, papers, attempts, results, certs, history, members, course };
}

export function AdminExams() {
  const { pick } = useI18n();
  const bank = useBank(true);
  const exs = useExercises(true);
  const access = useExamAccess();
  const d = useExamData();
  const [sp, setSp] = useSearchParams();
  const picks = useExamPicks();
  const tab = sp.get('tab') === 'mark' ? 'mark' : 'run';
  // Papers waiting for the professor: finished and not marked, or a written part to review.
  const toDo = d.attempts.filter((a) => d.members.some((m) => m.id === a.uid)).filter((a) => {
    const p = paperOf(d.papers, a.id, a.n ?? 1); const r = d.results.find((x) => x.id === a.id);
    return (a.status === 'submitted' || (!!p && !!a.startedAt && Date.now() > deadlineOf(a, p))) && (!r || r.pending);
  }).length;
  return (
    <>
      <PageHeader title={pick({ en: 'Exams', fr: 'Examens' })}>{pick({ en: 'Open an exam, prepare one paper per participant, then mark and release. Correct answers never reach participants before you release their result.', fr: 'Ouvrez un examen, préparez une copie par participant, puis corrigez et publiez. Les bonnes réponses n’arrivent jamais chez les participants avant la publication de leur résultat.' })}</PageHeader>
      {bank.length === 0 && <Card className="mb-4 max-w-read border-warn/40 p-5 text-sm"><b>{pick({ en: 'The question bank is not imported yet.', fr: 'La banque de questions n’est pas encore importée.' })}</b> {pick({ en: 'Load the private import file in', fr: 'Chargez le fichier d’import privé dans' })} <Link to="/admin/settings" className="font-semibold text-accent underline">{pick({ en: 'Settings', fr: 'Paramètres' })}</Link>.</Card>}
      <div className="mb-5 flex gap-1.5 text-sm" role="tablist" data-exams-tabs>
        {(['run', 'mark'] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} data-exams-tab={k} onClick={() => setSp(k === 'run' ? {} : { tab: 'mark' })} className={cx('rounded-full border px-4 py-1.5 font-semibold', tab === k ? 'border-accent bg-accent text-white' : 'border-line hover:bg-raised')}>
          {k === 'run' ? pick({ en: 'Run', fr: 'Organiser' }) : pick({ en: 'Mark', fr: 'Corriger' })}{k === 'mark' && toDo > 0 && <span className={cx('ml-2 rounded-full px-1.5 text-xs tabular-nums', tab === k ? 'bg-white/25' : 'bg-red-600 text-white')}>{toDo}</span>}</button>)}
      </div>
      {tab === 'mark' ? <ExamMarking /> : <div className="space-y-6">{examsOf().map((e) => <ExamPanel key={e} examId={e} bank={bank} exs={exs} blocked={(access?.[e] as string[] | undefined) ?? []} d={d} picks={picks} />)}</div>}
    </>
  );
}

function ExamPanel({ examId, bank, exs, blocked, d, picks }: { picks?: ExamPicks | null; examId: ExamId; bank: ReturnType<typeof useBank>; exs: ExBank[]; blocked: string[]; d: ReturnType<typeof useExamData> }) {
  const { pick } = useI18n();
  const [msg, setMsg] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(id); }, []);
  const { userName } = useSession();
  const st = d.cfg?.[examId];
  const open = canStart(st, now);
  const running = isRunning(st, now);
  const [showSettings, setShowSettings] = useState(false);
  const [own, setOwn] = useState('');
  // Participants who have not started and do not have their own questions: the ones a choice for everyone applies to.
  const notStartedOf = () => d.members.filter((m) => !blocked.includes(m.id) && !d.attempts.some((x) => x.id === `${m.id}__${examId}`) && !paperOf(d.papers, `${m.id}__${examId}`, 1)?.own).map((m) => m.id);
  const samePick = (pp: Paper, gp: ExamPick) => { const a = pp.questions.map((x) => x.id).sort().join(); const b = [...gp.q].sort().join(); const xs = (pp.exercises ?? []).map((x) => x.id); return a === b && gp.x.every((x) => xs.includes(x)); };
  // For suggested papers: questions per Part, and how well each question was answered in marked exams.
  const counts = isFinal(examId) ? perPartOf(d.course, d.cfg?.[examId]) : [2, 1, 1, 2, 1, 2, 1];
  const qStats = useMemo(() => { const out: QStats = {}; for (const r of d.results) for (const x of r.details ?? []) { if (x.ex || x.correct < 0) continue; const o = (out[x.id] ??= { ok: 0, n: 0 }); o.n++; if (x.mine === x.correct) o.ok++; } return out; }, [d.results]);
  const [choosing, setChoosing] = useState(false);
  const resultsDue = !!st?.resultsAt && now >= st.resultsAt.toMillis();
  const maxA = maxAttemptsOf(st);
  const attemptNo = (id: string) => d.history.filter((h) => h.id.startsWith(`${id}__`)).length + 1;
  const idOf = (m: Member) => `${m.id}__${examId}`;
  const paperIds = new Set(d.papers.filter((p) => p.examId === examId).map((p) => p.id));
  const missing = d.members.filter((m) => !paperIds.has(idOf(m)) && !blocked.includes(m.id));
  const nBlocked = d.members.filter((m) => blocked.includes(m.id)).length;
  const blockable = d.members.filter((m) => !blocked.includes(m.id) && !d.attempts.some((a) => a.id === idOf(m)));
  const setExamCfgAccess = () => allowExam('', examId, []);
  const resultsHere = d.results.filter((r) => r.examId === examId && d.members.some((m) => m.id === r.uid));
  const toReview = resultsHere.filter((r) => r.pending);
  const finished = d.attempts.filter((a) => a.examId === examId && d.members.some((m) => m.id === a.uid)).filter((a) => {
    const p = paperOf(d.papers, a.id, a.n ?? 1);
    return a.status === 'submitted' || (!st?.paused && a.startedAt && p && !p.pausedAt && now > a.startedAt.toMillis() + p.minutes * 60000);
  });
  const toMark = finished.filter((a) => !resultsHere.some((r) => r.id === a.id));
  const inProgress = d.attempts.filter((a) => a.examId === examId && a.status === 'started' && d.members.some((m) => m.id === a.uid) && !finished.includes(a));
  const run = async (label: L10n, p: () => Promise<unknown>) => { setMsg('…'); try { const n = await p(); setMsg(`${pick(label)}${typeof n === 'number' ? ` (${n})` : ''}`); } catch (e) { setMsg(errText(e)); } };
  const avg = resultsHere.length ? Math.round((resultsHere.reduce((s, r) => s + r.score, 0) / resultsHere.length) * 10) / 10 : null;
  const passRate = resultsHere.length ? Math.round((resultsHere.filter((r) => r.passed).length / resultsHere.length) * 100) : null;
  const course = courseById(d.course);
  const toggle = () => {
    // Close: stop now, and remove an opening date that has passed. Open: remove a closing date that has passed.
    const patch: Record<string, unknown> = open ? { open: false, ...(st?.opensAt && now >= st.opensAt.toMillis() ? { opensAt: orDelete(null) } : {}) }
      : { open: true, openedAt: Timestamp.now(), ...(st?.closesAt && now >= st.closesAt.toMillis() ? { closesAt: orDelete(null) } : {}) };
    void run(open ? { en: 'Closed', fr: 'Fermé' } : { en: 'Opened', fr: 'Ouvert' }, () => setExamCfg({ [examId]: patch }));
  };
  const failed = resultsHere.filter((r) => r.released && !r.passed && attemptNo(r.id) < maxA);
  // Start again: same = keep the questions of the paper they had; otherwise a new paper (random, or your choice).
  const restart = async (ids: string[], same: boolean) => {
    for (const id of ids) {
      const a = d.attempts.find((x) => x.id === id), r = d.results.find((x) => x.id === id);
      await restartAttempt(id, userName, a, r, d.papers, same);
      if (!same) await preparePapers(bank, [id.split('__')[0]], new Set(), examId, d.course, st, exs, picks);
    }
    return ids.length;
  };
  const restartOne = (m: Member, id: string, same: boolean) => {
    const n = attemptNo(id);
    const extraNote = n >= maxA ? pick({ en: ` (they have used ${n} of ${maxA} attempt(s))`, fr: ` (${n} tentative(s) sur ${maxA} utilisée(s))` }) : '';
    if (window.confirm(pick(same ? { en: `Restart the exam for ${m.name} with the same questions${extraNote}? Their answers and result are kept in the history; they start again from zero with the full time.`, fr: `Recommencer l’examen pour ${m.name} avec les mêmes questions${extraNote} ? Ses réponses et son résultat sont conservés dans l’historique ; il recommence de zéro avec tout le temps.` } : { en: `Restart the exam for ${m.name} with new questions${extraNote}? Their answers and result are kept in the history; a new paper is prepared.`, fr: `Recommencer l’examen pour ${m.name} avec de nouvelles questions${extraNote} ? Ses réponses et son résultat sont conservés dans l’historique ; une nouvelle copie est préparée.` })))
      void run(same ? { en: `${m.name}: restarted, same questions`, fr: `${m.name} : recommencé, mêmes questions` } : { en: `${m.name}: restarted, new questions`, fr: `${m.name} : recommencé, nouvelles questions` }, () => restart([id], same));
  };
  const started = d.attempts.filter((a) => a.examId === examId && d.members.some((m) => m.id === a.uid)).map((a) => a.id);
  const restartAll = (same: boolean) => {
    if (window.confirm(pick(same ? { en: `Restart the exam for all ${started.length} participant(s) who started it, with the same questions? Their answers and results are kept in the history; everyone starts again from zero with the full time.`, fr: `Recommencer l’examen pour les ${started.length} participant(s) qui l’ont commencé, avec les mêmes questions ? Réponses et résultats sont conservés dans l’historique ; tous recommencent de zéro avec tout le temps.` } : { en: `Restart the exam for all ${started.length} participant(s) who started it, with new questions? Their answers and results are kept in the history; new papers are prepared.`, fr: `Recommencer l’examen pour les ${started.length} participant(s) qui l’ont commencé, avec de nouvelles questions ? Réponses et résultats sont conservés dans l’historique ; de nouvelles copies sont préparées.` })))
      void run(same ? { en: 'Restarted, same questions', fr: 'Recommencé, mêmes questions' } : { en: 'Restarted, new questions', fr: 'Recommencé, nouvelles questions' }, () => restart(started, same));
  };
  const retakeFailed = () => {
    if (!window.confirm(pick({ en: `Give a new attempt to the ${failed.length} participant(s) who did not pass and have attempts left? Their results are kept in the history.`, fr: `Donner une nouvelle tentative aux ${failed.length} participant(s) qui n’ont pas réussi et ont encore des tentatives ? Leurs résultats sont conservés dans l’historique.` }))) return;
    void run({ en: 'New attempts given', fr: 'Nouvelles tentatives données' }, async () => { for (const r of failed) await resetAttempt(r.id, userName, d.attempts.find((x) => x.id === r.id), r); return failed.length; });
  };
  const fmtTs = (t?: Timestamp) => t ? t.toDate().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const total = perPartOf(d.course, st).reduce((a, b) => a + b, 0);
  const withEx = isFinal(examId) && !!st?.exercises;
  const pts = pointsOf(st);
  const enabled = isFinal(examId) || diagEnabled(d.cfg);
  const setEnabled = (on: boolean) => {
    if (!on && !window.confirm(pick({ en: 'Switch the diagnostic test off? It closes and participants no longer see it. Results already released stay visible.', fr: 'Désactiver le test diagnostique ? Il est fermé et les participants ne le voient plus. Les résultats déjà publiés restent visibles.' }))) return;
    void run(on ? { en: 'Diagnostic switched on', fr: 'Diagnostic activé' } : { en: 'Diagnostic switched off', fr: 'Diagnostic désactivé' }, () => setExamCfg({ diagnostic: on ? { enabled: true } : { enabled: false, open: false, opensAt: orDelete(null) } }));
  };
  if (!enabled) return (
    <Card className="overflow-hidden" data-diag-off>
      <div className="flex flex-wrap items-center gap-3 bg-raised/60 px-4 py-3">
        <ClipboardCheck size={18} className="text-muted" />
        <span className="flex-1 font-semibold text-muted">{pick(NAMES[examKind(examId)])} <span className="font-normal">· {pick({ en: 'optional, switched off: participants do not see it', fr: 'facultatif, désactivé : les participants ne le voient pas' })}</span></span>
        <Button variant="secondary" className="py-1.5" data-diag-toggle onClick={() => setEnabled(true)}><Power size={15} /> {pick({ en: 'Switch on', fr: 'Activer' })}</Button>
      </div>
      {msg && <p className="px-4 py-2 text-sm text-muted" role="status">{msg}</p>}
    </Card>
  );
  const retakeTodo = isFinal(examId) && maxA > 1 ? missingRetakePapers(d.members.filter((m) => !blocked.includes(m.id)).map((m) => m.id), new Set(d.papers.map((p) => p.id)), st) : [];
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line bg-raised/60 px-4 py-3">
        <ClipboardCheck size={18} className="text-accent" />
        <span className="flex-1 font-semibold">{pick(NAMES[examKind(examId)])} <span className="font-normal text-muted">· {examKind(examId) === 'diagnostic' ? `10 questions · ${minutesOf(examId, d.course, st)} min · ${pick({ en: 'not graded', fr: 'non noté' })}` : `${total} questions${withEx ? pick(poolsOf(st).includes('W') ? { en: ` (${pts[0]} pts) + 1 exercise (${pts[1]} pts) + 1 written exercise (${pts[2]} pts)`, fr: ` (${pts[0]} pts) + 1 exercice (${pts[1]} pts) + 1 exercice rédigé (${pts[2]} pts)` } : { en: ` (${pts[0]} pts) + 2 exercises (${pts[1]} + ${pts[2]} pts)`, fr: ` (${pts[0]} pts) + 2 exercices (${pts[1]} + ${pts[2]} pts)` }) : ''} · ${minutesOf(examId, d.course, st)} min · ${pick({ en: 'pass mark', fr: 'seuil' })} ${passMarkOf(d.course, st)}/20 · ${pick({ en: `${maxA} attempt(s)`, fr: `${maxA} tentative(s)` })}`}</span></span>
        <span className={cx('rounded-full px-2 py-0.5 text-xs font-semibold', open ? 'bg-ok/15 text-ok' : running ? 'bg-warn/15 text-warn' : 'bg-raised text-muted')}>{st?.paused ? pick({ en: 'paused', fr: 'en pause' }) : open ? pick({ en: 'open', fr: 'ouvert' }) : running ? pick({ en: 'closed to new starts', fr: 'fermé aux nouveaux départs' }) : pick({ en: 'closed', fr: 'fermé' })}</span>
        {examKind(examId) === 'diagnostic' && <Button variant="ghost" className="py-1.5" data-diag-toggle onClick={() => setEnabled(false)}><Power size={15} /> {pick({ en: 'Switch off', fr: 'Désactiver' })}</Button>}
        <Button variant="ghost" className="py-1.5" aria-expanded={showSettings} onClick={() => setShowSettings((x) => !x)}><Settings2 size={15} /> {pick({ en: 'Settings', fr: 'Paramètres' })}</Button>
        {st?.paused ? <Button className="py-1.5" data-resume onClick={() => void run({ en: 'Resumed, time given back', fr: 'Repris, temps rendu' }, () => resumeExam(examId, st, d.attempts, d.papers))}><Play size={15} /> {pick({ en: 'Resume', fr: 'Reprendre' })}</Button>
        : <>{open && inProgress.length > 0 && <Button variant="secondary" className="py-1.5" data-pause onClick={() => { if (window.confirm(pick({ en: `Pause the exam? The ${inProgress.length} participant(s) taking it see a pause screen and cannot answer; their timers stop. Resume gives them the time back.`, fr: `Mettre l’examen en pause ? Les ${inProgress.length} participant(s) qui le passent voient un écran de pause et ne peuvent pas répondre ; leur chronomètre s’arrête. Reprendre leur rend le temps.` }))) void run({ en: 'Paused', fr: 'En pause' }, () => pauseExam(examId)); }}><Pause size={15} /> {pick({ en: 'Pause', fr: 'Pause' })}</Button>}
        <Button variant={open ? 'secondary' : 'primary'} className="py-1.5" onClick={toggle}>{open ? <><Lock size={15} /> {pick({ en: 'Close', fr: 'Fermer' })}</> : <><Unlock size={15} /> {pick({ en: 'Open', fr: 'Ouvrir' })}</>}</Button></>}
      </div>
      {(st?.opensAt || st?.closesAt || st?.resultsAt) && <div className="flex flex-wrap gap-x-5 gap-y-1 border-b border-line px-4 py-2 text-xs text-muted">
        {st?.opensAt && <span>{pick({ en: 'Opens', fr: 'Ouvre' })} {fmtTs(st.opensAt)}</span>}{st?.closesAt && <span>{pick({ en: 'Closes to new starts', fr: 'Fermé aux nouveaux départs' })} {fmtTs(st.closesAt)}</span>}
        {st?.resultsAt && <span>{pick({ en: 'Results released', fr: 'Résultats publiés' })} {fmtTs(st.resultsAt)}{resultsDue && st.resultsDone?.toMillis() === st.resultsAt.toMillis() ? ` ✓` : ''}</span>}</div>}
      {showSettings && <ExamSettingsForm examId={examId} st={st} course={d.course} bank={bank} exs={exs} onSaved={(m) => { setMsg(m); setShowSettings(false); }} />}
      <div className="space-y-4 p-4">
        {isFinal(examId) && isCdoSpace() && (
          <label className="flex flex-wrap items-center gap-2 text-sm"><span className="font-medium">{pick({ en: 'Paper format', fr: 'Format de la copie' })}</span>
            <select value={d.course} onChange={(e) => void run({ en: 'Saved', fr: 'Enregistré' }, () => setExamCfg({ [xid('final')]: { course: e.target.value } }))} className="rounded-lg border border-line bg-bg px-2 py-1.5">
              <option value="cdo-5day">{pick({ en: '5-day program: Core and Deep-dive questions', fr: 'Programme 5 jours : questions Core et Deep-dive' })}</option>
              <option value="cdo-exec">{pick({ en: 'Executive certificate: Core questions only', fr: 'Certificat exécutif : questions Core seulement' })}</option>
            </select>
            <span className="text-xs text-muted">{pick({ en: 'Which questions can be drawn. The number of questions, exercises and time come from Settings. Applies to papers prepared from now on.', fr: 'Les questions qui peuvent être tirées. Le nombre de questions, les exercices et la durée viennent des Paramètres. S’applique aux copies préparées à partir de maintenant.' })} {course ? pick(course.title) : ''}</span>
          </label>)}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" disabled={!bank.length || !missing.length} onClick={() => void run({ en: 'Papers prepared', fr: 'Copies préparées' }, () => preparePapers(bank, missing.map((m) => m.id), paperIds, examId, d.course, st, exs, picks))}>{pick({ en: 'Prepare papers', fr: 'Préparer les copies' })} ({missing.length})</Button>
          {nBlocked > 0 && <span className="text-xs text-bad">{pick({ en: `${nBlocked} blocked`, fr: `${nBlocked} bloqué(s)` })}</span>}
          <Button variant="ghost" className="text-xs" data-block-all disabled={!blockable.length} onClick={() => { if (window.confirm(pick({ en: `Block all ${blockable.length} participant(s) who have not started this exam? Their papers are removed until you allow them again.`, fr: `Bloquer les ${blockable.length} participant(s) qui n’ont pas commencé cet examen ? Leurs copies sont supprimées jusqu’à ce que vous les autorisiez à nouveau.` }))) void run({ en: 'Blocked', fr: 'Bloqués' }, () => blockMany(blockable.map((m) => m.id), examId, blocked)); }}><Ban size={14} /> {pick({ en: 'Block all', fr: 'Tout bloquer' })} ({blockable.length})</Button>
          <Button variant="ghost" className="text-xs" data-allow-all disabled={!nBlocked || !bank.length} onClick={() => void run({ en: 'Allowed, papers prepared', fr: 'Autorisés, copies préparées' }, async () => { const ids = d.members.filter((m) => blocked.includes(m.id)).map((m) => m.id); await setExamCfgAccess(); await preparePapers(bank, ids, paperIds, examId, d.course, st, exs, picks); return ids.length; })}><CheckCircle2 size={14} /> {pick({ en: 'Allow all', fr: 'Tout autoriser' })} ({nBlocked})</Button>
          {isFinal(examId) && maxA > 1 && <Button variant="secondary" disabled={!bank.length || !retakeTodo.length} onClick={() => void run({ en: 'Retake papers prepared', fr: 'Copies de rattrapage préparées' }, () => prepareRetakePapers(bank, retakeTodo, d.course, st, exs, picks))}>{pick({ en: 'Prepare retake papers', fr: 'Préparer les copies de rattrapage' })} ({retakeTodo.length})</Button>}
          {isFinal(examId) && maxA > 1 && <Button variant="secondary" disabled={!failed.length} onClick={retakeFailed}><RotateCcw size={15} /> {pick({ en: 'New attempt for those who failed', fr: 'Nouvelle tentative pour les non-admis' })} ({failed.length})</Button>}
          {started.length > 0 && <Button variant="ghost" className="text-xs" data-restart-all-same onClick={() => restartAll(true)}><RotateCcw size={14} /> {pick({ en: `Restart all · same questions (${started.length})`, fr: `Tout recommencer · mêmes questions (${started.length})` })}</Button>}
          {started.length > 0 && <Button variant="ghost" className="text-xs" data-restart-all-new onClick={() => restartAll(false)}><RotateCcw size={14} /> {pick({ en: `Restart all · new questions (${started.length})`, fr: `Tout recommencer · nouvelles questions (${started.length})` })}</Button>}
          <Link to={`/paper/${examId}`} data-paper-link className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-raised"><Printer size={15} /> {pick({ en: 'Paper exam (PDF)', fr: 'Examen sur papier (PDF)' })}</Link>
          <Link to={`/report/${examId}`} className={cx('inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-raised', !resultsHere.length && 'pointer-events-none opacity-40')}><FileText size={16} /> {pick({ en: 'Exam reports and exports (PDF, Word, Excel)', fr: 'Rapports et exports d’examen (PDF, Word, Excel)' })} ({resultsHere.length})</Link>
          {msg && <span className="text-sm text-muted" role="status">{msg}</span>}
        </div>
        {(() => { const gp = st?.pick === 'chosen' ? picks?.[examId] : undefined; const stale = gp?.q.length ? notStartedOf().filter((u) => { const pp = paperOf(d.papers, `${u}__${examId}`, 1); return !pp || !samePick(pp, gp); }) : []; const notStarted = d.members.filter((m) => !blocked.includes(m.id) && !d.attempts.some((x) => x.id === idOf(m)) && !paperOf(d.papers, idOf(m), 1)?.own).map((m) => m.id); return (
          <div className="space-y-2 rounded-lg border border-line p-3 text-sm" data-chosen-box>
            <div className="flex flex-wrap items-center gap-2"><ListChecks size={15} className="text-accent" />
              <span className="font-semibold">{pick({ en: 'Questions:', fr: 'Questions :' })}</span>
              <span>{st?.pick !== 'chosen' ? pick({ en: 'drawn at random for each participant.', fr: 'tirées au hasard pour chaque participant.' }) : gp?.q.length ? pick({ en: `Questions chosen by you for everyone: ${gp.q.length}${gp.x.length ? ` + exercise(s) ${gp.x.join(', ')}` : ''}`, fr: `Questions choisies par vous pour tous : ${gp.q.length}${gp.x.length ? ` + exercice(s) ${gp.x.join(', ')}` : ''}` }) : pick({ en: 'No questions chosen yet: papers are still drawn at random until you choose.', fr: 'Aucune question choisie : les copies restent tirées au hasard tant que vous ne choisissez pas.' })}</span>
              {gp?.q.length && stale.length > 0 ? <Button className="py-1 text-xs" data-apply-choice onClick={() => void run({ en: 'Papers made again with your choice', fr: 'Copies refaites avec votre choix' }, () => rewritePapers(bank, stale, examId, d.course, st, exs, gp))}>{pick({ en: `Apply my choice to ${stale.length} paper(s) that don't match`, fr: `Appliquer mon choix à ${stale.length} copie(s) qui ne correspondent pas` })}</Button> : null}
              <Button variant="secondary" className="py-1 text-xs" data-choose-all onClick={() => setChoosing(!choosing)}>{pick({ en: 'Choose the questions for everyone', fr: 'Choisir les questions pour tous' })}</Button>
              {st?.pick === 'chosen' && <Button variant="ghost" className="py-1 text-xs" data-back-random onClick={() => void run({ en: 'Back to random draw for new papers', fr: 'Retour au tirage au hasard pour les nouvelles copies' }, () => setExamCfg({ [examId]: { pick: 'random' } }))}>{pick({ en: 'Back to random', fr: 'Revenir au hasard' })}</Button>}
              <span className="w-full text-xs text-muted">{pick({ en: 'For one participant: click “Change questions” on their row (before they start).', fr: 'Pour un participant : cliquez sur « Changer les questions » sur sa ligne (avant qu’il commence).' })}</span>
            </div>
            {choosing && <QuestionPicker counts={counts} stats={qStats} bank={bank} exs={exs} st={st} withEx={isFinal(examId) && !!st?.exercises} initial={picks?.[examId]} title={pick({ en: 'Questions for everyone', fr: 'Questions pour tous' })} onCancel={() => setChoosing(false)}
              onSave={async (pk: ExamPick) => {
                await saveExamPick(examId, pk); await setExamCfg({ [examId]: { pick: 'chosen', pickN: pk.q.length } }); setChoosing(false);
                const redo = notStarted.length > 0;
                if (redo) await rewritePapers(bank, notStarted, examId, d.course, st, exs, pk);
                setMsg(pick({ en: `Choice saved. ${redo ? `${notStarted.length} paper(s) of participants who have not started now use it.` : 'Papers prepared from now on use it.'} Participants already started keep their paper.`, fr: `Choix enregistré. ${redo ? `${notStarted.length} copie(s) des participants qui n’ont pas commencé l’utilisent maintenant.` : 'Les copies préparées désormais l’utilisent.'} Les participants déjà commencés gardent leur copie.` }));
              }} />}
          </div>); })()}
        {inProgress.length > 0 && <TimeAll running={inProgress} d={d} onDone={setMsg} />}
        {(toMark.length > 0 || toReview.length > 0) && <Link to="/admin/exams?tab=mark" data-to-mark className="block rounded-lg border border-accent/30 bg-accent/5 px-3 py-2 text-sm font-semibold text-accent">{pick({ en: `${toMark.length + toReview.length} paper(s) to mark or review → Mark tab`, fr: `${toMark.length + toReview.length} copie(s) à corriger ou relire → onglet Corriger` })}</Link>}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={pick({ en: 'Papers ready', fr: 'Copies prêtes' })} value={`${d.members.length - missing.length - nBlocked} / ${d.members.length - nBlocked}`} />
          <Stat label={pick({ en: 'Finished', fr: 'Terminées' })} value={finished.length} />
          <Stat label={pick({ en: 'Average', fr: 'Moyenne' })} value={avg === null ? '—' : `${avg}/20`} />
          <Stat label={pick({ en: 'Passed', fr: 'Réussite' })} value={passRate === null || examKind(examId) === 'diagnostic' ? '—' : `${passRate}%`} />
        </div>
        {d.members.length === 0 ? <p className="text-sm text-muted">{pick({ en: 'No approved participant yet.', fr: 'Aucun participant validé pour le moment.' })}</p> : (
          <div className="overflow-x-auto rounded-lg border border-line"><table className="w-full min-w-[640px] text-sm">
            <thead className="bg-raised text-left"><tr><th className="px-3 py-2">{pick({ en: 'Participant', fr: 'Participant' })}</th><th className="px-3 py-2">{pick({ en: 'Paper · access', fr: 'Copie · accès' })}</th><th className="px-3 py-2">{pick({ en: 'Status', fr: 'État' })}</th><th className="px-3 py-2">{pick({ en: 'Score', fr: 'Note' })}</th><th className="px-3 py-2" /></tr></thead>
            <tbody>{d.members.map((m) => {
              const id = idOf(m); const a = d.attempts.find((x) => x.id === id); const p = paperOf(d.papers, id, a?.n ?? 1); const r = d.results.find((x) => x.id === id);
              const end = a?.startedAt && p ? a.startedAt.toMillis() + p.minutes * 60000 : 0;
              const st = !a ? pick({ en: 'not started', fr: 'non commencé' }) : a.status === 'submitted' ? pick({ en: 'submitted', fr: 'soumis' }) : p?.pausedAt ? pick({ en: 'paused', fr: 'en pause' }) : now > end ? pick({ en: 'time up', fr: 'temps écoulé' }) : pick({ en: `in progress · ${Math.max(0, Math.ceil((end - now) / 60000))} min left`, fr: `en cours · ${Math.max(0, Math.ceil((end - now) / 60000))} min restantes` });
              const ended = !!a && (a.status === 'submitted' || (!!end && now > end));
              return (<Fragment key={m.id}>
                <tr className="border-t border-line">
                  <td className="px-3 py-2 font-medium"><PersonName uid={m.id} name={m.name} />{attemptNo(id) > 1 && <span className="ml-2 rounded-full bg-raised px-2 text-xs font-normal text-muted">{pick({ en: `attempt ${attemptNo(id)}`, fr: `tentative ${attemptNo(id)}` })}</span>}</td>
                  <td className="px-3 py-2"><span className="inline-flex items-center gap-2" data-access={m.id}>{blocked.includes(m.id) ? <><span className="inline-flex items-center gap-1 text-xs font-semibold text-bad"><Ban size={14} /> {pick({ en: 'blocked', fr: 'bloqué' })}</span>
                      <Button variant="ghost" className="py-0.5 text-xs" disabled={!bank.length} onClick={() => void run({ en: `${m.name}: allowed, paper prepared`, fr: `${m.name} : autorisé, copie préparée` }, async () => { await allowExam(m.id, examId, blocked); await preparePapers(bank, [m.id], paperIds, examId, d.course, d.cfg?.[examId], exs, picks); })}>{pick({ en: 'Allow', fr: 'Autoriser' })}</Button></>
                    : <>{p ? <span className="inline-flex items-center gap-1"><CheckCircle2 size={16} className="text-ok" />{(p.own || d.cfg?.[examId]?.pick === 'chosen') && <span className={cx('text-xs', !a && !p.own && picks?.[examId]?.q.length && !samePick(p, picks[examId]!) ? 'font-semibold text-bad' : 'text-muted')} data-paper-kind={m.id}>{p.own ? pick({ en: 'own', fr: 'perso' }) : picks?.[examId]?.q.length && samePick(p, picks[examId]!) ? pick({ en: 'chosen', fr: 'choisie' }) : a ? pick({ en: 'earlier paper', fr: 'copie antérieure' }) : pick({ en: 'not your choice', fr: 'pas votre choix' })}</span>}</span> : <span className="text-muted">—</span>}
                      {!a && <Button variant="ghost" className="py-0.5 text-xs" onClick={() => { if (window.confirm(pick({ en: `Block ${m.name} from this exam? Their paper is removed and they cannot start until you allow them again.`, fr: `Bloquer ${m.name} pour cet examen ? Sa copie est supprimée et il ne peut pas commencer tant que vous ne l’autorisez pas à nouveau.` }))) void run({ en: `${m.name}: blocked`, fr: `${m.name} : bloqué` }, () => blockExam(m.id, examId, blocked)); }}>{pick({ en: 'Block', fr: 'Bloquer' })}</Button>}</>}</span></td>
                  <td className="px-3 py-2 text-muted">{!a && !blocked.includes(m.id) && <button type="button" data-own-pick={m.id} onClick={() => setOwn(own === m.id ? '' : m.id)} className="mb-1 mr-2 inline-flex items-center gap-1 rounded-md border border-accent/40 px-2 py-0.5 text-xs font-semibold text-accent hover:bg-accent/10"><ListChecks size={13} /> {pick({ en: 'Change questions', fr: 'Changer les questions' })}</button>}{a && a.status !== 'submitted' && p && (p.pausedAt || now <= end) && <span className="mb-1 mr-2 inline-flex">{p.pausedAt
                    ? <Button className="py-0.5 text-xs" data-resume-one={m.id} onClick={() => void run({ en: `${m.name}: resumed, time given back`, fr: `${m.name} : repris, temps rendu` }, () => resumeOne(a, p))}><Play size={13} /> {pick({ en: 'Resume', fr: 'Reprendre' })}</Button>
                    : <Button variant="ghost" className="py-0.5 text-xs" data-pause-one={m.id} onClick={() => void run({ en: `${m.name}: paused`, fr: `${m.name} : en pause` }, () => pauseOne(a, p))}><Pause size={13} /> {pick({ en: 'Pause', fr: 'Pause' })}</Button>}</span>}{a && a.status !== 'submitted' && p && !p.pausedAt && <TimeAdjust a={a} p={p} name={m.name} onDone={setMsg} />}{st}{a ? ` · ${Object.keys(a.answers ?? {}).length}/${p ? p.questions.length + (p.exercises ?? []).reduce((t, x) => t + (x.pool === 'W' ? 1 : x.items.length), 0) : '?'}` : ''}</td>
                  <td className="px-3 py-2 tabular-nums">{r ? <><b>{r.score}/20</b> <span className="text-xs text-muted">{r.released ? pick({ en: 'released', fr: 'publié' }) : r.pending ? pick({ en: 'written part to review', fr: 'partie rédigée à relire' }) : pick({ en: 'not released', fr: 'non publié' })}</span></> : '—'}</td>
                  <td className="px-3 py-2 text-right">{r && <Link to={`/report/${examId}/${m.id}`} className="mr-2 inline-flex items-center gap-1 text-xs font-semibold text-accent"><FileText size={14} /> {pick({ en: 'Report', fr: 'Rapport' })}</Link>}{ended && <Link to={`/admin/exams?tab=mark&a=${encodeURIComponent(id)}`} data-mark-link={m.id} className="mr-2 inline-flex items-center gap-1 text-xs font-semibold text-accent"><ClipboardCheck size={14} /> {r ? pick({ en: 'Review', fr: 'Revoir' }) : pick({ en: 'Mark', fr: 'Corriger' })}</Link>}
                    {(a || r) && <span className="inline-flex flex-wrap justify-end gap-1"><Button variant="ghost" className="py-1 text-xs" data-restart-same={m.id} onClick={() => restartOne(m, id, true)}><RotateCcw size={14} /> {pick({ en: 'Restart · same questions', fr: 'Recommencer · mêmes questions' })}</Button><Button variant="ghost" className="py-1 text-xs" data-restart-new={m.id} onClick={() => restartOne(m, id, false)}><RotateCcw size={14} /> {pick({ en: 'Restart · new questions', fr: 'Recommencer · nouvelles questions' })}</Button></span>}</td>
                </tr>
                {own === m.id && !a && <tr><td colSpan={5} className="px-3 py-3">
                  <QuestionPicker counts={counts} stats={qStats} bank={bank} exs={exs} st={d.cfg?.[examId]} withEx={isFinal(examId) && !!d.cfg?.[examId]?.exercises} title={pick({ en: `Questions for ${m.name} only`, fr: `Questions pour ${m.name} seulement` })}
                    initial={p ? { q: p.questions.map((x) => x.id), x: (p.exercises ?? []).map((x) => x.id) } : undefined}
                    onSave={async (pk) => { await rewritePapers(bank, [m.id], examId, d.course, d.cfg?.[examId], exs, pk, true); setOwn(''); setMsg(pick({ en: `${m.name}: paper made with ${pk.q.length} chosen question(s)`, fr: `${m.name} : copie faite avec ${pk.q.length} question(s) choisie(s)` })); }}
                    onCancel={() => setOwn('')}
                    extra={p?.own ? <Button variant="ghost" className="py-1.5" data-own-reset onClick={() => void run({ en: `${m.name}: back to the paper for everyone`, fr: `${m.name} : retour à la copie de tous` }, async () => { await rewritePapers(bank, [m.id], examId, d.course, d.cfg?.[examId], exs, pickFor(examId, d.cfg?.[examId], picks)); setOwn(''); })}>{pick({ en: 'Back to the paper for everyone', fr: 'Revenir à la copie de tous' })}</Button> : undefined} />
                </td></tr>}
              </Fragment>);
            })}</tbody>
          </table></div>)}
      </div>
    </Card>
  );
}

const toInput = (t?: Timestamp) => { if (!t) return ''; const d = t.toDate(); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const fromInput = (v: string) => (v ? Timestamp.fromDate(new Date(v)) : null);

/** Exam settings: questions per Part, duration, pass mark, attempts, shuffling and dates. */
function ExamSettingsForm({ examId, st, course, bank, exs, onSaved }: { examId: ExamId; st?: ExamState; course: string; bank: BankQ[]; exs: ExBank[]; onSaved: (m: string) => void }) {
  const { pick } = useI18n();
  const final = isFinal(examId);
  const pool = poolPerPart(bank, course);
  const [per, setPer] = useState(perPartOf(course, st).map(String));
  const [minutes, setMinutes] = useState(String(minutesOf(examId, course, st)));
  const [pass, setPass] = useState(String(passMarkOf(course, st)));
  const [maxA, setMaxA] = useState(String(maxAttemptsOf(st)));
  const [shQ, setShQ] = useState(!!st?.shuffleQuestions);
  const [pickMode, setPickMode] = useState<'random' | 'chosen'>(st?.pick ?? 'random');
  const [shO, setShO] = useState(!!st?.shuffleOptions);
  const [selfR, setSelfR] = useState(!!st?.selfRetake);
  const [withEx, setWithEx] = useState(!!st?.exercises);
  const [pts, setPts] = useState(pointsOf(st).map(String));
  const [exMode, setExMode] = useState<ExMode>(st?.exMode ?? 'AB');
  const [opens, setOpens] = useState(toInput(st?.opensAt));
  const [closes, setCloses] = useState(toInput(st?.closesAt));
  const [results, setResults] = useState(toInput(st?.resultsAt));
  const [err, setErr] = useState('');
  const nums = per.map((x) => Number(x));
  const total = nums.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  const save = async () => {
    setErr('');
    const m = Number(minutes), pm = Number(pass), ma = Number(maxA);
    const bad = final && nums.findIndex((n, i) => !Number.isInteger(n) || n < 0 || (bank.length > 0 && n > pool[i]));
    if (final && bad !== -1 && bad !== false) return setErr(pick({ en: `${partTag(Number(bad) + 1)}: choose 0 to ${pool[Number(bad)]} questions.`, fr: `${partTag(Number(bad) + 1)} : choisissez de 0 à ${pool[Number(bad)]} questions.` }));
    if (final && total < 1) return setErr(pick({ en: 'The paper needs at least one question.', fr: 'La copie doit contenir au moins une question.' }));
    if (!Number.isInteger(m) || m < 5 || m > 240) return setErr(pick({ en: 'Duration: 5 to 240 minutes.', fr: 'Durée : 5 à 240 minutes.' }));
    if (final && !(pm >= 0 && pm <= 20)) return setErr(pick({ en: 'Pass mark: 0 to 20.', fr: 'Seuil : 0 à 20.' }));
    const pv = pts.map(Number);
    if (final && withEx && (pv.some((x) => !(x >= 0)) || Math.abs(pv.reduce((a, b) => a + b, 0) - 20) > 0.001)) return setErr(pick({ en: 'Points: QCM + Exercise A + Exercise B must make 20.', fr: 'Points : QCM + exercice A + exercice B doivent faire 20.' }));
    if (final && withEx && !(exMode === 'AW' ? ['A', 'W'] : ['A', 'B']).every((pool) => exs.some((x) => x.pool === pool))) return setErr(pick({ en: 'No exercises in the database yet: import the latest private file in Settings first.', fr: 'Pas encore d’exercices dans la base : importez d’abord le dernier fichier privé dans Paramètres.' }));
    if (opens && closes && new Date(closes) <= new Date(opens)) return setErr(pick({ en: 'The closing date must come after the opening date.', fr: 'La date de fermeture doit suivre la date d’ouverture.' }));
    const patch: Record<string, unknown> = {
      minutes: m, shuffleQuestions: shQ, shuffleOptions: shO, pick: pickMode,
      opensAt: orDelete(fromInput(opens)), closesAt: orDelete(fromInput(closes)), resultsAt: orDelete(fromInput(results)),
      ...(final ? { perPart: nums, passMark: pm, maxAttempts: ma, selfRetake: ma > 1 && selfR, exercises: withEx, points: withEx ? pv : orDelete(null), exMode: withEx ? exMode : orDelete(null) } : {}),
    };
    try { await setExamCfg({ [examId]: patch }); onSaved(pick({ en: 'Settings saved', fr: 'Paramètres enregistrés' })); } catch (e) { setErr(errText(e)); }
  };
  const field = 'rounded-lg border border-line bg-bg px-2 py-1.5 text-sm';
  const check = (v: boolean, set: (b: boolean) => void, l: L10n) => <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" /> {pick(l)}</label>;
  return (
    <div className="space-y-4 border-b border-line bg-raised/30 p-4">
      {final && <div>
        <label className="mb-3 flex flex-wrap items-center gap-2 text-sm font-medium">{pick({ en: 'Number of questions', fr: 'Nombre de questions' })}
          <input aria-label="total questions" type="number" min={1} value={total} onChange={(e) => setPer(spread(Number(e.target.value) || 0, perPartOf(course), pool.map((n) => n || 99)).map(String))} className="w-20 rounded-lg border border-line bg-bg px-2 py-1.5 text-sm" />
          <span className="text-xs font-normal text-muted">{pick(isCdoSpace() ? { en: 'for example 40 or 30: shared out across the Parts in the usual proportions; adjust each Part below if you want', fr: 'par exemple 40 ou 30 : réparties entre les Parties dans les proportions habituelles ; ajustez chaque Partie ci-dessous si vous voulez' } : { en: 'shared out evenly across the modules; adjust each module below if you want', fr: 'réparties également entre les modules ; ajustez chaque module ci-dessous si vous voulez' })}</span></label>
        <div className="mb-1 text-sm font-medium">{pick(isCdoSpace() ? { en: 'Questions per Part', fr: 'Questions par Partie' } : { en: 'Questions per module', fr: 'Questions par module' })} <span className="font-normal text-muted">· {pick({ en: 'total', fr: 'total' })} {total}</span></div>
        <div className="flex flex-wrap gap-2">{per.map((v, i) => (
          <label key={i} className="flex flex-col text-xs text-muted">{partTag(i + 1)}<input aria-label={partTag(i + 1)} type="number" min={0} max={pool[i] || undefined} value={v} onChange={(e) => setPer((p) => p.map((x, j) => (j === i ? e.target.value : x)))} className={cx(field, 'w-16 text-ink')} />{bank.length > 0 && <span>/ {pool[i]}</span>}</label>))}</div>
      </div>}
      {final && isCdoSpace() && <div className="space-y-2" data-ex-settings>
        {check(withEx, setWithEx, { en: 'Add two exercises after the QCM: one from P1, P4 or P5 and one from P6, drawn at random for each participant', fr: 'Ajouter deux exercices après le QCM : un de P1, P4 ou P5 et un de P6, tirés au hasard pour chaque participant' })}
        {withEx && <div className="flex flex-wrap gap-x-5 gap-y-1 pl-6 text-sm" role="radiogroup" aria-label="second exercise">
          <span className="text-muted">{pick({ en: 'Exercise B (P6):', fr: 'Exercice B (P6) :' })}</span>
          {([['AB', { en: 'drop-down list, marked automatically', fr: 'liste déroulante, corrigé automatiquement' }], ['AW', { en: 'written answer, mark proposed then confirmed by you', fr: 'réponse rédigée, note proposée puis confirmée par vous' }]] as [ExMode, L10n][]).map(([v, l]) => (
            <label key={v} className="flex items-center gap-2"><input type="radio" name={`exmode-${examId}`} value={v} checked={exMode === v} onChange={() => setExMode(v)} className="accent-[rgb(var(--accent))]" /> {pick(l)}</label>))}
        </div>}
        {withEx && <div className="flex flex-wrap items-end gap-3 pl-6">
          {[{ en: 'QCM points', fr: 'Points du QCM' }, { en: 'Exercise A points', fr: 'Points exercice A' }, { en: 'Exercise B points', fr: 'Points exercice B' }].map((l, i) => (
            <label key={i} className="flex flex-col text-xs text-muted">{pick(l)}<input aria-label={l.en} type="number" min={0} max={20} step={0.5} value={pts[i]} onChange={(e) => setPts((p) => p.map((x, j) => (j === i ? e.target.value : x)))} className={cx(field, 'w-24 text-ink')} /></label>))}
          <span className="pb-2 text-xs text-muted">= {pts.reduce((a, b) => a + (Number(b) || 0), 0)} / 20 · {pick({ en: `default ${DEFAULT_POINTS.join(' + ')}`, fr: `par défaut ${DEFAULT_POINTS.join(' + ')}` })} · {exs.length ? pick({ en: `${exs.length} exercises in the database`, fr: `${exs.length} exercices dans la base` }) : pick({ en: 'no exercises imported yet', fr: 'aucun exercice importé' })}</span>
        </div>}
      </div>}
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col text-sm">{pick({ en: 'Duration (minutes)', fr: 'Durée (minutes)' })}<input aria-label="minutes" type="number" min={5} max={240} value={minutes} onChange={(e) => setMinutes(e.target.value)} className={cx(field, 'w-28')} /></label>
        {final && <label className="flex flex-col text-sm">{pick({ en: 'Pass mark (/20)', fr: 'Seuil de réussite (/20)' })}<input aria-label="pass mark" type="number" min={0} max={20} step={0.5} value={pass} onChange={(e) => setPass(e.target.value)} className={cx(field, 'w-28')} /></label>}
        {final && <label className="flex flex-col text-sm">{pick({ en: 'Attempts allowed', fr: 'Tentatives autorisées' })}<select aria-label="attempts" value={maxA} onChange={(e) => setMaxA(e.target.value)} className={cx(field, 'w-28')}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm" role="radiogroup" aria-label="question choice" data-pick-mode>
        <span className="font-medium">{pick({ en: 'Questions on the papers:', fr: 'Questions des copies :' })}</span>
        {([['random', { en: 'drawn at random for each participant', fr: 'tirées au hasard pour chaque participant' }], ['chosen', { en: 'chosen by me (for everyone, or per participant)', fr: 'choisies par moi (pour tous, ou par participant)' }]] as const).map(([v, l]) => (
          <label key={v} className="flex items-center gap-2"><input type="radio" name={`pick-${examId}`} value={v} checked={pickMode === v} onChange={() => setPickMode(v)} className="accent-[rgb(var(--accent))]" /> {pick(l)}</label>))}
      </div>
      <div className="flex flex-wrap gap-6">
        {check(shQ, setShQ, { en: 'Shuffle question order for each participant', fr: 'Mélanger l’ordre des questions pour chaque participant' })}
        {check(shO, setShO, { en: 'Shuffle answer order (A to D) for each participant', fr: 'Mélanger l’ordre des réponses (A à D) pour chaque participant' })}
        {final && Number(maxA) > 1 && check(selfR, setSelfR, { en: 'Participants who did not pass start their next attempt themselves (after the result is released)', fr: 'Les non-admis lancent eux-mêmes leur tentative suivante (après publication du résultat)' })}
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col text-sm">{pick({ en: 'Opens automatically', fr: 'Ouverture automatique' })}<input aria-label="opens" type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} className={field} /></label>
        <label className="flex flex-col text-sm">{pick({ en: 'Closes to new starts', fr: 'Fermeture aux nouveaux départs' })}<input aria-label="closes" type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} className={field} /></label>
        <label className="flex flex-col text-sm">{pick({ en: 'Release results on', fr: 'Publier les résultats le' })}<input aria-label="results" type="datetime-local" value={results} onChange={(e) => setResults(e.target.value)} className={field} /></label>
      </div>
      <p className="max-w-read text-xs text-muted">{pick({
        en: 'Question counts, duration and shuffling apply to papers prepared from now on. With more than one attempt, click “Prepare retake papers” so each attempt has its own paper, drawn in advance. The pass mark applies when you mark. Participants who started before the closing date keep their full time. On the results date, finished papers are marked and results released automatically the next time this console is open (from that time on).',
        fr: 'Le nombre de questions, la durée et le mélange s’appliquent aux copies préparées à partir de maintenant. Avec plus d’une tentative, cliquez sur « Préparer les copies de rattrapage » pour que chaque tentative ait sa propre copie, tirée à l’avance. Le seuil s’applique au moment de la correction. Les participants ayant commencé avant la fermeture gardent tout leur temps. À la date des résultats, les copies terminées sont corrigées et les résultats publiés automatiquement dès que cette console est ouverte (à partir de cette heure).' })}</p>
      <div className="flex items-center gap-3"><Button onClick={() => void save()}>{pick({ en: 'Save settings', fr: 'Enregistrer' })}</Button>{err && <span role="alert" className="text-sm text-red-600">{err}</span>}</div>
    </div>
  );
}

/** Written answers waiting for the professor: the platform's proposed marks per criterion, kept or changed, then confirmed. */
export function ReviewCard({ r, part, name, title, onDone }: { r: Result; part: NonNullable<Result['parts']>[number]; name: string; title: string; onDone: (m: string) => void }) {
  const { pick } = useI18n();
  const [marks, setMarks] = useState<number[]>(part.marks ?? part.proposed ?? []);
  const [busy, setBusy] = useState(false);
  const n = part.total || 1;
  const score = Math.round((marks.reduce((t, m) => t + m, 0) / n) * part.points * 100) / 100;
  const proposed = Math.round(((part.proposed ?? []).reduce((t, m) => t + m, 0) / n) * part.points * 100) / 100;
  const confirm = async () => { setBusy(true); try { await reviewWritten(r, part.id, marks); onDone(pick({ en: `${name}: written mark confirmed`, fr: `${name} : note de l’exercice rédigé confirmée` })); } catch (e) { onDone(errText(e)); } finally { setBusy(false); } };
  return (
    <Card className="p-4 text-sm" data-review={r.id}>
      <div className="flex flex-wrap items-baseline gap-2"><b>{name}</b><span className="text-muted">· {part.id} {title}</span></div>
      <div className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-line bg-bg p-3">{part.text || <i className="text-muted">{pick({ en: 'No answer', fr: 'Pas de réponse' })}</i>}</div>
      <ul className="mt-3 space-y-2">{(part.crit ?? []).map((c, k) => (
        <li key={k} className="flex flex-wrap items-start gap-2">
          <select aria-label={`criterion ${k + 1}`} value={marks[k] ?? 0} onChange={(e) => setMarks((m) => m.map((v, j) => (j === k ? Number(e.target.value) : v)))} className="rounded border border-line bg-bg px-1.5 py-1">
            {[1, 0.5, 0].map((v) => <option key={v} value={v}>{v === 0.5 ? '½' : v}</option>)}</select>
          <div className="min-w-0 flex-1"><b>{c.label}</b>{(part.proposed?.[k] ?? 0) > 0 && <span className="ml-2 text-xs text-ok">{pick({ en: 'found', fr: 'trouvé' })}</span>}<div className="text-muted">{c.ideas}</div></div></li>))}</ul>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span>{pick({ en: 'Proposed', fr: 'Proposé' })}: {proposed} / {part.points} · <b>{pick({ en: 'Your mark', fr: 'Votre note' })}: {score} / {part.points}</b></span>
        <Button className="py-1.5" disabled={busy} onClick={() => void confirm()}>{pick({ en: 'Confirm mark', fr: 'Confirmer la note' })}</Button>
      </div>
    </Card>
  );
}

/** Certificates (optional): requirements set here; issuing creates a number anyone can check. */
export function AdminCertificates() {
  const { pick } = useI18n();
  const d = useExamData();
  const { grades } = useSession();
  const c = useCohort();
  const cfg = useCertCfg();
  const sessions = useAttendance(true);
  const [msg, setMsg] = useState('');
  const course = courseById(d.course);
  const rows = d.members.map((m) => {
    const open = c.kept.filter((a) => c.st(m, a.id) !== 'locked');
    const done = open.filter((a) => DONE.includes(c.st(m, a.id))).length;
    const r = d.results.find((x) => x.id === `${m.id}__final`);
    const cert = d.certs.find((x) => x.uid === m.id);
    const held = sessions.filter((s) => s.marks?.[m.id]);
    const attendance = held.length ? Math.round((held.filter((s) => s.marks[m.id] === 'present' || s.marks[m.id] === 'late').length / held.length) * 100) : null;
    const gs = grades.filter((g) => g.uid === m.id).map((g) => g.grade);
    const reqs = certRequirements(cfg, { open: open.length, done, final: r, attendance, activityAvg: gs.length ? Math.round((gs.reduce((a, b) => a + b, 0) / gs.length) * 10) / 10 : null });
    return { m, done, open: open.length, r, cert, attendance, reqs, eligible: reqs.every((q) => q.ok) };
  });
  const run = async (p: Promise<unknown>, ok: L10n) => { setMsg('…'); try { await p; setMsg(pick(ok)); } catch (e) { setMsg(errText(e)); } };
  const issue = (m: Member) => run(issueCertificate({ uid: m.id, name: m.name, course: d.course, date: new Date().toISOString().slice(0, 10) }), { en: `Certificate issued to ${m.name}`, fr: `Certificat délivré à ${m.name}` });
  const eligible = rows.filter((x) => x.eligible && !x.cert);
  const on = cfg.enabled;
  return (
    <>
      <PageHeader title={pick({ en: 'Certificates', fr: 'Certificats' })}>{pick({ en: 'Certificates are optional. Switch them on or off, choose the requirements, then issue. Each certificate carries a number and a QR code that anyone can check on the public verification page.', fr: 'Les certificats sont facultatifs. Activez-les ou non, choisissez les conditions, puis délivrez. Chaque certificat porte un numéro et un QR code que chacun peut vérifier sur la page publique de vérification.' })}</PageHeader>
      <CertSettings key={cfg.loaded ? 'l' : 'w'} />
      <Card className={cx('mb-4 flex flex-wrap items-center gap-3 p-4 text-sm', !on && 'opacity-60')}>
        <Award size={18} className="text-accent" /><span className="mr-auto">{course ? pick(course.title) : ''}</span>
        <Button disabled={!on || !eligible.length} onClick={() => void run(Promise.all(eligible.map((x) => issueCertificate({ uid: x.m.id, name: x.m.name, course: d.course, date: new Date().toISOString().slice(0, 10) }))), { en: `${eligible.length} certificates issued`, fr: `${eligible.length} certificats délivrés` })}>{pick({ en: 'Issue to all eligible', fr: 'Délivrer à tous les éligibles' })} ({eligible.length})</Button>
        <Link to="/verify" className="text-accent underline">{pick({ en: 'Public verification page', fr: 'Page publique de vérification' })}</Link>
        {msg && <span className="w-full text-muted" role="status">{msg}</span>}
      </Card>
      {rows.length === 0 ? <Card className="p-8 text-center text-muted">{pick({ en: 'No approved participant yet.', fr: 'Aucun participant validé pour le moment.' })}</Card> : (
      <Card className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm">
        <thead className="bg-raised text-left"><tr><th className="px-4 py-2">{pick({ en: 'Participant', fr: 'Participant' })}</th><th className="px-4 py-2">{pick({ en: 'Activities', fr: 'Activités' })}</th><th className="px-4 py-2">{pick({ en: 'Final exam', fr: 'Examen final' })}</th><th className="px-4 py-2">{pick({ en: 'Attendance', fr: 'Assiduité' })}</th><th className="px-4 py-2">{pick({ en: 'Requirements', fr: 'Conditions' })}</th><th className="px-4 py-2">{pick({ en: 'Certificate', fr: 'Certificat' })}</th><th className="px-4 py-2" /></tr></thead>
        <tbody>{rows.map(({ m, done, open, r, cert, attendance, reqs, eligible: ok }) => (
          <tr key={m.id} className="border-t border-line">
            <td className="px-4 py-2 font-medium"><PersonName uid={m.id} name={m.name} /></td>
            <td className={cx('px-4 py-2 tabular-nums', open > 0 && done === open ? 'text-ok' : 'text-muted')}>{done} / {open}</td>
            <td className={cx('px-4 py-2 tabular-nums', r?.passed ? 'text-ok' : 'text-muted')}>{r ? `${finalMark(r)}/20${r.comp ? ` (${pick({ en: 'exam', fr: 'examen' })} ${r.score})` : ''}` : '—'}</td>
            <td className="px-4 py-2 tabular-nums text-muted">{attendance === null ? '—' : `${attendance}%`}</td>
            <td className="px-4 py-2 text-xs">{ok ? <span className="font-semibold text-ok">{pick({ en: 'all met', fr: 'toutes remplies' })}</span> : <span className="text-muted">{reqs.filter((q) => q.ok).length} / {reqs.length}</span>}</td>
            <td className="px-4 py-2 font-mono text-xs">{cert ? <Link to={`/verify/${cert.id}`} className="text-accent underline">{cert.id}</Link> : '—'}</td>
            <td className="px-4 py-2 text-right">{cert
              ? <Button variant="ghost" className="py-1 text-xs" onClick={() => { if (window.confirm(pick({ en: `Revoke certificate ${cert.id}? It will no longer verify.`, fr: `Révoquer le certificat ${cert.id} ? Il ne sera plus vérifiable.` }))) void run(revokeCertificate(cert.id), { en: 'Revoked', fr: 'Révoqué' }); }}>{pick({ en: 'Revoke', fr: 'Révoquer' })}</Button>
              : <Button variant={ok ? 'primary' : 'ghost'} disabled={!on} className="py-1 text-xs" onClick={() => { if (ok || window.confirm(pick({ en: `${m.name} does not meet every requirement yet. Issue anyway?`, fr: `${m.name} ne remplit pas encore toutes les conditions. Délivrer quand même ?` }))) void issue(m); }}>{pick({ en: 'Issue', fr: 'Délivrer' })}</Button>}</td>
          </tr>))}</tbody>
      </table></Card>)}
    </>
  );
}

function CertSettings() {
  const { pick } = useI18n();
  const cfg = useCertCfg();
  const [pct, setPct] = useState(String(cfg.activitiesPct));
  const [fin, setFin] = useState(cfg.finalPassed);
  const [att, setAtt] = useState(cfg.minAttendance ? String(cfg.minAttendance) : '');
  const [avgMin, setAvgMin] = useState(cfg.minActivityAvg ? String(cfg.minActivityAvg) : '');
  const [msg, setMsg] = useState('');
  const save = (patch: Record<string, unknown>, m: L10n) => { setMsg('…'); setCertCfg(patch).then(() => setMsg(pick(m)), (e) => setMsg(errText(e))); };
  const field = 'rounded-lg border border-line bg-bg px-2 py-1.5 text-sm';
  return (
    <Card className="mb-4 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-semibold">{pick({ en: 'Certificates for this cohort', fr: 'Certificats pour cette cohorte' })}</span>
        <span className={cx('rounded-full px-2 py-0.5 text-xs font-semibold', cfg.enabled ? 'bg-ok/15 text-ok' : 'bg-raised text-muted')}>{cfg.enabled ? pick({ en: 'on', fr: 'activés' }) : pick({ en: 'off', fr: 'désactivés' })}</span>
        <Button variant={cfg.enabled ? 'secondary' : 'primary'} className="ml-auto py-1.5" onClick={() => save({ enabled: !cfg.enabled }, cfg.enabled ? { en: 'Certificates switched off', fr: 'Certificats désactivés' } : { en: 'Certificates switched on', fr: 'Certificats activés' })}>{cfg.enabled ? pick({ en: 'Switch off', fr: 'Désactiver' }) : pick({ en: 'Switch on', fr: 'Activer' })}</Button>
      </div>
      <p className="mt-1 text-xs text-muted">{cfg.enabled ? pick({ en: 'Participants see the Certificate page with their progress toward the requirements.', fr: 'Les participants voient la page Certificat avec leur progression vers les conditions.' }) : pick({ en: 'The Certificate page is hidden from participants and nothing can be issued. Certificates already issued still verify.', fr: 'La page Certificat est masquée aux participants et rien ne peut être délivré. Les certificats déjà délivrés restent vérifiables.' })}</p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <label className="flex flex-col text-sm">{pick({ en: 'Open activities submitted', fr: 'Activités ouvertes rendues' })}<select aria-label="activities required" value={pct} onChange={(e) => setPct(e.target.value)} className={field}>{[0, 50, 60, 70, 75, 80, 90, 100].map((n) => <option key={n} value={n}>{n === 0 ? pick({ en: 'not required', fr: 'non exigé' }) : `${n}%`}</option>)}</select></label>
        <label className="flex flex-col text-sm">{pick({ en: 'Minimum attendance', fr: 'Assiduité minimale' })}<select aria-label="attendance required" value={att} onChange={(e) => setAtt(e.target.value)} className={field}><option value="">{pick({ en: 'not required', fr: 'non exigée' })}</option>{[50, 60, 70, 75, 80, 90, 100].map((n) => <option key={n} value={n}>{n}%</option>)}</select></label>
        <label className="flex flex-col text-sm">{pick({ en: 'Minimum activities average', fr: 'Moyenne minimale des activités' })}<select aria-label="average required" value={avgMin} onChange={(e) => setAvgMin(e.target.value)} className={field}><option value="">{pick({ en: 'not required', fr: 'non exigée' })}</option>{[8, 10, 12, 14, 16].map((n) => <option key={n} value={n}>{n}/20</option>)}</select></label>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={fin} onChange={(e) => setFin(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" /> {pick({ en: 'Final exam passed', fr: 'Examen final réussi' })}</label>
        <Button onClick={() => save({ activitiesPct: Number(pct), finalPassed: fin, minAttendance: att ? Number(att) : null, minActivityAvg: avgMin ? Number(avgMin) : null }, { en: 'Requirements saved', fr: 'Conditions enregistrées' })}>{pick({ en: 'Save requirements', fr: 'Enregistrer les conditions' })}</Button>
        {msg && <span className="text-sm text-muted" role="status">{msg}</span>}
      </div>
    </Card>
  );
}

/** Extra time for one participant: + or − the minutes typed (default 10). The participant's timer follows at once. */
function TimeAdjust({ a, p, name, onDone }: { a: Attempt; p: Paper; name: string; onDone: (m: string) => void }) {
  const { pick } = useI18n();
  const [n, setN] = useState(10);
  const [busy, setBusy] = useState(false);
  const go = async (sign: 1 | -1) => {
    const v = Math.round(Math.abs(n)) * sign;
    if (!v) return;
    setBusy(true);
    try { const m = await addTime(a, p, v); onDone(pick({ en: `${name}: time is now ${m} min`, fr: `${name} : durée maintenant ${m} min` })); } catch (e) { onDone(errText(e)); } finally { setBusy(false); }
  };
  return (
    <span className="mb-1 flex flex-wrap items-center gap-1" data-time-adjust={a.uid}>
      <Button variant="ghost" className="px-2 py-0.5 text-xs" disabled={busy} aria-label={pick({ en: 'Remove minutes', fr: 'Retirer des minutes' })} onClick={() => void go(-1)}>−</Button>
      <input type="number" min={1} max={120} value={n} onChange={(e) => setN(Number(e.target.value))} aria-label={pick({ en: 'minutes', fr: 'minutes' })} className="w-14 rounded border border-line bg-surface px-1 py-0.5 text-xs" />
      <Button variant="ghost" className="px-2 py-0.5 text-xs" disabled={busy} data-time-add onClick={() => void go(1)}>+ {pick({ en: 'min', fr: 'min' })}</Button>
      {!!p.extra && <span className="text-xs text-accent">({p.extra > 0 ? '+' : ''}{p.extra})</span>}
    </span>
  );
}

/** Extra time for everyone whose exam is still running (not submitted). */
function TimeAll({ running, d, onDone }: { running: Attempt[]; d: ReturnType<typeof useExamData>; onDone: (m: string) => void }) {
  const { pick } = useI18n();
  const [n, setN] = useState(10);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    const v = Math.round(n);
    if (!v || !window.confirm(pick({ en: `Give ${v > 0 ? '+' : ''}${v} min to the ${running.length} participant(s) still taking this exam?`, fr: `Donner ${v > 0 ? '+' : ''}${v} min aux ${running.length} participant(s) qui passent encore cet examen ?` }))) return;
    setBusy(true);
    try {
      for (const a of running) { const p = paperOf(d.papers, a.id, a.n ?? 1); if (p) await addTime(a, p, v); }
      onDone(pick({ en: `Time changed for ${running.length} participant(s)`, fr: `Durée modifiée pour ${running.length} participant(s)` }));
    } catch (e) { onDone(errText(e)); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2 text-sm" data-time-all>
      <Clock3 size={15} className="text-accent" />
      <span>{pick({ en: `${running.length} participant(s) still taking it. Extra time for all:`, fr: `${running.length} participant(s) le passent encore. Temps supplémentaire pour tous :` })}</span>
      <input type="number" min={-60} max={120} value={n} onChange={(e) => setN(Number(e.target.value))} aria-label={pick({ en: 'minutes for all', fr: 'minutes pour tous' })} className="w-16 rounded border border-line bg-surface px-2 py-1 text-sm" />
      <span>min</span>
      <Button variant="secondary" className="py-1 text-xs" disabled={busy || !n} onClick={() => void go()}>{pick({ en: 'Apply', fr: 'Appliquer' })}</Button>
      <span className="text-xs text-muted">{pick({ en: 'Use a negative number to remove time. Each participant’s timer changes at once.', fr: 'Un nombre négatif retire du temps. Le chronomètre de chaque participant change aussitôt.' })}</span>
    </div>
  );
}
