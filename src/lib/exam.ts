import { useEffect, useMemo, useState } from 'react';
import { collection, deleteDoc, deleteField, doc, getDoc, getDocs, FieldPath, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import { logged, notify, notifyProf } from './data';
import { courseById, spaceOf } from '../data/courses';
import { isExecSpace, bankDoc, cfgId, cfgPath, defCourse, examKind, inBank, isFinal, space, spaceOfId, xid } from './space';
import type { L10n } from '../data/types';

// Exams, question bank, corrections and certificates (rules in firestore.rules).
// - bank/{qid}                 the 159 questions with the correct letter and explanation: professor only
// - config/exam                { final: { open, course }, diagnostic: { open } }
// - papers/{uid}__{examId}     the questions one participant receives, without answers (written by the professor)
// - attempts/{uid}__{examId}   the participant's answers, saved on each click, frozen when submitted or when time is up
// - results/{uid}__{examId}    score and per-question explanation, written when the professor marks; readable once released
// - certificates/{number}      issued by the professor; anyone can check one number (public verification)

/** 'final' / 'diagnostic' in the CDO space, '<space>.final' / '<space>.diagnostic' in other courses (lib/space.ts). */
export type ExamId = string;

/** fr: French text, when the question has been translated (the bank is in English). */
export interface BankQ { id: string; part: number; tag: 'core' | 'deep'; stem: string; options: string[]; correct: number; why: string; source: string; fr?: { stem: string; options: string[]; why: string } }
/** Final exam exercises (bank/X…, professor only): a short scenario and items answered from one list of choices.
 *  Pool A: P1, P4, P5. Pool B: P6. correct = index in choices. */
export interface ExItem { text: string; correct: number; why: string }
/** Written exercise (pool W): the answer is free text, marked with a grid of criteria. any: words that suggest the criterion is met
 *  (lower case, no accents); the platform proposes a mark from them and the professor confirms it. */
export interface ExCriterion { label: string; ideas: string; any: string[] }
export type ExPool = 'A' | 'B' | 'W';
export interface ExBank { id: string; kind: 'exercise'; pool: ExPool; part: number; title: string; scenario: string; choices: string[]; items: ExItem[]; criteria?: ExCriterion[]; fr?: { title: string; scenario: string; choices: string[]; items: { text: string; why: string }[]; criteria?: { label: string; ideas: string }[] } }
/** An exercise as the participant receives it: no correct answers. order[k] = bank index of the choice shown at position k. */
export interface PaperX { id: string; pool: ExPool; part: number; title: string; scenario: string; choices: string[]; items: string[]; fr?: { title: string; scenario: string; choices: string[]; items: string[] }; order?: number[] }
export const EX_POOLS: ExPool[] = ['A', 'B', 'W'];
/** Which pools a final paper draws: 'AB' = two drop-down exercises, 'AW' = one drop-down (P1, P4, P5) + one written (P6). */
export type ExMode = 'AB' | 'AW';
export const poolsOf = (s?: ExamSettings): ExPool[] => (s?.exMode === 'AW' ? ['A', 'W'] : ['A', 'B']);
/** Key of a written answer in attempts.answers. */
export const writtenKey = (xid: string) => `${xid}_text`;
const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Proposed points per criterion (1 = met, 0 = not found) for a written answer. */
export const proposeCriteria = (text: string, criteria: ExCriterion[]) => { const t = norm(text ?? ''); return criteria.map((c) => (t.trim() && c.any.some((w) => t.includes(norm(w))) ? 1 : 0)); };
/** Points of the QCM, Exercise A and Exercise B when the final exam has exercises (total 20). */
export const DEFAULT_POINTS = [12, 4, 4];
/** Answer key of item i of an exercise in attempts.answers and results.details. */
export const exKey = (xid: string, i: number) => `${xid}_${i}`;
/** order: when answer options are shuffled, order[k] is the bank index of the option shown at position k (it tells nothing about the correct one). */
export interface PaperQ { id: string; part: number; stem: string; options: string[]; fr?: { stem: string; options: string[] }; order?: number[] }
/** attempt: which attempt this paper is for (1 = papers/{uid}__{examId}, n > 1 = papers/{uid}__{examId}__{n}). */
/** extra: minutes the professor added (or removed, if negative) after the start; already included in minutes. */
/** chosen: the professor picked the questions of this paper (not a random draw); own: picked for this participant only. */
export interface Paper { id: string; uid: string; examId: ExamId; questions: PaperQ[]; minutes: number; attempt?: number; exercises?: PaperX[]; points?: number[]; extra?: number; chosen?: boolean; own?: boolean; pausedMin?: number; pausedAt?: Timestamp }
/** n: attempt number (missing = 1). */
export interface Attempt { id: string; uid: string; examId: ExamId; answers: Record<string, number | string>; status: 'started' | 'submitted'; startedAt?: Timestamp; submittedAt?: Timestamp; n?: number }
/** ex: the exercise id, for exercise items (id = exKey(ex, i)). */
export interface ResultDetail { id: string; mine: number; correct: number; why: string; whyFr?: string; source: string; ex?: string }
/** One section of a QCM + exercises paper: id 'qcm' or the exercise id. */
/** Written parts: marks[] per criterion (proposed until the professor reviews), pending until then. */
export interface ResultPart { id: string; correct: number; total: number; points: number; score: number; written?: boolean; text?: string; marks?: number[]; proposed?: number[]; pending?: boolean; crit?: { label: string; ideas: string; fr?: { label: string; ideas: string } }[] }
/** Optional compensation decided by the professor (for example with the activities): the final mark becomes score, the exam mark stays in Result.score. */
export interface Comp { score: number; exam: number; act?: number | null; note?: string; at?: Timestamp }
export interface Result { comp?: Comp; id: string; uid: string; examId: ExamId; score: number; correct: number; total: number; details: ResultDetail[]; released: boolean; passed: boolean; passMark?: number; n?: number; parts?: ResultPart[]; pending?: boolean }
/** Settings the professor changes in the console. Missing values fall back to the course defaults. */
export interface ExamSettings {
  perPart?: number[]; minutes?: number; passMark?: number; maxAttempts?: number;
  opensAt?: Timestamp; closesAt?: Timestamp; resultsAt?: Timestamp; resultsDone?: Timestamp;
  shuffleQuestions?: boolean; shuffleOptions?: boolean;
  /** Participants who did not pass start their next attempt themselves, up to maxAttempts. */
  selfRetake?: boolean;
  /** Final exam: add one exercise from pool A and one from pool B after the QCM. points = [QCM, A, B]. */
  exercises?: boolean; points?: number[]; exMode?: ExMode;
  /** 'chosen': papers use the questions (and exercises) the professor picked, kept in bank/zz-pick; otherwise random draw. */
  pick?: 'random' | 'chosen';
  /** Number of chosen questions (count only, shown on the participant card; the list stays professor only). */
  pickN?: number;
}
/** enabled: the diagnostic test is optional; off unless the professor switches it on (older settings: on when it was opened or scheduled). */
export const diagEnabled = (c?: ExamCfg | null) => diagOf(c)?.enabled ?? (!!diagOf(c)?.open || !!diagOf(c)?.opensAt);
/** paused: the professor paused the exam at pausedAt; nobody can save and the time is given back on resume. */
export interface ExamState extends ExamSettings { enabled?: boolean; open?: boolean; paused?: boolean; pausedAt?: Timestamp; openedAt?: Timestamp; releasedAt?: Timestamp; course?: string }
/** config/exam (CDO) or config/exam.<space>: settings per exam id of that space. */
export type ExamCfg = Partial<Record<string, ExamState>>;
/** Final exam and diagnostic settings of the space in use. */
export const finalOf = (c?: ExamCfg | null) => c?.[xid('final')];
export const diagOf = (c?: ExamCfg | null) => c?.[xid('diagnostic')];
export interface ExamHistory { id: string; uid: string; examId: ExamId; attempt?: Attempt; result?: Result; by: string; at?: Timestamp }
export interface Certificate { id: string; uid: string; name: string; course: string; date: string; issuedAt?: Timestamp }
export interface ActivityKey { url?: string; items?: Record<string, L10n>; notes?: L10n }

/** The 10 diagnostic test questions, in paper order (from the instructor QCM document). Not graded. */
export const DIAGNOSTIC_IDS = ['P1-01', 'P1-02', 'P1-15', 'P2-01', 'P3-01', 'P4-03', 'P5-09', 'P5-10', 'P6-04', 'P6-18'];
export const DIAGNOSTIC_MINUTES = 15;
/** Questions per Part in a final paper (instructor blueprint). The executive paper uses Core questions only. */
export const BLUEPRINT: Record<string, number[]> = { 'cdo-5day': [7, 4, 6, 4, 6, 9, 4], 'cdo-exec': [4, 2, 2, 2, 3, 5, 2], fund: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2] };
/** Number of Parts (CDO) or modules (other courses) whose questions make up a paper. */
export const partsOf = (course = defCourse()) => courseById(course)?.moduleIds.length ?? 7;

export const minutesOf = (examId: ExamId, course = defCourse(), s?: ExamSettings) => s?.minutes ?? (examKind(examId) === 'diagnostic' ? DIAGNOSTIC_MINUTES : courseById(course)?.exam.minutes ?? 60);
export const passMarkOf = (course = defCourse(), s?: ExamSettings) => s?.passMark ?? courseById(course)?.exam.passMark ?? 10;
export const perPartOf = (course = defCourse(), s?: ExamSettings) => s?.perPart?.length === partsOf(course) ? s.perPart : BLUEPRINT[course] ?? Array.from({ length: partsOf(course) }, () => 2);
export const maxAttemptsOf = (s?: ExamSettings) => s?.maxAttempts ?? 1;
export const pointsOf = (s?: ExamSettings) => (s?.points?.length === 3 ? s.points : DEFAULT_POINTS);
/** The paper document of attempt n of one exam (attempt 1 keeps the original id). */
export const paperId = (id: string, n = 1) => (n > 1 ? `${id}__${n}` : id);
export const paperOf = (papers: Paper[], id: string, n = 1) => papers.find((p) => p.id === paperId(id, n));
/** Same test as the rules: participants can start the exam (manual opening or opening date passed, closing date not passed). */
export function canStart(c: ExamState | undefined, now = Date.now()) {
  const until = c?.closesAt?.toMillis();
  return !(until && now >= until) && isRunning(c, now);
}
/** Participants already in the exam can keep answering until their time limit, even after the closing date. */
export const isRunning = (c: ExamState | undefined, now = Date.now()) => !!c?.open || (!!c?.opensAt && now >= c.opensAt.toMillis());
/** Questions available per Part for a final paper (the diagnostic questions are never drawn). */
export const poolPerPart = (bank: BankQ[], course: string) => Array.from({ length: partsOf(course) }, (_, i) => i + 1).map((p) => bank.filter((q) => q.part === p && !DIAGNOSTIC_IDS.includes(q.id) && (course === 'cdo-exec' ? q.tag === 'core' : true)).length);


/** Shares n questions across the Parts in proportion to the blueprint (largest remainder), never more than a Part's pool. */
export function spread(n: number, base: number[], pools: number[]) {
  const max = pools.reduce((a, b) => a + b, 0);
  const want = Math.max(0, Math.min(max, Math.round(n)));
  const sum = base.reduce((a, b) => a + b, 0) || 1;
  const raw = base.map((b) => (b / sum) * want);
  const out = raw.map((x, i) => Math.min(pools[i] ?? 0, Math.floor(x)));
  let left = want - out.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  while (left > 0) { let moved = false; for (const i of [...order, ...order.map((_, k) => k)]) { if (left > 0 && out[i] < (pools[i] ?? 0)) { out[i]++; left--; moved = true; } } if (!moved) break; }
  return out;
}

function useLive<T>(make: () => ReturnType<typeof query> | null, deps: unknown[]): T[] {
  const [v, setV] = useState<T[]>([]);
  useEffect(() => {
    const q = make();
    if (!q) { setV([]); return; }
    return onSnapshot(q, (s) => setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T)), () => setV([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return v;
}

/** One document, live; undefined while loading, null when missing or not allowed. */
export function useOne<T>(path: string | null, retrigger?: unknown): T | null | undefined {
  const [v, setV] = useState<T | null | undefined>(undefined);
  useEffect(() => {
    if (!path) { setV(null); return; }
    setV(undefined);
    return onSnapshot(doc(db, path), (s) => setV(s.exists() ? ({ id: s.id, ...(s.data() as object) } as T) : null), () => setV(null));
  }, [path, retrigger]);
  return v;
}

/** Participant: my own documents in a collection. Professor (all = true): every document. */
export function useMine<T,>(coll: string, uid: string | null, all: boolean, extra?: [string, unknown]): T[] {
  const v = useLive<T>(() => !uid ? null : all ? query(collection(db, coll)) : extra ? query(collection(db, coll), where('uid', '==', uid), where(extra[0], '==', extra[1])) : query(collection(db, coll), where('uid', '==', uid)), [coll, uid, all, extra?.[0], extra?.[1]]);
  // Only the records of the course space in use: exams by their exam id, certificates by their course.
  return useMemo(() => v.filter((x) => { const o = x as { examId?: string; course?: string };
    return o.examId !== undefined ? spaceOfId(o.examId) === space() : o.course !== undefined ? spaceOf(o.course) === space() : true; }), [v]);
}

const isEx = (x: { kind?: string }) => x.kind === 'exercise';
/** bank/ holds the QCM questions and the exercises (kind 'exercise'); both are professor only. */
function useBankAll(enabled: boolean) {
  const all = useLive<BankQ & ExBank>(() => enabled ? query(collection(db, 'bank')) : null, [enabled]);
  return useMemo(() => { const mine = all.filter((x) => inBank(x.id)); return { qcm: mine.filter((x) => !(x as { kind?: string }).kind) as BankQ[], ex: mine.filter(isEx) as ExBank[] }; }, [all]);
}
/** Participants the professor blocked from an exam, kept in bank/zz-access (professor only, like the bank: participants cannot read
 *  who is blocked). A blocked participant has no paper, so the rules stop them from starting. */
export const ACCESS_DOC = 'zz-access';
export type ExamAccess = Record<string, string[] | string | undefined>;
export const useExamAccess = (enabled = true) => useOne<ExamAccess & { id: string }>(enabled ? `bank/${bankDoc(ACCESS_DOC)}` : null);
/** Block: the participant's papers (attempt 1 and retakes) are removed and they are listed as blocked. Only before they start. */
export async function blockExam(uid: string, examId: ExamId, blocked: string[]) {
  const batch = writeBatch(db);
  for (let n = 1; n <= 5; n++) batch.delete(doc(db, 'papers', paperId(`${uid}__${examId}`, n)));
  batch.set(doc(db, 'bank', bankDoc(ACCESS_DOC)), { kind: 'access', [examId]: [...new Set([...blocked, uid])] }, { merge: true });
  await logged(batch.commit(), 'exam block participant', { uid, details: examId });
}
/** Block many at once (participants who have not started): their papers are removed and they are listed as blocked. */
export async function blockMany(uids: string[], examId: ExamId, blocked: string[]) {
  for (let i = 0; i < uids.length; i += 80) {
    const batch = writeBatch(db);
    for (const uid of uids.slice(i, i + 80)) for (let n = 1; n <= 5; n++) batch.delete(doc(db, 'papers', paperId(`${uid}__${examId}`, n)));
    await batch.commit();
  }
  await logged(setDoc(doc(db, 'bank', bankDoc(ACCESS_DOC)), { kind: 'access', [examId]: [...new Set([...blocked, ...uids])] }, { merge: true }), 'exam block all', { details: `${examId} · ${uids.length}` });
  return uids.length;
}
/** Allow again: removed from the blocked list (the caller prepares their paper). */
export const allowExam = (uid: string, examId: ExamId, blocked: string[]) =>
  logged(setDoc(doc(db, 'bank', bankDoc(ACCESS_DOC)), { kind: 'access', [examId]: blocked.filter((u) => u !== uid) }, { merge: true }), 'exam allow participant', { uid, details: examId });
/** Questions and exercises the professor chose for an exam (bank/zz-pick, professor only). q: question ids, x: exercise ids (one per pool at most). */
export const PICK_DOC = 'zz-pick';
export interface ExamPick { q: string[]; x: string[] }
export type ExamPicks = Partial<Record<ExamId, ExamPick>>;
export const MAX_PICK = 50;
export const useExamPicks = (enabled = true) => useOne<ExamPicks & { id: string }>(enabled ? `bank/${bankDoc(PICK_DOC)}` : null);
export const saveExamPick = (examId: ExamId, pick: ExamPick) =>
  logged(setDoc(doc(db, 'bank', bankDoc(PICK_DOC)), { kind: 'pick', [examId]: pick }, { merge: true }), 'exam questions chosen', { details: `${examId} · ${pick.q.length} questions · ${pick.x.join(', ') || 'random exercises'}` });
export const pickFor = (examId: ExamId, s?: ExamSettings, picks?: ExamPicks | null) => (s?.pick === 'chosen' && picks?.[examId]?.q.length ? picks[examId] : undefined);
export const useBank = (enabled: boolean) => useBankAll(enabled).qcm;
export const useExercises = (enabled: boolean) => useBankAll(enabled).ex;

export const setExamCfg = (patch: Record<string, unknown>) => logged(setDoc(doc(db, 'config', cfgId('exam')), patch, { merge: true }), 'exam settings', { details: JSON.stringify(patch).slice(0, 300) });

const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Writes a clear value or removes the field (merge writes). */
export const orDelete = <T,>(v: T | undefined | null) => (v === undefined || v === null || (v as unknown) === '' ? deleteField() : v);

/** Draws one paper: the diagnostic questions are fixed; a final paper is random per Part, following the settings.
 *  Question order and answer order can be shuffled per participant. */
export function drawPaper(bank: BankQ[], examId: ExamId, course: string, s?: ExamSettings, chosen?: string[]): PaperQ[] {
  const strip = (q: BankQ): PaperQ => {
    const order = s?.shuffleOptions ? shuffle(q.options.map((_, k) => k)) : null;
    const re = (xs: string[]) => (order ? order.map((k) => xs[k]) : xs);
    return { id: q.id, part: q.part, stem: q.stem, options: re(q.options), ...(q.fr ? { fr: { stem: q.fr.stem, options: re(q.fr.options) } } : {}), ...(order ? { order } : {}) };
  };
  let picked: BankQ[];
  if (chosen?.length) picked = bank.filter((q) => chosen.includes(q.id)).sort((a, b) => a.part - b.part || a.id.localeCompare(b.id));
  else if (examKind(examId) === 'diagnostic') picked = DIAGNOSTIC_IDS.map((id) => bank.find((q) => q.id === id)).filter((q): q is BankQ => !!q);
  else {
    const pool = bank.filter((q) => !DIAGNOSTIC_IDS.includes(q.id) && (course === 'cdo-exec' ? q.tag === 'core' : true));
    picked = perPartOf(course, s).flatMap((n, i) => shuffle(pool.filter((q) => q.part === i + 1)).slice(0, n).sort((a, b) => a.id.localeCompare(b.id)));
  }
  // A paper with questions the professor chose keeps their order (by Part), so every copy shows the same questions in the same place.
  return (s?.shuffleQuestions && !chosen?.length ? shuffle(picked) : picked).map(strip);
}

/** One exercise per pool, drawn at random; choices shuffled when answer order is shuffled. Items keep their order. */
export function drawExercises(exs: ExBank[], s?: ExamSettings, chosen?: string[]): PaperX[] {
  return poolsOf(s).flatMap((pool): PaperX[] => {
    const x = exs.find((e) => e.pool === pool && chosen?.includes(e.id)) ?? shuffle(exs.filter((e) => e.pool === pool))[0];
    if (!x) return [];
    if (pool === 'W') return [{ id: x.id, pool, part: x.part, title: x.title, scenario: x.scenario, choices: [], items: [], ...(x.fr ? { fr: { title: x.fr.title, scenario: x.fr.scenario, choices: [], items: [] } } : {}) }];
    const order = s?.shuffleOptions ? shuffle(x.choices.map((_, k) => k)) : null;
    const re = (xs: string[]) => (order ? order.map((k) => xs[k]) : xs);
    return [{ id: x.id, pool, part: x.part, title: x.title, scenario: x.scenario, choices: re(x.choices), items: x.items.map((i) => i.text),
      ...(x.fr ? { fr: { title: x.fr.title, scenario: x.fr.scenario, choices: re(x.fr.choices), items: x.fr.items.map((i) => i.text) } } : {}), ...(order ? { order } : {}) }];
  });
}
/** Exercises and points to add to a final paper, when the settings ask for them. */
const exPart = (examId: ExamId, exs: ExBank[] | undefined, s?: ExamSettings, chosen?: string[]) =>
  isFinal(examId) && s?.exercises && exs?.length ? { exercises: drawExercises(exs, s, chosen), points: pointsOf(s) } : {};
/** One paper's content: chosen questions/exercises when given, otherwise a random draw. */
const paperBody = (bank: BankQ[], examId: ExamId, course: string, s?: ExamSettings, exs?: ExBank[], pick?: ExamPick) =>
  ({ questions: drawPaper(bank, examId, course, s, pick?.q), ...exPart(examId, exs, s, pick?.x), ...(pick ? { chosen: true } : {}) });

/** Writes a paper for each participant who has none yet. Returns how many were created. */
export async function preparePapers(bank: BankQ[], uids: string[], existing: Set<string>, examId: ExamId, course: string, s?: ExamSettings, exs?: ExBank[], picks?: ExamPicks | null) {
  const todo = uids.filter((u) => !existing.has(`${u}__${examId}`));
  const pick = pickFor(examId, s, picks);
  for (let i = 0; i < todo.length; i += 400) {
    const batch = writeBatch(db);
    for (const uid of todo.slice(i, i + 400)) batch.set(doc(db, 'papers', `${uid}__${examId}`), { uid, examId, attempt: 1, ...paperBody(bank, examId, course, s, exs, pick), minutes: minutesOf(examId, course, s), createdAt: serverTimestamp() });
    await batch.commit();
  }
  return todo.length;
}

/** Writes (or rewrites) the first paper of these participants. pick: chosen questions; none = random draw.
 *  Only for participants who have not started (the caller checks): their old paper is replaced. */
export async function rewritePapers(bank: BankQ[], uids: string[], examId: ExamId, course: string, s?: ExamSettings, exs?: ExBank[], pick?: ExamPick, own = false) {
  for (let i = 0; i < uids.length; i += 400) {
    const batch = writeBatch(db);
    for (const uid of uids.slice(i, i + 400)) batch.set(doc(db, 'papers', `${uid}__${examId}`), { uid, examId, attempt: 1, ...paperBody(bank, examId, course, s, exs, pick), ...(own ? { own: true } : {}), minutes: minutesOf(examId, course, s), createdAt: serverTimestamp() });
    await batch.commit();
  }
  if (uids.length) await logged(Promise.resolve(), 'exam papers rewritten', { details: `${examId} · ${uids.length} · ${pick ? `${pick.q.length} chosen questions` : 'random'}`, ...(uids.length === 1 ? { uid: uids[0] } : {}) });
  return uids.length;
}

/** Papers for attempts 2 … maxAttempts of the final exam (drawn now, each different), so participants can retake by themselves. */
export function missingRetakePapers(uids: string[], existing: Set<string>, s?: ExamSettings) {
  const out: { uid: string; n: number }[] = [];
  for (const uid of uids) for (let n = 2; n <= maxAttemptsOf(s); n++) if (!existing.has(paperId(`${uid}__${xid('final')}`, n))) out.push({ uid, n });
  return out;
}
export async function prepareRetakePapers(bank: BankQ[], todo: { uid: string; n: number }[], course: string, s?: ExamSettings, exs?: ExBank[], picks?: ExamPicks | null) {
  const fx = xid('final');
  const pick = pickFor(fx, s, picks);
  for (let i = 0; i < todo.length; i += 400) {
    const batch = writeBatch(db);
    for (const { uid, n } of todo.slice(i, i + 400)) batch.set(doc(db, 'papers', paperId(`${uid}__${fx}`, n)), { uid, examId: fx, attempt: n, ...paperBody(bank, fx, course, s, exs, pick), minutes: minutesOf(fx, course, s), createdAt: serverTimestamp() });
    await batch.commit();
  }
  return todo.length;
}

const stripId = <T extends { id: string }>(x: T) => { const { id: _id, ...rest } = x; void _id; return rest; };

/** Participant: after a released result that did not pass, start the next attempt (the rules check every condition).
 *  The previous attempt and result are copied to examHistory, the result is removed and the attempt starts again. */
export async function selfRetake(a: Attempt, r: Result) {
  const n = a.n ?? 1;
  const batch = writeBatch(db);
  batch.set(doc(db, 'examHistory', `${a.id}__a${n}`), { uid: a.uid, examId: a.examId, by: 'participant', at: serverTimestamp(), attempt: stripId(a), result: stripId(r) });
  batch.delete(doc(db, 'results', a.id));
  batch.set(doc(db, 'attempts', a.id), { uid: a.uid, examId: a.examId, answers: {}, status: 'started', startedAt: serverTimestamp(), updatedAt: serverTimestamp(), n: n + 1 });
  await batch.commit();
  void notifyProf(a.uid, 'retake', { en: `started attempt ${n + 1} of the ${isFinal(a.examId) ? 'final exam' : 'diagnostic'}`, fr: `a commencé la tentative ${n + 1} ${isFinal(a.examId) ? 'de l’examen final' : 'du diagnostic'}` }, '/admin/exams');
}

export const startAttempt = (uid: string, examId: ExamId) =>
  setDoc(doc(db, 'attempts', `${uid}__${examId}`), { uid, examId, answers: {}, status: 'started', startedAt: serverTimestamp(), updatedAt: serverTimestamp() });
export const saveAnswer = (uid: string, examId: ExamId, qid: string, v: number | string) =>
  // A field path, not a dotted string: question ids of other courses contain a dot (fund.M1-01).
  updateDoc(doc(db, 'attempts', `${uid}__${examId}`), new FieldPath('answers', qid), v, 'updatedAt', serverTimestamp());
export const submitAttempt = (uid: string, examId: ExamId) =>
  updateDoc(doc(db, 'attempts', `${uid}__${examId}`), { status: 'submitted', submittedAt: serverTimestamp(), updatedAt: serverTimestamp() });

/** A new attempt for one participant: the attempt and result are copied to examHistory, then the attempt,
 *  the result and the paper are removed, so a fresh paper is drawn. */
export async function resetAttempt(id: string, by: string, attempt?: Attempt, result?: Result) {
  const [uid, examId] = id.split('__');
  const batch = writeBatch(db);
  if (attempt || result) {
    const strip = <T extends { id: string }>(x?: T) => { if (!x) return undefined; const { id: _id, ...rest } = x; void _id; return rest; };
    batch.set(doc(db, 'examHistory', `${id}__${Date.now()}`), { uid, examId, by, at: serverTimestamp(), ...(attempt ? { attempt: strip(attempt) } : {}), ...(result ? { result: strip(result) } : {}) });
  }
  ['attempts', 'results', 'papers'].forEach((c) => batch.delete(doc(db, c, id)));
  // Retake papers are drawn again too, so a new series never reuses questions already seen.
  for (let n = 2; n <= 5; n++) batch.delete(doc(db, 'papers', paperId(id, n)));
  await logged(batch.commit(), 'exam new attempt', { uid, details: examId });
  void notify(uid, 'exam-reset', isFinal(examId) ? { en: 'You can take the final exam again', fr: 'Vous pouvez repasser l’examen final' } : { en: 'You can take the diagnostic again', fr: 'Vous pouvez repasser le diagnostic' }, { to: '/exam' });
}

/** Marks every finished attempt (submitted, or time is up) against the bank. Results stay hidden until released. */
/** One finished attempt marked against the private key, without saving anything (used to save a result and to show a proposed mark).
 *  existing: results already saved, so that a written mark the professor confirmed is kept. */
export function computeResult(bank: BankQ[], exs: ExBank[], p: Paper, a: Attempt, pass: number, existing: Result[] = []) {
  const key = new Map(bank.map((q) => [q.id, q]));
  const xkey = new Map(exs.map((x) => [x.id, x]));
  // Answers are kept in paper order: with shuffled options, the correct position is where the bank's correct option was placed.
  const num = (k: string) => { const v = a.answers?.[k]; return typeof v === 'number' ? v : -1; };
  const details: ResultDetail[] = p.questions.map((q) => { const k = key.get(q.id); const c = k ? (q.order ? q.order.indexOf(k.correct) : k.correct) : -1; return { id: q.id, mine: num(q.id), correct: c, why: k?.why ?? '', ...(k?.fr ? { whyFr: k.fr.why } : {}), source: k?.source ?? '' }; });
  const ok = (ds: ResultDetail[]) => ds.filter((d) => d.mine === d.correct).length;
  let score = Math.round((ok(details) / Math.max(1, details.length)) * 200) / 10;
  let parts: ResultPart[] | null = null;
  const old = existing.find((r) => r.id === a.id && (r.n ?? 1) === (a.n ?? 1));
  if (p.exercises?.length) {
    // QCM + exercises: each section is worth its own points (paper.points = [QCM, A, B]); one item = points / items.
    const pts = p.points?.length === 3 ? p.points : DEFAULT_POINTS;
    const xs = p.exercises.map((x) => { const k = xkey.get(x.id); return x.items.map((_, i): ResultDetail => {
      const c = k ? (x.order ? x.order.indexOf(k.items[i].correct) : k.items[i].correct) : -1;
      return { id: exKey(x.id, i), ex: x.id, mine: num(exKey(x.id, i)), correct: c, why: k?.items[i].why ?? '', ...(k?.fr ? { whyFr: k.fr.items[i]?.why } : {}), source: k ? `P${k.part}` : '' }; }); });
    const sec = (id: string, ds: ResultDetail[], points: number): ResultPart => ({ id, correct: ok(ds), total: ds.length, points, score: Math.round((ok(ds) / Math.max(1, ds.length)) * points * 100) / 100 });
    parts = [sec('qcm', details, pts[0]), ...p.exercises.map((x, k): ResultPart => {
      if (x.pool !== 'W') return sec(x.id, xs[k], pts[k + 1] ?? 0);
      // Written answer: a proposed mark from the grid, final once the professor reviews it.
      const kx = xkey.get(x.id);
      const crit = kx?.criteria ?? [];
      const text = String(a.answers?.[writtenKey(x.id)] ?? '');
      const prop = proposeCriteria(text, crit);
      // Marking again keeps a written mark the professor already confirmed (same attempt).
      const was = old?.parts?.find((y) => y.id === x.id && y.written && !y.pending);
      const marks = was?.marks ?? prop;
      return { ...writtenScore(marks, crit.length, pts[k + 1] ?? 0), id: x.id, written: true, text, marks, proposed: prop, pending: !was,
        crit: crit.map((c, i) => ({ label: c.label, ideas: c.ideas, ...(kx?.fr?.criteria?.[i] ? { fr: kx.fr.criteria[i] } : {}) })) };
    })];
    details.push(...xs.flat());
    score = Math.round(parts.reduce((t, x) => t + x.score, 0) * 100) / 100;
  }
  const pending = !!parts?.some((x) => x.pending);
  return { uid: a.uid, examId: a.examId, score, correct: ok(details), total: details.length, details, parts, pending, passed: !pending && score >= pass, passMark: pass, n: a.n ?? 1, old };
}

/** The mark that counts: the exam mark, or the compensated mark when the professor gave one (never lower than the exam mark). */
export const finalMark = (r?: Result | null) => (r ? (r.comp ? Math.max(r.score, r.comp.score) : r.score) : undefined);
/** Professor: compensate (score = new final mark) or remove the compensation (score = null). The exam answers and mark are not changed. */
export async function compensate(r: Result, score: number | null, pass: number, act: number | null, note = '') {
  const ref = doc(db, 'results', r.id);
  if (score === null) {
    await logged(updateDoc(ref, { comp: deleteField(), passed: !r.pending && r.score >= pass }), 'exam compensation removed', { uid: r.uid, details: r.examId });
    if (r.released && r.comp) void notify(r.uid, 'grade', { en: `Your final exam mark is ${r.score}/20`, fr: `Votre note de l’examen final est ${r.score}/20` }, { to: '/results' });
    return;
  }
  const s = Math.round(Math.min(20, Math.max(r.score, score)) * 100) / 100;
  await logged(updateDoc(ref, { comp: { score: s, exam: r.score, act, ...(note.trim() ? { note: note.trim().slice(0, 500) } : {}), at: serverTimestamp() }, passed: !r.pending && s >= pass }), 'exam compensation', { uid: r.uid, details: `${r.examId} · ${r.score} -> ${s}/20` });
  if (r.released) void notify(r.uid, 'grade', { en: `Your final mark is now ${s}/20 (exam compensated with your activities)`, fr: `Votre note finale est maintenant ${s}/20 (examen compensé par vos activités)` }, { to: '/results' });
}

/** Deadline of an attempt in ms (paper minutes, including any extra time the professor gave). */
export const deadlineOf = (a?: Attempt | null, p?: Paper | null) => (a?.startedAt && p ? a.startedAt.toMillis() + p.minutes * 60000 : 0);

export async function markAll(bank: BankQ[], attempts: Attempt[], papers: Paper[], examId: ExamId, course: string, s?: ExamSettings, release = false, now = Date.now(), exs: ExBank[] = [], existing: Result[] = []) {
  const pass = passMarkOf(course, s);
  let n = 0;
  const batch = writeBatch(db);
  for (const a of attempts.filter((x) => x.examId === examId)) {
    const p = paperOf(papers, a.id, a.n ?? 1);
    if (!p) continue;
    // While the exam is paused, time-up does not count: those participants get their time back on resume.
    const ended = a.status === 'submitted' || (!(s as ExamState | undefined)?.paused && !p.pausedAt && a.startedAt && now > deadlineOf(a, p));
    if (!ended) continue;
    const { old, parts, ...r } = computeResult(bank, exs, p, a, pass, existing);
    // A result already released stays released when it is marked again; the participant sees the new mark.
    if (old?.released && old.score !== r.score) void notify(a.uid, 'grade', { en: `Your ${isFinal(examId) ? 'final exam' : 'diagnostic'} mark was updated: ${r.score}/20`, fr: `Votre note ${isFinal(examId) ? 'de l’examen final' : 'du diagnostic'} a été mise à jour : ${r.score}/20` }, { to: '/results' });
    batch.set(doc(db, 'results', a.id), { ...r, examId, ...(parts ? { parts } : { parts: deleteField() }), released: (!!old?.released || release) && !r.pending, passed: !r.pending && Math.max(r.score, old?.comp?.score ?? 0) >= pass, markedAt: serverTimestamp() }, { merge: true });
    n++;
  }
  // A result with a written part waiting for review is never released automatically.
  if (release && n) batch.set(doc(db, 'config', cfgId('exam')), { [examId]: { releasedAt: serverTimestamp() } }, { merge: true });
  if (n) await batch.commit();
  return n;
}

/** Professor: more (or less) time for one running attempt. Changes the minutes of that participant's paper only;
 *  the rules and the participant's timer read the deadline from it. Never ends the exam before now + 1 minute. */
export async function addTime(a: Attempt, p: Paper, delta: number, now = Date.now()) {
  if (!a.startedAt || !delta) return p.minutes;
  const used = Math.ceil((now - a.startedAt.toMillis()) / 60000);
  const minutes = Math.min(600, Math.max(p.minutes + delta, used + 1));
  const extra = (p.extra ?? 0) + (minutes - p.minutes);
  await logged(updateDoc(doc(db, 'papers', p.id), { minutes, extra }), 'exam extra time', { uid: a.uid, details: `${a.examId} · ${delta > 0 ? '+' : ''}${minutes - p.minutes} min · now ${minutes} min` });
  const d = minutes - p.minutes;
  if (d) void notify(a.uid, 'exam-reset', d > 0 ? { en: `The professor gave you ${d} more minutes for the exam`, fr: `Le professeur vous a donné ${d} minutes de plus pour l’examen` } : { en: `Your exam time was reduced by ${-d} minutes`, fr: `Le temps de votre examen a été réduit de ${-d} minutes` }, { to: '/exam' });
  return minutes;
}

/** Pause: closes the exam (nobody can start or save) and notes the time, so resume can give the time back. */
export const pauseExam = (examId: ExamId) =>
  logged(setDoc(doc(db, 'config', cfgId('exam')), { [examId]: { open: false, paused: true, pausedAt: serverTimestamp() } }, { merge: true }), 'exam paused', { details: examId });
/** Resume: every attempt still running when the pause began gets the paused minutes back, then the exam opens again. */
export async function resumeExam(examId: ExamId, st: ExamState | undefined, attempts: Attempt[], papers: Paper[], now = Date.now()) {
  const at = st?.pausedAt?.toMillis() ?? now;
  const add = Math.max(1, Math.ceil((now - at) / 60000));
  const batch = writeBatch(db);
  let n = 0;
  for (const a of attempts.filter((x) => x.examId === examId && x.status === 'started' && x.startedAt && x.startedAt.toMillis() < at)) {
    const p = paperOf(papers, a.id, a.n ?? 1);
    if (!p || p.pausedAt || deadlineOf(a, p) <= at) continue;
    batch.update(doc(db, 'papers', p.id), { minutes: Math.min(600, p.minutes + add), pausedMin: (p.pausedMin ?? 0) + add });
    n++;
  }
  batch.set(doc(db, 'config', cfgId('exam')), { [examId]: { open: true, paused: deleteField(), pausedAt: deleteField() } }, { merge: true });
  await logged(batch.commit(), 'exam resumed', { details: `${examId} · ${add} min given back to ${n}` });
  return n;
}
/** Pause one participant: their screen shows the pause and the time stops (given back on resume). */
export const pauseOne = (a: Attempt, p: Paper) =>
  logged(updateDoc(doc(db, 'papers', p.id), { pausedAt: serverTimestamp() }), 'exam paused for one participant', { uid: a.uid, details: a.examId });
export async function resumeOne(a: Attempt, p: Paper, now = Date.now()) {
  const add = Math.max(1, Math.ceil((now - (p.pausedAt?.toMillis() ?? now)) / 60000));
  await logged(updateDoc(doc(db, 'papers', p.id), { minutes: Math.min(600, p.minutes + add), pausedMin: (p.pausedMin ?? 0) + add, pausedAt: deleteField() }), 'exam resumed for one participant', { uid: a.uid, details: `${a.examId} · ${add} min given back` });
  return add;
}
/** Start again. same: the participant keeps the questions of the paper they had (same order); otherwise the paper is removed
 *  and a new one is prepared (random, or the professor's choice). The old attempt and result are kept in examHistory. */
export async function restartAttempt(id: string, by: string, attempt: Attempt | undefined, result: Result | undefined, papers: Paper[], same: boolean) {
  const keep = same ? paperOf(papers, id, attempt?.n ?? 1) : undefined;
  await resetAttempt(id, by, attempt, result);
  if (keep) {
    const { id: _id, extra, pausedMin, pausedAt: _pa, ...rest } = keep; void _pa; void _id;
    await setDoc(doc(db, 'papers', id), { ...rest, attempt: 1, minutes: Math.max(5, keep.minutes - (extra ?? 0) - (pausedMin ?? 0)), createdAt: serverTimestamp() });
  }
}

/** Score of a written part from its criterion marks (each criterion = points / number of criteria). */
export function writtenScore(marks: number[], n: number, points: number) {
  const got = marks.reduce((t, m) => t + m, 0);
  return { correct: got, total: n, points, score: Math.round((got / Math.max(1, n)) * points * 100) / 100 };
}
/** Professor: confirms (or changes) the marks of a written part; the total and pass/fail are computed again. */
export async function reviewWritten(r: Result, xid: string, marks: number[]) {
  const parts = (r.parts ?? []).map((x) => (x.id === xid ? { ...x, ...writtenScore(marks, x.total, x.points), marks, pending: false } : x));
  const score = Math.round(parts.reduce((t, x) => t + x.score, 0) * 100) / 100;
  const pending = parts.some((x) => x.pending);
  await logged(updateDoc(doc(db, 'results', r.id), { parts, score, pending, passed: !pending && score >= (r.passMark ?? 10), ...(pending ? { released: false } : {}) }), 'exam written review', { uid: r.uid, details: `${xid} · ${marks.join('')}` });
  if (r.released && r.score !== score) void notify(r.uid, 'grade', { en: `Your final exam mark was updated: ${score}/20`, fr: `Votre note de l’examen final a été mise à jour : ${score}/20` }, { to: '/results' });
}

export async function releaseResults(examId: ExamId, ids: string[], released: boolean) {
  const batch = writeBatch(db);
  ids.forEach((id) => batch.update(doc(db, 'results', id), { released }));
  // Tells open participant pages to look again for their result.
  batch.set(doc(db, 'config', cfgId('exam')), { [examId]: { releasedAt: serverTimestamp() } }, { merge: true });
  if (ids.length) await logged(batch.commit(), released ? 'release exam results' : 'withdraw exam results', { details: `${examId} · ${ids.length} result(s)` });
}

// Certificates. Numbers carry a random part so that nobody can list them by counting.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newCertNumber(year = new Date().getFullYear()) {
  const r = crypto.getRandomValues(new Uint8Array(8));
  const s = Array.from(r, (x) => ALPHABET[x % ALPHABET.length]).join('');
  return `CDO-${year}-${s.slice(0, 4)}-${s.slice(4)}`;
}
export const issueCertificate = (c: Omit<Certificate, 'id' | 'issuedAt'>) => { const n = newCertNumber();
  return logged(setDoc(doc(db, 'certificates', n), { ...c, issuedAt: serverTimestamp() }), 'issue certificate', { uid: c.uid, details: n }); };
export const revokeCertificate = (number: string) => logged(deleteDoc(doc(db, 'certificates', number)), 'revoke certificate', { details: number });
export async function lookupCertificate(number: string): Promise<Certificate | null> {
  const id = number.trim().toUpperCase();
  if (!/^CDO-\d{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(id)) return null;
  try { const s = await getDoc(doc(db, 'certificates', id)); return s.exists() ? ({ id: s.id, ...(s.data() as object) } as Certificate) : null; } catch { return null; }
}

// Import of the private instructor file (Admin → Settings): question bank and per-question corrections.
export interface ImportFile { format: 'cdo-import'; version: string; bank: BankQ[]; exercises?: ExBank[]; activityKeys: Record<string, { items: Record<string, L10n>; notes?: L10n }> }
export function checkImport(x: unknown): ImportFile {
  const f = x as ImportFile;
  if (!f || f.format !== 'cdo-import' || !Array.isArray(f.bank) || typeof f.activityKeys !== 'object') throw new Error('not a CDO import file');
  for (const q of f.bank) if (!/^(P\d|[a-z0-9-]+\.M\d{1,2})-\d\d$/.test(q.id) || q.options?.length !== 4 || !(q.correct >= 0 && q.correct <= 3)) throw new Error('bad question ' + q.id);
  for (const x of f.exercises ?? []) {
    const ok = x.pool === 'W' ? /^XW\d+$/.test(x.id) && !!x.criteria?.length && x.criteria.every((c) => Array.isArray(c.any))
      : /^X[AB]\d+$/.test(x.id) && EX_POOLS.includes(x.pool) && !!x.choices?.length && !!x.items?.length && x.items.every((i) => i.correct >= 0 && i.correct < x.choices.length);
    if (!ok) throw new Error('bad exercise ' + x.id);
  }
  return f;
}
export async function runImport(f: ImportFile) {
  const batch = writeBatch(db);
  for (const q of f.bank) batch.set(doc(db, 'bank', q.id), { part: q.part, tag: q.tag, stem: q.stem, options: q.options, correct: q.correct, why: q.why, source: q.source, ...(q.fr ? { fr: q.fr } : {}) });
  for (const x of f.exercises ?? []) batch.set(doc(db, 'bank', x.id), { kind: 'exercise', pool: x.pool, part: x.part, title: x.title, scenario: x.scenario, choices: x.choices ?? [], items: x.items ?? [], ...(x.criteria ? { criteria: x.criteria } : {}), ...(x.fr ? { fr: x.fr } : {}) });
  for (const [aid, k] of Object.entries(f.activityKeys)) batch.set(doc(db, 'keys', isExecSpace() && !aid.includes('.') ? `cdo-exec.${aid}` : aid), { items: k.items, notes: k.notes ?? { en: '' } }, { merge: true });
  await batch.commit();
  return { questions: f.bank.length, exercises: f.exercises?.length ?? 0, activities: Object.keys(f.activityKeys).length };
}
export const bankCount = async () => (await getDocs(collection(db, 'bank'))).docs.filter((d) => !d.data().kind).length;

/** Results date (professor console): once it has passed, marks every finished attempt of current participants and
 *  releases all their results, once per date. Runs when a professor page is open at or after that time. */
export async function autoRelease(examId: ExamId, st: ExamState, memberIds: string[]) {
  const course = st.course ?? defCourse();
  const get = async <T,>(c: string, byExam = true) => (await getDocs(byExam ? query(collection(db, c), where('examId', '==', examId)) : collection(db, c))).docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T);
  const [all, papers, attempts, results] = await Promise.all([get<BankQ & ExBank>('bank', false), get<Paper>('papers'), get<Attempt>('attempts'), get<Result>('results')]);
  const bank = all.filter((x) => !(x as { kind?: string }).kind) as BankQ[], exs = all.filter(isEx) as ExBank[];
  const mine = (x: { uid: string }) => memberIds.includes(x.uid);
  const toMark = attempts.filter(mine).filter((a) => !results.some((r) => r.id === a.id));
  const marked = await markAll(bank, toMark, papers, examId, course, st, true, Date.now(), exs);
  const unreleased = results.filter(mine).filter((r) => !r.released && !r.pending).map((r) => r.id);
  if (unreleased.length) await releaseResults(examId, unreleased, true);
  await setDoc(doc(db, 'config', cfgId('exam')), { [examId]: { resultsDone: st.resultsAt } }, { merge: true });
  await logged(Promise.resolve(), 'exam results date', { details: `${examId} · ${marked} marked · ${marked + unreleased.length} released` });
}

// Certificate settings (config/certificate). Certificates are optional: the professor can switch them off,
// which hides the Certificate page from participants. Certificates already issued still verify.
export interface CertCfg { enabled?: boolean; activitiesPct?: number; finalPassed?: boolean; minAttendance?: number | null; minActivityAvg?: number | null }
export const CERT_DEFAULTS: Required<Pick<CertCfg, 'enabled' | 'activitiesPct' | 'finalPassed'>> = { enabled: true, activitiesPct: 100, finalPassed: true };
export function useCertCfg(enabled = true) {
  const c = useOne<CertCfg>(enabled ? cfgPath('certificate') : null);
  return { ...CERT_DEFAULTS, ...(c ?? {}), loaded: c !== undefined };
}
export const setCertCfg = (patch: Record<string, unknown>) => logged(setDoc(doc(db, 'config', cfgId('certificate')), patch, { merge: true }), 'certificate settings', { details: JSON.stringify(patch).slice(0, 300) });

export interface CertFacts { open: number; done: number; final?: Result | null; attendance?: number | null; activityAvg?: number | null }
export interface CertReq { id: 'activities' | 'final' | 'attendance' | 'average'; ok: boolean | null; need: string; have: string; progress?: number }
/** The requirements in force and where one participant stands. ok = null: not known here (attendance, for participants). */
export function certRequirements(cfg: CertCfg, f: CertFacts): CertReq[] {
  const out: CertReq[] = [];
  const pctNeed = cfg.activitiesPct ?? 100;
  if (pctNeed > 0) {
    const need = Math.ceil((pctNeed / 100) * f.open);
    out.push({ id: 'activities', ok: f.open > 0 && f.done >= need, need: `${pctNeed}%`, have: `${f.done}/${f.open}`, progress: f.open ? Math.min(100, Math.round((f.done / Math.max(1, need)) * 100)) : 0 });
  }
  if (cfg.finalPassed ?? true) out.push({ id: 'final', ok: !!f.final?.passed, need: '', have: f.final ? `${finalMark(f.final)}/20` : '' });
  if (cfg.minAttendance) out.push({ id: 'attendance', ok: f.attendance === undefined ? null : f.attendance !== null && f.attendance >= cfg.minAttendance, need: `${cfg.minAttendance}%`, have: f.attendance === undefined || f.attendance === null ? '' : `${f.attendance}%`, progress: f.attendance ?? undefined });
  if (cfg.minActivityAvg) out.push({ id: 'average', ok: f.activityAvg !== undefined && f.activityAvg !== null && f.activityAvg >= cfg.minActivityAvg, need: `${cfg.minActivityAvg}/20`, have: f.activityAvg === null || f.activityAvg === undefined ? '' : `${f.activityAvg}/20`, progress: f.activityAvg ? Math.min(100, Math.round((f.activityAvg / cfg.minActivityAvg) * 100)) : 0 });
  return out;
}
