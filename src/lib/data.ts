import { useEffect, useState } from 'react';
import { collection, deleteField, doc, onSnapshot, query, serverTimestamp, setDoc, where, writeBatch, type Timestamp } from 'firebase/firestore';
import { db, PROFESSOR_EMAIL } from './firebase';
import type { ActivityStatus } from '../data/types';
import type { Answers } from '../components/Content';
import type { ActivityKey } from './exam';

// Firestore data used by the pages (rules in firestore.rules):
// - config/activities  { open: { 'P1-1': true, ... } }            written by the professor, read by approved users
// - config/links       { slides: { P1: url }, docs: { 'P1-1': url } }  same
// - submissions/{uid}__{activityId}  one per participant and activity: answers (JSON text), status draft | submitted

export interface Submission {
  id: string; uid: string; activityId: string; answersJson: string; status: 'draft' | 'submitted';
  updatedAt?: Timestamp; submittedAt?: Timestamp;
}
export interface Member { id: string; name: string; email: string; organisation: string; status: string; createdAt?: Timestamp }

export function useDoc<T>(path: string, enabled: boolean): T | undefined {
  const [v, setV] = useState<T | undefined>(undefined);
  useEffect(() => {
    if (!enabled) { setV(undefined); return; }
    return onSnapshot(doc(db, path), (s) => setV((s.data() as T) ?? ({} as T)), () => setV({} as T));
  }, [path, enabled]);
  return v;
}

/** My own submissions (participant), or everybody's (professor). */
export function useSubmissions(uid: string | null, all: boolean): Submission[] {
  const [v, setV] = useState<Submission[]>([]);
  useEffect(() => {
    if (!uid) { setV([]); return; }
    const q = all ? collection(db, 'submissions') : query(collection(db, 'submissions'), where('uid', '==', uid));
    return onSnapshot(q, (s) => setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Submission, 'id'>) }))), () => setV([]));
  }, [uid, all]);
  return v;
}

/** Approved participants (professor only). */
export function useMembers(enabled: boolean): Member[] {
  const [v, setV] = useState<Member[]>([]);
  useEffect(() => {
    if (!enabled) { setV([]); return; }
    return onSnapshot(query(collection(db, 'users'), where('status', '==', 'approved')),
      (s) => setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Member, 'id'>) })).filter((m) => m.email?.toLowerCase() !== PROFESSOR_EMAIL)),
      () => setV([]));
  }, [enabled]);
  return v;
}

export const statusOf = (open: boolean, sub?: Submission): ActivityStatus =>
  sub?.status === 'submitted' ? 'submitted' : !open ? 'locked' : sub ? 'in-progress' : 'available';

export const parseAnswers = (s?: Submission): Answers => { try { return s ? JSON.parse(s.answersJson) : {}; } catch { return {}; } };

export function saveSubmission(uid: string, activityId: string, answers: Answers, submit: boolean) {
  return setDoc(doc(db, 'submissions', `${uid}__${activityId}`), {
    uid, activityId, answersJson: JSON.stringify(answers), status: submit ? 'submitted' : 'draft',
    updatedAt: serverTimestamp(), ...(submit ? { submittedAt: serverTimestamp() } : {}),
  });
}

// Schedule: config/activities.schedule[id] = { from?: Timestamp, until?: Timestamp }.
// An activity is open for everyone when (switched on, or the "from" date has passed) and the "until" date has not passed.
export type Schedule = Record<string, { from?: Timestamp; until?: Timestamp }>;
export interface ActivitiesCfg { open?: Record<string, boolean>; schedule?: Schedule }
export const openForAll = (cfg: ActivitiesCfg | undefined, id: string, now = Date.now()) => {
  const sch = cfg?.schedule?.[id] ?? {};
  const started = !!cfg?.open?.[id] || (!!sch.from && sch.from.toMillis() <= now);
  return started && !(sch.until && sch.until.toMillis() <= now);
};

/** Switching on keeps the closing date if it is still ahead; switching off also cancels a planned opening. */
export const setOpen = (ids: string[], open: boolean, cfg?: ActivitiesCfg) => {
  const now = Date.now();
  const sch = Object.fromEntries(ids.flatMap((i): [string, object][] => {
    const c = cfg?.schedule?.[i];
    if (!open) return c?.from ? [[i, { from: deleteField() }]] : [];
    return c?.until && c.until.toMillis() <= now ? [[i, { until: deleteField() }]] : [];
  }));
  return setDoc(doc(db, 'config', 'activities'), { open: Object.fromEntries(ids.map((i) => [i, open])), ...(Object.keys(sch).length ? { schedule: sch } : {}) }, { merge: true });
};

export const setSchedule = (id: string, from: Date | null, until: Date | null) =>
  setDoc(doc(db, 'config', 'activities'), { schedule: { [id]: { from: from ?? deleteField(), until: until ?? deleteField() } } }, { merge: true });

// Per-participant access (on top of the opening for everyone):
// - access/{uid}  { acts: { 'P4-2': true | false } }  written by the professor, read by that participant only.
//   true opens the activity for this person even if it is closed for everyone; false closes it for this person only.
export type AccessMap = Record<string, boolean>;
export const effectiveOpen = (global: Record<string, boolean>, mine: AccessMap | undefined, aid: string) =>
  mine && aid in mine ? mine[aid] === true : !!global[aid];

/** Every participant's overrides (professor). */
export function useAllAccess(enabled: boolean): Record<string, AccessMap> {
  const [v, setV] = useState<Record<string, AccessMap>>({});
  useEffect(() => {
    if (!enabled) { setV({}); return; }
    return onSnapshot(collection(db, 'access'), (s) => setV(Object.fromEntries(s.docs.map((d) => [d.id, (d.data().acts ?? {}) as AccessMap]))), () => setV({}));
  }, [enabled]);
  return v;
}

/** null = follow the setting for everyone. */
export const setAccess = (uids: string[], aid: string, v: boolean | null) => {
  const batch = writeBatch(db);
  uids.forEach((u) => batch.set(doc(db, 'access', u), { acts: { [aid]: v === null ? deleteField() : v } }, { merge: true }));
  return batch.commit();
};

// Participant menus the professor can hide: config/ui { hidden: { exam: true, ... } }
export const MENU_IDS = ['courses', 'activities', 'programme', 'exam', 'results', 'certificate'] as const;
export type MenuId = typeof MENU_IDS[number];
export const setMenuHidden = (id: MenuId, hidden: boolean) =>
  setDoc(doc(db, 'config', 'ui'), { hidden: { [id]: hidden } }, { merge: true });

export const setLink = (kind: 'slides' | 'docs', key: string, url: string) =>
  setDoc(doc(db, 'config', 'links'), { [kind]: { [key]: url } }, { merge: true });

// Grades and corrections (step 3):
// - grades/{uid}__{activityId}  { grade /20, rubric [0-5 x4], feedback, released }  participants read their own only once released
// - keys/{activityId}           { url, items, notes }  Drive link and per-question corrections; readable by participants only when config/release allows
// - config/release              { rule: { id: manual | immediate | date }, released: { id: true }, date: { id: Timestamp } }

export interface Grade {
  id: string; uid: string; activityId: string; grade: number; rubric: number[]; feedback: string; released: boolean; gradedAt?: Timestamp;
}
export type ReleaseRule = 'manual' | 'immediate' | 'date';
export interface ReleaseCfg { rule?: Record<string, ReleaseRule>; released?: Record<string, boolean>; date?: Record<string, Timestamp> }

/** My released grades (participant), or every grade (professor). */
export function useGrades(uid: string | null, all: boolean): Grade[] {
  const [v, setV] = useState<Grade[]>([]);
  useEffect(() => {
    if (!uid) { setV([]); return; }
    const q = all ? collection(db, 'grades') : query(collection(db, 'grades'), where('uid', '==', uid), where('released', '==', true));
    return onSnapshot(q, (s) => setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Grade, 'id'>) }))), () => setV([]));
  }, [uid, all]);
  return v;
}

export const saveGrade = (uid: string, activityId: string, g: { grade: number; rubric: number[]; feedback: string; released: boolean }) =>
  setDoc(doc(db, 'grades', `${uid}__${activityId}`), { uid, activityId, ...g, gradedAt: serverTimestamp() });

export const releaseGrades = (ids: string[]) => Promise.all(ids.map((id) => setDoc(doc(db, 'grades', id), { released: true }, { merge: true })));

export const reopenSubmission = (uid: string, activityId: string) =>
  setDoc(doc(db, 'submissions', `${uid}__${activityId}`), { status: 'draft' }, { merge: true });

export const setKeyUrl = (activityId: string, url: string) => setDoc(doc(db, 'keys', activityId), { url }, { merge: true });

export const setRelease = (patch: Partial<{ rule: Record<string, ReleaseRule>; released: Record<string, boolean>; date: Record<string, Date> }>) =>
  setDoc(doc(db, 'config', 'release'), patch, { merge: true });

/** The answer key of one activity (Drive link and per-question corrections), or null if not released to me (the rules decide). */
export function useKey(activityId: string, enabled: boolean, retrigger: unknown): ActivityKey | null {
  const [v, setV] = useState<ActivityKey | null>(null);
  useEffect(() => {
    if (!enabled) { setV(null); return; }
    return onSnapshot(doc(db, 'keys', activityId), (s) => setV(s.exists() ? (s.data() as ActivityKey) : null), () => setV(null));
  }, [activityId, enabled, retrigger]);
  return v;
}

/** Ends the current cohort: participants move to "archived", activities and exams close, released corrections are withdrawn. */
export async function archiveCohort(uids: string[], o: { name: string; rule: Record<string, ReleaseRule> }) {
  for (let i = 0; i < uids.length; i += 400) {
    const batch = writeBatch(db);
    uids.slice(i, i + 400).forEach((u) => batch.update(doc(db, 'users', u), { status: 'archived', decidedAt: serverTimestamp() }));
    await batch.commit();
  }
  const batch = writeBatch(db);
  batch.set(doc(db, 'config', 'activities'), { open: {} });
  batch.set(doc(db, 'config', 'release'), { rule: o.rule });
  batch.set(doc(db, 'config', 'exam'), { diagnostic: { open: false }, final: { open: false } }, { merge: true });
  batch.set(doc(db, 'config', 'cohort'), { name: o.name, startedAt: serverTimestamp() });
  await batch.commit();
}
