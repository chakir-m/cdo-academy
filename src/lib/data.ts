import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, serverTimestamp, setDoc, where, type Timestamp } from 'firebase/firestore';
import { db, PROFESSOR_EMAIL } from './firebase';
import type { ActivityStatus } from '../data/types';
import type { Answers } from '../components/Content';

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

export const setOpen = (ids: string[], open: boolean) =>
  setDoc(doc(db, 'config', 'activities'), { open: Object.fromEntries(ids.map((i) => [i, open])) }, { merge: true });

export const setLink = (kind: 'slides' | 'docs', key: string, url: string) =>
  setDoc(doc(db, 'config', 'links'), { [kind]: { [key]: url } }, { merge: true });
