import { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import { logged } from './data';
import { courseById } from '../data/courses';
import type { L10n } from '../data/types';

// Exams, question bank, corrections and certificates (rules in firestore.rules).
// - bank/{qid}                 the 159 questions with the correct letter and explanation: professor only
// - config/exam                { final: { open, course }, diagnostic: { open } }
// - papers/{uid}__{examId}     the questions one participant receives, without answers (written by the professor)
// - attempts/{uid}__{examId}   the participant's answers, saved on each click, frozen when submitted or when time is up
// - results/{uid}__{examId}    score and per-question explanation, written when the professor marks; readable once released
// - certificates/{number}      issued by the professor; anyone can check one number (public verification)

export type ExamId = 'diagnostic' | 'final';
export const EXAMS: ExamId[] = ['diagnostic', 'final'];

/** fr: French text, when the question has been translated (the bank is in English). */
export interface BankQ { id: string; part: number; tag: 'core' | 'deep'; stem: string; options: string[]; correct: number; why: string; source: string; fr?: { stem: string; options: string[]; why: string } }
export interface PaperQ { id: string; part: number; stem: string; options: string[]; fr?: { stem: string; options: string[] } }
export interface Paper { id: string; uid: string; examId: ExamId; questions: PaperQ[]; minutes: number }
export interface Attempt { id: string; uid: string; examId: ExamId; answers: Record<string, number>; status: 'started' | 'submitted'; startedAt?: Timestamp; submittedAt?: Timestamp }
export interface ResultDetail { id: string; mine: number; correct: number; why: string; whyFr?: string; source: string }
export interface Result { id: string; uid: string; examId: ExamId; score: number; correct: number; total: number; details: ResultDetail[]; released: boolean; passed: boolean }
export interface ExamCfg { diagnostic?: { open?: boolean; releasedAt?: Timestamp }; final?: { open?: boolean; course?: string; releasedAt?: Timestamp } }
export interface Certificate { id: string; uid: string; name: string; course: string; date: string; issuedAt?: Timestamp }
export interface ActivityKey { url?: string; items?: Record<string, L10n>; notes?: L10n }

/** The 10 Monday diagnostic questions, in paper order (from the instructor QCM document). Not graded. */
export const DIAGNOSTIC_IDS = ['P1-01', 'P1-02', 'P1-15', 'P2-01', 'P3-01', 'P4-03', 'P5-09', 'P5-10', 'P6-04', 'P6-18'];
export const DIAGNOSTIC_MINUTES = 15;
/** Questions per Part in a final paper (instructor blueprint). The executive paper uses Core questions only. */
export const BLUEPRINT: Record<string, number[]> = { 'cdo-5day': [7, 4, 6, 4, 6, 9, 4], 'cdo-exec': [4, 2, 2, 2, 3, 5, 2] };

export const minutesOf = (examId: ExamId, course = 'cdo-5day') => examId === 'diagnostic' ? DIAGNOSTIC_MINUTES : courseById(course)?.exam.minutes ?? 60;
export const passMarkOf = (course = 'cdo-5day') => courseById(course)?.exam.passMark ?? 10;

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
export const useMine = <T,>(coll: string, uid: string | null, all: boolean, extra?: [string, unknown]) =>
  useLive<T>(() => !uid ? null : all ? query(collection(db, coll)) : extra ? query(collection(db, coll), where('uid', '==', uid), where(extra[0], '==', extra[1])) : query(collection(db, coll), where('uid', '==', uid)), [coll, uid, all, extra?.[0], extra?.[1]]);

export const useBank = (enabled: boolean) => useLive<BankQ>(() => enabled ? query(collection(db, 'bank')) : null, [enabled]);

export const setExamCfg = (patch: ExamCfg) => logged(setDoc(doc(db, 'config', 'exam'), patch, { merge: true }), 'exam settings', { details: JSON.stringify(patch).slice(0, 300) });

const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Draws one paper: the diagnostic is fixed; a final paper is random per Part, following the blueprint. */
export function drawPaper(bank: BankQ[], examId: ExamId, course: string): PaperQ[] {
  const strip = (q: BankQ): PaperQ => ({ id: q.id, part: q.part, stem: q.stem, options: q.options, ...(q.fr ? { fr: { stem: q.fr.stem, options: q.fr.options } } : {}) });
  if (examId === 'diagnostic') return DIAGNOSTIC_IDS.map((id) => bank.find((q) => q.id === id)).filter((q): q is BankQ => !!q).map(strip);
  const per = BLUEPRINT[course] ?? BLUEPRINT['cdo-5day'];
  const pool = bank.filter((q) => !DIAGNOSTIC_IDS.includes(q.id) && (course === 'cdo-exec' ? q.tag === 'core' : true));
  return per.flatMap((n, i) => shuffle(pool.filter((q) => q.part === i + 1)).slice(0, n).sort((a, b) => a.id.localeCompare(b.id))).map(strip);
}

/** Writes a paper for each participant who has none yet. Returns how many were created. */
export async function preparePapers(bank: BankQ[], uids: string[], existing: Set<string>, examId: ExamId, course: string) {
  const todo = uids.filter((u) => !existing.has(`${u}__${examId}`));
  for (let i = 0; i < todo.length; i += 400) {
    const batch = writeBatch(db);
    for (const uid of todo.slice(i, i + 400)) batch.set(doc(db, 'papers', `${uid}__${examId}`), { uid, examId, questions: drawPaper(bank, examId, course), minutes: minutesOf(examId, course), createdAt: serverTimestamp() });
    await batch.commit();
  }
  return todo.length;
}

export const startAttempt = (uid: string, examId: ExamId) =>
  setDoc(doc(db, 'attempts', `${uid}__${examId}`), { uid, examId, answers: {}, status: 'started', startedAt: serverTimestamp(), updatedAt: serverTimestamp() });
export const saveAnswer = (uid: string, examId: ExamId, qid: string, v: number) =>
  updateDoc(doc(db, 'attempts', `${uid}__${examId}`), { [`answers.${qid}`]: v, updatedAt: serverTimestamp() });
export const submitAttempt = (uid: string, examId: ExamId) =>
  updateDoc(doc(db, 'attempts', `${uid}__${examId}`), { status: 'submitted', submittedAt: serverTimestamp(), updatedAt: serverTimestamp() });

/** A new attempt for one participant: removes the attempt, the result and the paper, so a fresh paper is drawn. */
export async function resetAttempt(id: string) {
  await logged(Promise.all(['attempts', 'results', 'papers'].map((c) => deleteDoc(doc(db, c, id)))), 'exam new attempt', { uid: id.split('__')[0], details: id.split('__')[1] });
}

/** Marks every finished attempt (submitted, or time is up) against the bank. Results stay hidden until released. */
export async function markAll(bank: BankQ[], attempts: Attempt[], papers: Paper[], examId: ExamId, course: string, now = Date.now()) {
  const key = new Map(bank.map((q) => [q.id, q]));
  const pass = passMarkOf(course);
  let n = 0;
  const batch = writeBatch(db);
  for (const a of attempts.filter((x) => x.examId === examId)) {
    const p = papers.find((x) => x.id === a.id);
    if (!p) continue;
    const ended = a.status === 'submitted' || (a.startedAt && now > a.startedAt.toMillis() + p.minutes * 60000);
    if (!ended) continue;
    const details: ResultDetail[] = p.questions.map((q) => { const k = key.get(q.id); return { id: q.id, mine: a.answers?.[q.id] ?? -1, correct: k?.correct ?? -1, why: k?.why ?? '', ...(k?.fr ? { whyFr: k.fr.why } : {}), source: k?.source ?? '' }; });
    const correct = details.filter((d) => d.mine === d.correct).length;
    const score = Math.round((correct / Math.max(1, details.length)) * 200) / 10;
    batch.set(doc(db, 'results', a.id), { uid: a.uid, examId, score, correct, total: details.length, details, passed: score >= pass, released: false, markedAt: serverTimestamp() }, { merge: true });
    n++;
  }
  if (n) await batch.commit();
  return n;
}

export async function releaseResults(examId: ExamId, ids: string[], released: boolean) {
  const batch = writeBatch(db);
  ids.forEach((id) => batch.update(doc(db, 'results', id), { released }));
  // Tells open participant pages to look again for their result.
  batch.set(doc(db, 'config', 'exam'), { [examId]: { releasedAt: serverTimestamp() } }, { merge: true });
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
export interface ImportFile { format: 'cdo-import'; version: string; bank: BankQ[]; activityKeys: Record<string, { items: Record<string, L10n>; notes?: L10n }> }
export function checkImport(x: unknown): ImportFile {
  const f = x as ImportFile;
  if (!f || f.format !== 'cdo-import' || !Array.isArray(f.bank) || typeof f.activityKeys !== 'object') throw new Error('not a CDO import file');
  for (const q of f.bank) if (!/^P\d-\d\d$/.test(q.id) || q.options?.length !== 4 || !(q.correct >= 0 && q.correct <= 3)) throw new Error('bad question ' + q.id);
  return f;
}
export async function runImport(f: ImportFile) {
  const batch = writeBatch(db);
  for (const q of f.bank) batch.set(doc(db, 'bank', q.id), { part: q.part, tag: q.tag, stem: q.stem, options: q.options, correct: q.correct, why: q.why, source: q.source, ...(q.fr ? { fr: q.fr } : {}) });
  for (const [aid, k] of Object.entries(f.activityKeys)) batch.set(doc(db, 'keys', aid), { items: k.items, notes: k.notes ?? { en: '' } }, { merge: true });
  await batch.commit();
  return { questions: f.bank.length, activities: Object.keys(f.activityKeys).length };
}
export const bankCount = async () => (await getDocs(collection(db, 'bank'))).size;
