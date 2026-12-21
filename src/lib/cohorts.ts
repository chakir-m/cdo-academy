import { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type Timestamp } from 'firebase/firestore';
import { db, PROFESSOR_EMAIL } from './firebase';
import { cfgId, courseNow, space, spaceOfId, xid } from './space';
import { courses, enrolledCourses, spaceOf } from '../data/courses';
import { audit, type Member, type ReleaseRule } from './data';
import { plain } from './backup';

// Cohorts of a course (Cohorts and reset page). Closing a cohort keeps everything in the database:
// - cohorts/{id} records who was in it and the course settings at that moment (activities, release, exams…);
// - its participants leave the course (it is taken out of their course list; if it was their only course, their
//   account moves to Past cohorts), so they no longer see it; their work, grades and results stay where they are;
// - the course starts clean for the next group (activities and exams closed, corrections withdrawn).
// Restoring a cohort enrols its participants again (and can put back the settings): all their records reappear.
// Deleting a cohort erases its records in this course for good, after downloading them to a file.

export interface CohortMember { uid: string; name: string; email: string; organisation?: string }
export interface Cohort {
  id: string; space: string; course: string; name: string; members: CohortMember[];
  closedAt?: Timestamp; restoredAt?: Timestamp; state: 'closed' | 'restored';
  /** config documents of the course at closing time, by name (activities, release, exam…). */
  settings?: Record<string, unknown>;
  /** Made from participants archived before cohorts were recorded. */
  legacy?: boolean;
}

const SETTINGS = ['activities', 'release', 'exam', 'cohort', 'certificate', 'survey', 'ui', 'chat', 'links'];
/** Courses of the space in use (the 5-day program is the 'cdo' space). */
const spaceCourses = () => courses.filter((c) => spaceOf(c.id) === space()).map((c) => c.id);
const inThisSpace = (m: { courses?: string[] }) => enrolledCourses(m.courses).some((c) => spaceOf(c.id) === space());

export function useCohorts(enabled: boolean): Cohort[] {
  const [v, setV] = useState<Cohort[]>([]);
  const sp = space();
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(query(collection(db, 'cohorts'), where('space', '==', sp)),
      (s) => setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Cohort, 'id'>) })).sort((a, b) => (b.closedAt?.toMillis() ?? 0) - (a.closedAt?.toMillis() ?? 0))), () => setV([]));
  }, [enabled, sp]);
  return v;
}

/** Accounts in Past cohorts (archived) that followed this course and belong to no recorded cohort yet. */
export function useUnrecorded(enabled: boolean, cohorts: Cohort[]): Member[] {
  const [v, setV] = useState<Member[]>([]);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(query(collection(db, 'users'), where('status', '==', 'archived')),
      (s) => setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Member, 'id'>) })).filter((m) => m.email?.toLowerCase() !== PROFESSOR_EMAIL)), () => setV([]));
  }, [enabled]);
  const known = new Set(cohorts.flatMap((c) => c.members.map((m) => m.uid)));
  return v.filter((m) => inThisSpace(m) && !known.has(m.id));
}

const who = (m: Member): CohortMember => ({ uid: m.id, name: m.name, email: m.email, organisation: m.organisation ?? '' });

async function snapshotSettings() {
  const out: Record<string, unknown> = {};
  for (const n of SETTINGS) {
    const s = await getDoc(doc(db, 'config', cfgId(n))).catch(() => null);
    if (s?.exists()) out[n] = s.data();
  }
  return out;
}

/** Close the current cohort of this course and start a new one. */
export async function closeCohort(members: Member[], o: { name: string; next: string; rule: Record<string, ReleaseRule> }) {
  const settings = await snapshotSettings();
  const ref = doc(collection(db, 'cohorts'));
  await setDoc(ref, { space: space(), course: courseNow(), name: o.name, members: members.map(who), state: 'closed', closedAt: serverTimestamp(), settings });
  const mine = spaceCourses();
  for (let i = 0; i < members.length; i += 400) {
    const batch = writeBatch(db);
    members.slice(i, i + 400).forEach((m) => {
      const rest = enrolledCourses(m.courses).map((c) => c.id).filter((c) => !mine.includes(c));
      // No course left: the account moves to Past cohorts (an empty list would mean the 5-day program).
      batch.update(doc(db, 'users', m.id), rest.length ? { courses: rest } : { status: 'archived', decidedAt: serverTimestamp() });
    });
    await batch.commit();
  }
  const batch = writeBatch(db);
  batch.set(doc(db, 'config', cfgId('activities')), { open: {} });
  batch.set(doc(db, 'config', cfgId('release')), { rule: o.rule });
  batch.set(doc(db, 'config', cfgId('exam')), { [xid('diagnostic')]: { open: false }, [xid('final')]: { open: false } }, { merge: true });
  batch.set(doc(db, 'config', cfgId('cohort')), { name: o.next, startedAt: serverTimestamp() });
  await batch.commit();
  void audit(PROFESSOR_EMAIL, 'close cohort', { details: `${courseNow()} · ${o.name} · ${members.length} participant(s) · new cohort ${o.next}` });
  return ref.id;
}

/** Record participants archived before cohorts existed as a closed cohort of this course. */
export async function recordCohort(members: Member[], name: string) {
  const ref = doc(collection(db, 'cohorts'));
  await setDoc(ref, { space: space(), course: courseNow(), name, members: members.map(who), state: 'closed', closedAt: serverTimestamp(), legacy: true });
  void audit(PROFESSOR_EMAIL, 'record past cohort', { details: `${courseNow()} · ${name} · ${members.length} participant(s)` });
}

/** Bring a closed cohort back: its participants follow the course again; with settings, the course settings of
 *  that time replace the current ones. */
export async function restoreCohort(c: Cohort, withSettings: boolean) {
  let back = 0;
  for (const m of c.members) {
    const s = await getDoc(doc(db, 'users', m.uid)).catch(() => null);
    if (!s?.exists()) continue; // account deleted since
    const u = s.data() as { status: string; courses?: string[] };
    const has = enrolledCourses(u.courses).map((x) => x.id);
    const cs = has.includes(c.course) ? has : [...has, c.course];
    await updateDoc(doc(db, 'users', m.uid), { courses: cs, ...(u.status !== 'approved' ? { status: 'approved', decidedAt: serverTimestamp() } : {}) });
    back++;
  }
  if (withSettings && c.settings) for (const [n, v] of Object.entries(c.settings)) await setDoc(doc(db, 'config', cfgId(n)), v as object);
  await updateDoc(doc(db, 'cohorts', c.id), { state: 'restored', restoredAt: serverTimestamp() });
  void audit(PROFESSOR_EMAIL, 'restore cohort', { details: `${c.course} · ${c.name} · ${back} participant(s)${withSettings ? ' · settings restored' : ''}` });
  return back;
}

/** Move a restored cohort back to the closed list without changing anyone (for example after checking it). */
export const markClosed = (c: Cohort) => updateDoc(doc(db, 'cohorts', c.id), { state: 'closed' });

// Records of a cohort in this course: by participant and by the course space of the activity or exam.
const COLLS = ['submissions', 'grades', 'allowance', 'history', 'attempts', 'results', 'papers', 'examHistory', 'certificates', 'surveys'] as const;
async function cohortRecords(c: Cohort) {
  const uids = new Set(c.members.map((m) => m.uid));
  const out: Record<string, Record<string, unknown>> = {};
  for (const name of COLLS) {
    const snap = await getDocs(collection(db, name));
    out[name] = {};
    for (const d of snap.docs) {
      const x = d.data() as { uid?: string; activityId?: string; examId?: string; course?: string };
      const owner = name === 'surveys' ? (d.id.includes('.') ? d.id.split('.').slice(1).join('.') : d.id) : x.uid;
      if (!owner || !uids.has(owner)) continue;
      const sp = name === 'surveys' ? spaceOfId(d.id) : x.activityId ? spaceOfId(x.activityId) : x.examId ? spaceOfId(x.examId) : x.course ? spaceOf(x.course) : null;
      if (sp !== c.space) continue;
      out[name][d.id] = plain(d.data());
    }
  }
  return out;
}

/** The cohort and all its records in this course, as a file (nothing changes). */
export async function cohortBackup(c: Cohort) {
  const data = await cohortRecords(c);
  return { kind: 'cdo-cohort-backup', version: 1, at: new Date().toISOString(), cohort: plain({ ...c }), counts: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Object.keys(v).length])), data };
}

/** Erase the cohort's records in this course and the cohort itself. Accounts are kept (they may follow other
 *  courses); Registrations → Delete permanently removes an account. */
export async function deleteCohort(c: Cohort) {
  if (c.state !== 'closed') throw new Error('restored cohort');
  // Never erase the work of someone who follows the course again (enrolled since, or in the current cohort).
  const now = await getDocs(query(collection(db, 'users'), where('status', '==', 'approved')));
  const active = new Set(now.docs.filter((d) => inThisSpace(d.data() as { courses?: string[] })).map((d) => d.id));
  const data = await cohortRecords({ ...c, members: c.members.filter((m) => !active.has(m.uid)) });
  const refs = Object.entries(data).flatMap(([name, docs]) => Object.keys(docs).map((id) => doc(db, name, id)));
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach((r) => batch.delete(r));
    await batch.commit();
  }
  await deleteDoc(doc(db, 'cohorts', c.id));
  void audit(PROFESSOR_EMAIL, 'delete cohort', { details: `${c.course} · ${c.name} · ${refs.length} record(s) erased` });
  return refs.length;
}

