import { bare, cfgPath, courseNow, examKind, examsOf, isCdoSpace, isFinal, xid, partTag } from '../lib/space';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Lock, Pause, Timer, XCircle } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { activityById } from '../data/activities';
import { Button, ButtonLink, Card, PageHeader, cx } from '../components/ui';
import { authMessage } from '../lib/auth';
import { finalMark, diagEnabled, exKey, writtenKey, canStart, maxAttemptsOf, minutesOf, paperId, perPartOf, selfRetake, saveAnswer, startAttempt, submitAttempt, useOne, type Attempt, type ExamCfg, type ExamId, type Paper, type PaperQ, type PaperX, type Result, finalOf } from '../lib/exam';
import type { L10n } from '../data/types';

// Exams for participants. The paper (without answers) is prepared by the professor; answers are saved in
// attempts/{uid}__{examId} on each click. Correct answers reach the browser only in results/, once the professor releases them.

const NAMES: Record<ExamId, L10n> = {
  diagnostic: { en: 'Diagnostic test', fr: 'Test diagnostique' },
  final: { en: 'Final exam', fr: 'Examen final' },
};
const ABOUT: Record<ExamId, L10n> = {
  diagnostic: { en: '10 questions on the whole course, to see where you start. Not graded.', fr: '10 questions sur tout le cours, pour voir votre point de départ. Non noté.' },
  final: { en: 'A random paper drawn for you from the question bank, with every Part represented.', fr: 'Une copie tirée au hasard pour vous dans la banque de questions, avec toutes les Parties représentées.' },
};

function useExamState(examId: ExamId) {
  const { uid } = useSession();
  const cfg = useOne<ExamCfg & { id: string }>(cfgPath('exam'));
  const id = uid ? `${uid}__${examId}` : null;
  const attempt = useOne<Attempt>(id && `attempts/${id}`);
  // The paper is readable only once the attempt has started: ask again when it starts or moves to the next attempt.
  // Before the attempt exists there is nothing to read (and no denied listener to keep around).
  const paper = useOne<Paper>(id && attempt ? `papers/${paperId(id, attempt.n ?? 1)}` : null);
  const paperState = attempt === undefined ? undefined : paper;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const open = canStart(cfg?.[examId] ?? undefined, now);
  // Results are readable only once released; re-ask when the attempt changes.
  const result = useOne<Result>(id && attempt?.status ? `results/${id}` : null, `${attempt?.status}|${cfg?.[examId]?.releasedAt?.toMillis()}`);
  return { uid, cfg, paper: paperState, attempt, result, open };
}

const deadlineOf = (a?: Attempt | null, p?: Paper | null) => a?.startedAt && p ? a.startedAt.toMillis() + p.minutes * 60000 : 0;

export function Exam() {
  const { t, pick } = useI18n();
  const [run, setRun] = useState<ExamId | null>(null);
  const cfg = useOne<ExamCfg & { id: string }>(cfgPath('exam'));
  const shown = examsOf().filter((e) => isFinal(e) || diagEnabled(cfg));
  if (run) return <ExamRun examId={run} onExit={() => setRun(null)} />;
  return (
    <>
      <PageHeader title={t('examTitle')}>{cfg !== undefined && <>{diagEnabled(cfg) ? `${t('examIntroDiag')} ` : ''}{finalOf(cfg)?.pick === 'chosen' ? t('examIntroChosen') : t('examIntro')}</>}</PageHeader>
      <div className="grid max-w-4xl gap-4 md:grid-cols-2">{shown.map((e) => <ExamCard key={e} examId={e} onRun={() => setRun(e)} />)}</div>
      <p className="mt-6 max-w-read text-sm text-muted">{pick({ en: 'Once you start, the timer keeps running even if you close the page. When time is up, the answers you saved are the ones marked.', fr: 'Une fois commencé, le chronomètre continue même si vous fermez la page. À la fin du temps, ce sont les réponses enregistrées qui sont corrigées.' })}</p>
    </>
  );
}

function ExamCard({ examId, onRun }: { examId: ExamId; onRun: () => void }) {
  const { t, pick, lang } = useI18n();
  const s = useExamState(examId);
  const { role, hiddenMenus } = useSession();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const st = s.cfg?.[examId] ?? undefined;
  const minutes = s.paper?.minutes ?? minutesOf(examId, finalOf(s.cfg)?.course, st);
  const when = (t?: { toDate(): Date }) => t ? t.toDate().toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const future = (t?: { toMillis(): number }) => !!t && t.toMillis() > Date.now();
  const ended = s.attempt?.status === 'submitted' || (!!deadlineOf(s.attempt, s.paper) && Date.now() > deadlineOf(s.attempt, s.paper));
  const start = async () => {
    if (!s.uid) return;
    setBusy(true); setErr('');
    try { if (!s.attempt) await startAttempt(s.uid, examId); onRun(); } catch (e) {
      const code = (e as { code?: string }).code ?? String(e);
      setErr(code === 'permission-denied' ? pick({ en: 'Your paper is not ready yet, or the exam has just closed. Ask the professor, then try again.', fr: 'Votre copie n’est pas encore prête, ou l’examen vient de fermer. Demandez au professeur, puis réessayez.' }) : authMessage(code, lang));
    } finally { setBusy(false); }
  };
  const n = s.attempt?.n ?? 1;
  const canRetake = isFinal(examId) && !!st?.selfRetake && !!s.result?.released && !s.result.passed && n < maxAttemptsOf(st) && s.open;
  const retake = async () => {
    if (!s.attempt || !s.result) return;
    if (!window.confirm(pick({ en: `Start attempt ${n + 1} of ${maxAttemptsOf(st)} now? A new paper opens and the timer starts at once. Your previous result stays on record.`, fr: `Commencer maintenant la tentative ${n + 1} sur ${maxAttemptsOf(st)} ? Une nouvelle copie s’ouvre et le chronomètre démarre aussitôt. Votre résultat précédent reste enregistré.` }))) return;
    setBusy(true); setErr('');
    try { await selfRetake(s.attempt, s.result); onRun(); } catch (e) {
      const code = (e as { code?: string }).code ?? String(e);
      setErr(code === 'permission-denied' ? pick({ en: 'The next attempt is not available yet (paper not prepared, or exam closed). Ask the professor.', fr: 'La tentative suivante n’est pas encore disponible (copie non préparée ou examen fermé). Demandez au professeur.' }) : authMessage(code, lang));
    } finally { setBusy(false); }
  };
  let body: React.ReactNode;
  if (s.cfg === undefined || s.paper === undefined || s.attempt === undefined) body = <p className="text-sm text-muted">…</p>;
  else if (s.result?.released) body = <><ScoreLine r={s.result} examId={examId} />
    {isFinal(examId) && maxAttemptsOf(st) > 1 && <p className="mt-2 text-xs text-muted">{pick({ en: `Attempt ${n} of ${maxAttemptsOf(st)}.`, fr: `Tentative ${n} sur ${maxAttemptsOf(st)}.` })}{!s.result.passed && n < maxAttemptsOf(st) && !st?.selfRetake ? ` ${pick({ en: 'Ask the professor for your next attempt.', fr: 'Demandez votre prochaine tentative au professeur.' })}` : ''}</p>}
    <div className="mt-4 flex flex-wrap gap-2">{!(role === 'participant' && hiddenMenus.results) && <ButtonLink to="/results" variant="secondary">{t('examSeeResults')}</ButtonLink>}{canRetake && <Button onClick={() => void retake()} disabled={busy}>{pick({ en: `Start attempt ${n + 1}`, fr: `Commencer la tentative ${n + 1}` })}</Button>}</div></>;
  else if (ended) body = <p className="flex items-center gap-2 text-sm"><CheckCircle2 size={18} className="text-ok" /> {pick({ en: 'Submitted. Your score appears when the professor releases the results.', fr: 'Soumis. Votre note apparaîtra quand le professeur publiera les résultats.' })}</p>;
  else if (s.attempt) body = <Button onClick={onRun}>{pick({ en: 'Continue', fr: 'Continuer' })}</Button>;
  else if (!s.open) body = <p className="flex items-center gap-2 text-sm text-muted"><Lock size={16} /> {st?.closesAt && !future(st.closesAt) ? pick({ en: `Closed since ${when(st.closesAt)}.`, fr: `Fermé depuis ${when(st.closesAt)}.` }) : future(st?.opensAt) ? pick({ en: `Opens ${when(st?.opensAt)}.`, fr: `Ouvre ${when(st?.opensAt)}.` }) : pick({ en: 'Not open yet. The professor opens it in class.', fr: 'Pas encore ouvert. Le professeur l’ouvre en classe.' })}</p>;
  else body = <Button onClick={() => void start()} disabled={busy}>{t('examStart')}</Button>;
  return (
    <Card className="p-6">
      <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-300"><Timer size={18} /></span><h2 className="text-lg font-semibold">{pick(NAMES[examKind(examId)])}</h2></div>
      <p className="mt-2 text-sm text-muted">{st?.pick === 'chosen' ? pick({ en: 'A paper prepared for you by the professor from the question bank.', fr: 'Une copie préparée pour vous par le professeur dans la banque de questions.' }) : pick(examKind(examId) === 'final' && !isCdoSpace() ? { en: 'A random paper drawn for you from the question bank, with every module represented.', fr: 'Une copie tirée au hasard pour vous dans la banque de questions, avec tous les modules représentés.' } : ABOUT[examKind(examId)])}</p>
      {s.open && future(st?.closesAt) && !s.attempt && <p className="mt-1 text-xs text-muted">{pick({ en: `Start before ${when(st?.closesAt)}.`, fr: `À commencer avant ${when(st?.closesAt)}.` })}</p>}
      {future(st?.resultsAt) && <p className="mt-1 text-xs text-muted">{pick({ en: `Results: ${when(st?.resultsAt)}.`, fr: `Résultats : ${when(st?.resultsAt)}.` })}</p>}
      {s.cfg !== undefined && s.paper !== undefined && s.attempt !== undefined && <div className="mt-3 flex flex-wrap gap-6 text-sm" data-exam-stats>{(s.paper || st?.pick !== 'chosen' || !!st?.pickN) && <span><b className="text-xl tabular-nums">{s.paper?.questions.length ?? (examKind(examId) === 'diagnostic' ? 10 : st?.pick === 'chosen' ? st.pickN : perPartOf(finalOf(s.cfg)?.course, st).reduce((a, b) => a + b, 0))}</b> {t('questions')}</span>}{(s.paper ? !!s.paper.exercises?.length : isFinal(examId) && !!st?.exercises) && <span><b className="text-xl tabular-nums">{s.paper?.exercises?.length ?? 2}</b> {pick({ en: 'exercises', fr: 'exercices' })}</span>}<span><b className="text-xl tabular-nums">{minutes}</b> min</span></div>}
      <div className="mt-4">{body}</div>
      {err && <p className="mt-2 text-sm text-red-600" role="alert">{err}</p>}
    </Card>
  );
}

function ScoreLine({ r, examId }: { r: Result; examId: ExamId }) {
  const { t, pick } = useI18n();
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-4">
        <span className="text-3xl font-semibold tabular-nums" data-final-mark>{finalMark(r)}<span className="text-base text-muted"> {t('outOf20')}</span></span>
        <span className="text-sm">{t('correctCount', { n: r.correct, total: r.total })}</span>
        {isFinal(examId) && <span className={cx('text-sm font-semibold', r.passed ? 'text-ok' : 'text-bad')}>{r.passed ? t('passed') : t('failed')}</span>}
      </div>
      {r.comp && <p className="mt-1 text-sm text-muted" data-comp-line>{pick({ en: `Final mark, compensated by the professor with your activities (exam mark: ${r.score}/20).`, fr: `Note finale, compensée par le professeur avec vos activités (note d’examen : ${r.score}/20).` })}</p>}
      {r.parts && <div className="mt-3 flex flex-wrap gap-2 text-sm" data-result-parts>{r.parts.map((x, k) => (
        <span key={x.id} className="rounded-lg border border-line px-3 py-1.5">{x.id === 'qcm' ? 'QCM' : pick({ en: `Exercise ${k}`, fr: `Exercice ${k}` })}: <b className="tabular-nums">{x.score} / {x.points}</b> <span className="text-muted">({x.correct}/{x.total})</span></span>))}</div>}
    </>
  );
}

function ExamRun({ examId, onExit }: { examId: ExamId; onExit: () => void }) {
  const { t, pick, lang } = useI18n();
  const s = useExamState(examId);
  const [i, setI] = useState(0);
  const [local, setLocal] = useState<Record<string, number | string>>({});
  // Written answers are saved shortly after typing stops (and at once on leaving the box or submitting).
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingText = useRef<Record<string, string>>({});
  const [now, setNow] = useState(Date.now());
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState('');
  const seeded = useRef(false);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  useEffect(() => { if (s.attempt && !seeded.current) { seeded.current = true; setLocal(s.attempt.answers ?? {}); } }, [s.attempt]);
  const deadline = deadlineOf(s.attempt, s.paper);
  const left = deadline ? Math.max(0, Math.round((deadline - now) / 1000)) : null;
  const done = s.attempt?.status === 'submitted' || left === 0;
  const qs = s.paper?.questions ?? [];
  const xs = s.paper?.exercises ?? [];
  // Steps: the QCM questions, then one page per exercise.
  const steps: ({ q: PaperQ; x?: undefined } | { x: PaperX; q?: undefined })[] = [...qs.map((q) => ({ q })), ...xs.map((x) => ({ x }))];
  const totalItems = qs.length + xs.reduce((t, x) => t + (x.pool === 'W' ? 1 : x.items.length), 0);
  const answered = Object.keys(local).length;
  const stepDone = (st: (typeof steps)[number]) => st.q ? local[st.q.id] !== undefined : st.x!.pool === 'W' ? String(local[writtenKey(st.x!.id)] ?? '').trim().length > 0 : st.x!.items.every((_, k) => local[exKey(st.x!.id, k)] !== undefined);
  if (s.paper === undefined || s.attempt === undefined) return <Card className="max-w-read p-6 text-muted">…</Card>;
  if (!s.paper || !s.attempt) return <Card className="max-w-read p-6"><p className="text-muted">{pick({ en: 'This exam is not available.', fr: 'Cet examen n’est pas disponible.' })}</p><Button className="mt-4" onClick={onExit}>{t('cancel')}</Button></Card>;
  // Paused by the professor: nothing can be saved; the time is given back when the exam resumes.
  if ((s.cfg?.[examId]?.paused || s.paper.pausedAt) && s.attempt.status === 'started') return (
    <Card className="max-w-read p-6" data-exam-paused>
      <Pause className="text-accent" size={32} />
      <h1 className="mt-3 text-2xl font-semibold">{pick({ en: 'The exam is paused', fr: 'L’examen est en pause' })}</h1>
      <p className="mt-2 text-muted">{pick({ en: 'The professor paused the exam. Your answers are saved and your time is stopped: you get it back when the exam resumes. Stay on this page; it continues by itself.', fr: 'Le professeur a mis l’examen en pause. Vos réponses sont enregistrées et votre temps est arrêté : il vous est rendu à la reprise. Restez sur cette page ; elle reprend toute seule.' })}</p>
    </Card>
  );
  if (done) return (
    <Card className="max-w-read p-6">
      <CheckCircle2 className="text-ok" size={32} />
      <h1 className="mt-3 text-2xl font-semibold">{t('examDone')}</h1>
      <p className="mt-2 text-muted">{left === 0 && s.attempt.status !== 'submitted' ? pick({ en: 'Time is up. The answers you saved are kept and will be marked.', fr: 'Le temps est écoulé. Les réponses enregistrées sont conservées et seront corrigées.' }) : t('examDoneText')}</p>
      <Button className="mt-6" onClick={onExit}>{t('examTitle')}</Button>
    </Card>
  );
  const step = steps[i] ?? steps[0];
  const q = step?.q;
  const x = step?.x;
  const fr = lang === 'fr';
  const answer = (key: string, k: number) => {
    setLocal((p) => ({ ...p, [key]: k }));
    if (s.uid) saveAnswer(s.uid, examId, key, k).then(() => setErr(''), (e) => setErr(authMessage(e.code ?? String(e), lang)));
  };
  const choose = (k: number) => q && answer(q.id, k);
  const flush = async (key?: string) => {
    for (const k of key ? [key] : Object.keys(pendingText.current)) {
      clearTimeout(timers.current[k]);
      const v = pendingText.current[k];
      if (v === undefined || !s.uid) continue;
      delete pendingText.current[k];
      await saveAnswer(s.uid, examId, k, v).then(() => setErr(''), (e) => setErr(authMessage(e.code ?? String(e), lang)));
    }
  };
  const write = (key: string, v: string) => {
    const t = v.slice(0, 4000);
    setLocal((p) => ({ ...p, [key]: t }));
    pendingText.current[key] = t;
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(() => void flush(key), 1200);
  };
  const xNo = (st: PaperX) => xs.indexOf(st) + 1;
  const submit = async () => {
    setConfirm(false);
    if (!s.uid) return;
    try { await flush(); await submitAttempt(s.uid, examId); } catch (e) { setErr(authMessage((e as { code?: string }).code ?? String(e), lang)); }
  };
  const mm = String(Math.floor((left ?? 0) / 60)).padStart(2, '0'), ss = String((left ?? 0) % 60).padStart(2, '0');
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_14rem]">
      <div className="max-w-read">
        <div className="mb-1 text-sm font-semibold">{pick(NAMES[examKind(examId)])}</div>
        <div className="mb-4 flex items-center justify-between text-sm text-muted">
          <span>{q ? t('examQuestion', { n: i + 1, total: qs.length }) : pick({ en: `Exercise ${xNo(x!)} of ${xs.length}`, fr: `Exercice ${xNo(x!)} sur ${xs.length}` })} · <span className="font-mono">{partTag((q ?? x!).part)}</span></span>
          <span className={cx('flex items-center gap-1.5 rounded-full px-3 py-1 font-mono font-semibold tabular-nums', (left ?? 999) < 120 ? 'bg-bad-soft text-bad' : 'bg-raised text-ink')} aria-live="polite"><Clock size={14} /> {mm}:{ss}</span>
        </div>
        {!!s.paper?.extra && <p className="-mt-2 mb-3 text-right text-xs font-semibold text-accent" data-extra-time>{s.paper.extra > 0 ? pick({ en: `+${s.paper.extra} min added by the professor`, fr: `+${s.paper.extra} min ajoutées par le professeur` }) : pick({ en: `${-s.paper.extra} min removed by the professor`, fr: `${-s.paper.extra} min retirées par le professeur` })}</p>}
        {x && x.pool === 'W' && <Card className="p-5 sm:p-6" data-exercise={x.id} data-written>
          <h1 className="text-lg font-semibold leading-snug">{fr && x.fr ? x.fr.title : x.title}</h1>
          <p className="mt-2 text-sm">{fr && x.fr ? x.fr.scenario : x.scenario}</p>
          <label className="mt-4 block text-sm font-medium" htmlFor={`w-${x.id}`}>{pick({ en: 'Your answer', fr: 'Votre réponse' })}</label>
          <textarea id={`w-${x.id}`} rows={12} maxLength={4000} value={String(local[writtenKey(x.id)] ?? '')} onChange={(e) => write(writtenKey(x.id), e.target.value)} onBlur={() => void flush(writtenKey(x.id))} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm leading-relaxed" placeholder={pick({ en: 'Write your answer in English or French. It is saved as you type.', fr: 'Rédigez votre réponse en français ou en anglais. Elle est enregistrée au fil de la frappe.' })} />
          <div className="mt-1 text-right text-xs text-muted">{String(local[writtenKey(x.id)] ?? '').length} / 4000</div>
        </Card>}
        {x && x.pool !== 'W' && <Card className="p-5 sm:p-6" data-exercise={x.id}>
          <h1 className="text-lg font-semibold leading-snug">{fr && x.fr ? x.fr.title : x.title}</h1>
          <p className="mt-2 text-sm text-muted">{fr && x.fr ? x.fr.scenario : x.scenario}</p>
          <ol className="mt-4 space-y-4">{x.items.map((it, k) => { const key = exKey(x.id, k); return (
            <li key={key}><label className="block"><span className="mb-1.5 block font-medium"><span className="mr-1.5 font-mono text-muted">{k + 1}.</span>{fr && x.fr ? x.fr.items[k] : it}</span>
              <select aria-label={`item ${k + 1}`} value={local[key] ?? ''} onChange={(e) => answer(key, Number(e.target.value))} className={cx('w-full rounded-lg border bg-bg px-3 py-2 text-sm', local[key] !== undefined ? 'border-accent' : 'border-line')}>
                <option value="" disabled>{pick({ en: 'Choose…', fr: 'Choisir…' })}</option>
                {(fr && x.fr ? x.fr.choices : x.choices).map((c, j) => <option key={j} value={j}>{c}</option>)}
              </select></label></li>); })}</ol>
        </Card>}
        {q && <Card className="p-6">
          <h1 className="text-lg font-semibold leading-snug">{fr && q.fr ? q.fr.stem : q.stem}</h1>
          <div className="mt-4 space-y-2">{q.options.map((o, k) => (
            <label key={k} className={cx('flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3', local[q.id] === k ? 'border-accent bg-accent-soft' : 'border-line hover:bg-raised')}>
              <input type="radio" name={q.id} checked={local[q.id] === k} onChange={() => choose(k)} className="mt-1 accent-[rgb(var(--accent))]" />
              <span><b className="mr-2 font-mono">{String.fromCharCode(65 + k)}</b>{fr && q.fr ? q.fr.options[k] : o}</span>
            </label>))}</div>
        </Card>}
        {err && <p className="mt-2 text-sm text-red-600" role="alert">{err}</p>}
        <div className="mt-4 flex justify-between gap-3">
          <Button variant="secondary" disabled={i === 0} onClick={() => setI(i - 1)}>{t('examPrev')}</Button>
          {i < steps.length - 1 ? <Button onClick={() => setI(i + 1)}>{t('examNext')}</Button> : <Button onClick={() => setConfirm(true)}>{t('examFinish')}</Button>}
        </div>
        {fr && q && !q.fr && <p className="mt-4 text-xs text-muted">Les questions de l’examen final sont rédigées en anglais, comme les diapositives.</p>}
      </div>
      <aside>
        <div className="mb-2 text-sm font-semibold">{t('examMap')} <span className="font-normal text-muted">· {t('examAnswered', { n: answered })}</span></div>
        <div className="grid grid-cols-5 gap-2">{steps.map((p, k) => (
          <button key={p.q ? p.q.id : p.x.id} onClick={() => setI(k)} aria-label={p.q ? t('examQuestion', { n: k + 1, total: qs.length }) : pick({ en: `Exercise ${xNo(p.x)}`, fr: `Exercice ${xNo(p.x)}` })} className={cx('h-10 rounded-lg border text-sm font-semibold tabular-nums', p.x && 'col-span-2 lg:col-span-5', k === i ? 'border-accent ring-2 ring-accent/30' : 'border-line', stepDone(p) ? 'bg-accent text-accent-ink' : 'bg-surface')}>{p.q ? k + 1 : pick({ en: `Exercise ${xNo(p.x)}`, fr: `Exercice ${xNo(p.x)}` })}</button>))}</div>
        <Button variant="secondary" className="mt-4 w-full" onClick={() => setConfirm(true)}>{t('examFinish')}</Button>
      </aside>
      {confirm && createPortal(
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="ex-title">
          <Card className="w-full max-w-md p-6">
            <h2 id="ex-title" className="text-lg font-semibold">{t('submitConfirmTitle')}</h2>
            <p className="mt-2 text-sm text-muted">{pick({ en: `You answered ${answered} of ${totalItems} ${xs.length ? 'questions and exercise items' : 'questions'}. After submitting you cannot change your answers.`, fr: `Vous avez répondu à ${answered} ${xs.length ? 'questions et items d’exercice' : 'questions'} sur ${totalItems}. Après la soumission, vous ne pourrez plus modifier vos réponses.` })}</p>
            <div className="mt-6 flex justify-end gap-3"><Button variant="secondary" onClick={() => setConfirm(false)}>{t('cancel')}</Button><Button onClick={() => void submit()}>{t('confirmSubmit')}</Button></div>
          </Card>
        </div>, document.body)}
    </div>
  );
}

function ActivityGrades() {
  const { pick } = useI18n();
  const { grades, role } = useSession();
  if (role !== 'participant') return null;
  const mine = grades.filter((g) => g.released).sort((a, b) => a.activityId.localeCompare(b.activityId));
  const avg = mine.length ? Math.round((mine.reduce((s, g) => s + g.grade, 0) / mine.length) * 10) / 10 : null;
  return (
    <Card className="mb-6 max-w-read p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-semibold">{pick({ en: 'Activity grades', fr: 'Notes des activités' })}</span>{avg !== null && <span className="text-sm text-muted">{pick({ en: 'Average', fr: 'Moyenne' })}: <b className="text-ink tabular-nums">{avg} / 20</b></span>}</div>
      {mine.length === 0 ? <p className="mt-2 text-sm text-muted">{pick({ en: 'No grade released yet.', fr: 'Aucune note publiée pour le moment.' })}</p> : (
        <ul className="mt-3 divide-y divide-line text-sm">{mine.map((g) => { const a = activityById(g.activityId); return (
          <li key={g.id} className="py-2"><Link to={`/course/${courseNow()}/activity/${g.activityId}`} className="flex items-center gap-3 hover:text-accent"><span className="font-mono font-semibold text-muted">{bare(g.activityId)}</span><span className="min-w-0 flex-1 truncate">{a ? pick(a.title) : ''}</span><b className="tabular-nums">{g.grade}/20</b></Link>
            {g.feedback && <p className="mt-1 whitespace-pre-line pl-14 text-muted">{g.feedback}</p>}</li>); })}</ul>)}
    </Card>
  );
}

function ExamResult({ examId }: { examId: ExamId }) {
  const { t, pick, lang } = useI18n();
  const fr = lang === 'fr';
  const s = useExamState(examId);
  const byId = useMemo(() => new Map((s.paper?.questions ?? []).map((q) => [q.id, q])), [s.paper]);
  const xById = useMemo(() => new Map((s.paper?.exercises ?? []).map((x) => [x.id, x])), [s.paper]);
  const r = s.result;
  const opt = (q: PaperQ | undefined, k: number) => (fr && q?.fr ? q.fr.options[k] : q?.options[k]) ?? '';
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-semibold">{pick(NAMES[examKind(examId)])}</h2>
      {!r?.released ? <Card className="max-w-read p-5 text-sm text-muted">{s.attempt ? pick({ en: 'Waiting for the professor to release the results.', fr: 'En attente de la publication des résultats par le professeur.' }) : t('noneYet')}</Card> : (
        <>
          <Card className="mb-4 max-w-read p-6"><div className="text-sm text-muted">{t('score')}</div><ScoreLine r={r} examId={examId} /></Card>
          <div className="max-w-read space-y-3">{r.details.filter((d) => !d.ex).map((d, k) => {
            const q = byId.get(d.id);
            const ok = d.mine === d.correct;
            return (
              <Card key={d.id} className="p-5">
                <div className="flex gap-3">{ok ? <CheckCircle2 className="shrink-0 text-ok" /> : <XCircle className="shrink-0 text-bad" />}
                  <div className="min-w-0"><div className="font-semibold">{k + 1}. {(fr && q?.fr ? q.fr.stem : q?.stem) ?? d.id}</div>
                    <div className="mt-2 grid gap-1 text-sm">
                      <div><span className="text-muted">{t('yourChoice')}: </span>{d.mine >= 0 ? `${String.fromCharCode(65 + d.mine)}. ${opt(q, d.mine)}` : '—'}</div>
                      {!ok && <div><span className="text-muted">{t('correctAnswer')}: </span><b>{String.fromCharCode(65 + d.correct)}. {opt(q, d.correct)}</b></div>}
                      <div className="mt-1 text-muted"><b className="text-ink">{t('why')}:</b> {fr && d.whyFr ? d.whyFr : d.why} {d.source && <span className="whitespace-nowrap">({t('source')}: {d.source})</span>}</div>
                    </div></div></div>
              </Card>);
          })}</div>
          {[...xById.values()].map((x, n) => { const wp = r.parts?.find((y) => y.id === x.id && y.written); if (wp) return (
            <Card key={x.id} className="mt-3 max-w-read p-5" data-result-written={x.id}>
              <div className="font-semibold">{pick({ en: `Exercise ${n + 1}`, fr: `Exercice ${n + 1}` })} · {fr && x.fr ? x.fr.title : x.title} <span className="font-normal text-muted">· {wp.score} / {wp.points}</span></div>
              <p className="mt-1 text-sm text-muted">{fr && x.fr ? x.fr.scenario : x.scenario}</p>
              <div className="mt-3 whitespace-pre-wrap rounded-lg border border-line bg-raised/40 p-3 text-sm">{wp.text || '—'}</div>
              <ul className="mt-3 space-y-2 text-sm">{(wp.crit ?? []).map((c, k) => (
                <li key={k} className="flex gap-3">{wp.marks?.[k] ? <CheckCircle2 size={18} className="shrink-0 text-ok" /> : <XCircle size={18} className="shrink-0 text-bad" />}
                  <div><b>{fr && c.fr ? c.fr.label : c.label}</b><div className="text-muted">{fr && c.fr ? c.fr.ideas : c.ideas}</div></div></li>))}</ul>
            </Card>);
            const ds = r.details.filter((d) => d.ex === x.id); const ch = fr && x.fr ? x.fr.choices : x.choices; return (
            <Card key={x.id} className="mt-3 max-w-read p-5" data-result-exercise={x.id}>
              <div className="font-semibold">{pick({ en: `Exercise ${n + 1}`, fr: `Exercice ${n + 1}` })} · {fr && x.fr ? x.fr.title : x.title}</div>
              <p className="mt-1 text-sm text-muted">{fr && x.fr ? x.fr.scenario : x.scenario}</p>
              <ol className="mt-3 space-y-3 text-sm">{ds.map((d, k) => { const ok = d.mine === d.correct; return (
                <li key={d.id} className="flex gap-3">{ok ? <CheckCircle2 size={18} className="shrink-0 text-ok" /> : <XCircle size={18} className="shrink-0 text-bad" />}
                  <div className="min-w-0"><div className="font-medium">{k + 1}. {(fr && x.fr ? x.fr.items[k] : x.items[k]) ?? ''}</div>
                    <div><span className="text-muted">{t('yourChoice')}: </span>{d.mine >= 0 ? ch[d.mine] : '—'}</div>
                    {!ok && <div><span className="text-muted">{t('correctAnswer')}: </span><b>{ch[d.correct]}</b></div>}
                    <div className="text-muted"><b className="text-ink">{t('why')}:</b> {fr && d.whyFr ? d.whyFr : d.why}</div></div></li>); })}</ol>
            </Card>); })}
        </>)}
    </section>
  );
}

export function Results() {
  const { t } = useI18n();
  const { role } = useSession();
  return (
    <>
      <PageHeader title={t('resultsTitle')} />
      <ActivityGrades />
      {role === 'participant' && <>{[xid('final'), xid('diagnostic')].map((e) => <ExamResult key={e} examId={e} />)}</>}
      <p className="mt-6 max-w-read text-xs text-muted"><Link to="/exam" className="underline">{t('examTitle')}</Link></p>
    </>
  );
}
