import { cfgId, courseNow, ownSpace, tag, xid } from './space';
import { useEffect, useState } from 'react';
import { addDoc, collection, deleteDoc, deleteField, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type Timestamp } from 'firebase/firestore';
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
  updatedAt?: Timestamp; submittedAt?: Timestamp; attempt?: number;
}
export interface Member { id: string; name: string; email: string; organisation: string; status: string; createdAt?: Timestamp; courses?: string[]; wanted?: string[] }

export function useDoc<T>(path: string, enabled: boolean): T | undefined {
  const [v, setV] = useState<T | undefined>(undefined);
  useEffect(() => {
    if (!enabled) { setV(undefined); return; }
    return onSnapshot(doc(db, path), (s) => setV((s.data() as T) ?? ({} as T)), () => setV({} as T));
  }, [path, enabled]);
  return v;
}

/** Delete a participant permanently. Their access ends at once (users/{uid} is deleted); the GitHub task
 *  delete-users.yml then removes their sign-in account and every other document about them (within 15 minutes). */
export async function deleteForever(uid: string) {
  await setDoc(doc(db, 'deletions', uid), { at: serverTimestamp() });
  await deleteDoc(doc(db, 'directory', uid)).catch(() => undefined);
  await deleteDoc(doc(db, 'users', uid));
  void audit(PROFESSOR_EMAIL, 'delete participant permanently', { details: 'account and data queued for deletion' });
}
export function useDeletions(enabled: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => { if (!enabled) { setN(0); return; } return onSnapshot(collection(db, 'deletions'), (s) => setN(s.size), () => setN(0)); }, [enabled]);
  return n;
}

/** prefs/{uid}: what I have read (announcements, bell), synced across my devices. */
export interface Prefs { annSeen?: number; annHidden?: string[]; bellSeen?: number }
export const usePrefs = (uid: string | null) => useDoc<Prefs>(`prefs/${uid ?? '_'}`, !!uid);
export const savePrefs = (uid: string | null, p: Prefs) => (uid ? setDoc(doc(db, 'prefs', uid), p, { merge: true }).catch(() => undefined) : Promise.resolve());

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

export function saveSubmission(uid: string, activityId: string, answers: Answers, submit: boolean, attempt = 1) {
  return setDoc(doc(db, 'submissions', `${uid}__${activityId}`), {
    uid, activityId, answersJson: JSON.stringify(answers), status: submit ? 'submitted' : 'draft', ...(attempt > 1 ? { attempt } : {}),
    updatedAt: serverTimestamp(), ...(submit ? { submittedAt: serverTimestamp() } : {}),
  });
}

// Schedule: config/activities.schedule[id] = { from?: Timestamp, until?: Timestamp }.
// An activity is open for everyone when (switched on, or the "from" date has passed) and the "until" date has not passed.
export type Schedule = Record<string, { from?: Timestamp; until?: Timestamp }>;
// removed[id] = true takes the activity out of the course for participants: hidden everywhere and left out of progress.
export interface ActivitiesCfg { open?: Record<string, boolean>; schedule?: Schedule; removed?: Record<string, boolean> }
export const setRemoved = (ids: string[], removed: boolean) =>
  logged(setDoc(doc(db, 'config', cfgId('activities')), { removed: Object.fromEntries(ids.map((i) => [i, removed])) }, { merge: true }), removed ? 'removed from course' : 'back in course', { activityId: ids.length === 1 ? ids[0] : undefined, details: ids.length > 1 ? ids.join(', ') : undefined });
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
  const p = logged(setDoc(doc(db, 'config', cfgId('activities')), { open: Object.fromEntries(ids.map((i) => [i, open])), ...(Object.keys(sch).length ? { schedule: sch } : {}) }, { merge: true }), open ? 'open' : 'close', { activityId: ids.length === 1 ? ids[0] : undefined, details: ids.length > 1 ? ids.join(', ') : undefined });
  if (open) void p.then(() => Promise.all(ids.filter((i) => !cfg?.open?.[i]).map((i) => notifyAct('*', 'opened', i, { en: `${i} is open`, fr: `${i} est ouverte` }))));
  return p;
};

export const setSchedule = (id: string, from: Date | null, until: Date | null) =>
  logged(setDoc(doc(db, 'config', cfgId('activities')), { schedule: { [id]: { from: from ?? deleteField(), until: until ?? deleteField() } } }, { merge: true }), 'dates', { activityId: id, details: `opens ${from ? from.toLocaleString() : '-'} · closes ${until ? until.toLocaleString() : '-'}` });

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
  const p = logged(batch.commit(), 'access', { activityId: aid, uid: uids.length === 1 ? uids[0] : undefined, details: `${v === null ? 'like everyone' : v ? 'open for this person' : 'closed for this person'}${uids.length > 1 ? ` (${uids.length} participants)` : ''}` });
  if (v === true) void p.then(() => Promise.all(uids.map((u) => notifyAct(u, 'access', aid, { en: `${aid} is open for you`, fr: `${aid} est ouverte pour vous` }))));
  return p;
};

// Participant menus the professor can hide: config/ui { hidden: { exam: true, ... } }
export const MENU_IDS = ['courses', 'activities', 'programme', 'exam', 'results', 'certificate', 'announcements', 'calendar', 'badges', 'survey', 'help', 'messages'] as const;
export type MenuId = typeof MENU_IDS[number];
export const setMenuHidden = (id: MenuId, hidden: boolean) => logged(
  setDoc(doc(db, 'config', cfgId('ui')), { hidden: { [id]: hidden } }, { merge: true }), 'menu', { details: `${id} ${hidden ? 'hidden' : 'shown'}` });

/** Professor: change a participant's profile (name, organisation, enrolled courses) or approve them with their courses. */
export const updateMember = (uid: string, data: { name?: string; organisation?: string; courses?: string[]; status?: string; wanted?: string[] }, details: string, before?: { courses?: string[] }) =>
  updateMember0(uid, data, details).then((r) => {
    const was = (before?.courses ?? []).slice().sort().join(','), now = (data.courses ?? []).slice().sort().join(',');
    if (data.courses && data.status !== 'approved' && was !== now) void notify(uid, 'courses', { en: 'Your course enrolment was updated', fr: 'Votre inscription aux cours a été mise à jour' }, { to: '/courses' });
    return r;
  });
/** config/catalog { joinable: { courseId: true } }: courses that participants of other courses may ask to join
 *  (shown under Other courses on My courses). Off by default, so a participant sees only their own courses. */
export const setJoinable = (courseId: string, on: boolean) => setDoc(doc(db, 'config', 'catalog'), { joinable: { [courseId]: on } }, { merge: true });
/** Participant: ask to join other course(s) (users/{uid}.wanted). The professor accepts or declines on the Enrolment page. */
export const setWanted = (uid: string, wanted: string[]) => updateDoc(doc(db, 'users', uid), { wanted });
const updateMember0 = (uid: string, data: { name?: string; organisation?: string; courses?: string[]; status?: string; wanted?: string[] }, details: string) =>
  logged(setDoc(doc(db, 'users', uid), { ...data, ...(data.status ? { decidedAt: serverTimestamp() } : {}) }, { merge: true }), 'participant', { uid, details });

// Document links: private/links { slides, docs, off: { slides: {id: true}, docs: {...} }, allOff } is the professor's master copy
// (professor only). config/links (readable by participants) holds only the links currently shared, so a link that is not
// shared is not readable by participants at all.
export type LinkKind = 'slides' | 'docs';
export interface LinkMaster { slides?: Record<string, string>; docs?: Record<string, string>; off?: Partial<Record<LinkKind, Record<string, boolean>>>; allOff?: boolean }
export const publicLinks = (m: LinkMaster) => {
  const f = (k: LinkKind) => (m.allOff ? {} : Object.fromEntries(Object.entries(m[k] ?? {}).filter(([id, u]) => u && !m.off?.[k]?.[id])));
  return { slides: f('slides'), docs: f('docs') };
};
export async function saveLinks(m: LinkMaster, details: string) {
  await setDoc(doc(db, 'private', cfgId('links')), { slides: m.slides ?? {}, docs: m.docs ?? {}, off: { slides: m.off?.slides ?? {}, docs: m.off?.docs ?? {} }, allOff: !!m.allOff });
  await setDoc(doc(db, 'config', cfgId('links')), publicLinks(m)); // full replace: links not shared disappear from the public copy
  void audit(PROFESSOR_EMAIL, 'links', { details });
}

/** 3-day executive course: copy the 5-day program's Drive links (with their Shared switches) and the answer keys
 *  (key links and per-question corrections) to the 3-day course, which uses the same content. Nothing of the 5-day
 *  program changes; links and keys already set for the 3-day course are replaced. */
export async function copyCdoDocsToExec() {
  const EX = 'cdo-exec.';
  const pre = <T,>(o?: Record<string, T>) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k.includes('.') ? k : EX + k, v]));
  const m = (await getDoc(doc(db, 'private', 'links'))).data() as LinkMaster | undefined;
  let links = 0;
  if (m) {
    // Slides are per Part (P1…, same ids in both courses); documents are per activity (P1-1 → cdo-exec.P1-1).
    await saveLinks({ slides: m.slides ?? {}, docs: pre(m.docs), off: { slides: m.off?.slides ?? {}, docs: pre(m.off?.docs) }, allOff: !!m.allOff }, 'copied from the 5-day program');
    links = Object.keys(m.slides ?? {}).length + Object.keys(m.docs ?? {}).length;
  }
  const keys = (await getDocs(collection(db, 'keys'))).docs.filter((d) => !d.id.includes('.'));
  const batch = writeBatch(db);
  keys.forEach((d) => batch.set(doc(db, 'keys', EX + d.id), d.data()));
  await batch.commit();
  return { links, keys: keys.length };
}

// Grades and corrections (step 3):
// - grades/{uid}__{activityId}  { grade /20, rubric [0-5 x4], feedback, released }  participants read their own only once released
// - keys/{activityId}           { url, items, notes }  Drive link and per-question corrections; readable by participants only when config/release allows
// - config/release              { rule: { id: manual | immediate | date }, released: { id: true }, date: { id: Timestamp } }

export interface Grade {
  id: string; uid: string; activityId: string; grade: number; rubric: number[]; feedback: string; released: boolean; gradedAt?: Timestamp; attempt?: number;
  /** The correction (expected answers) is released to this participant only, for this attempt. */
  correction?: boolean;
}
export type ReleaseRule = 'manual' | 'immediate' | 'date' | 'all';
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

export const saveGrade = (uid: string, activityId: string, g: { grade: number; rubric: number[]; feedback: string; released: boolean; attempt?: number; correction?: boolean }, previous?: Grade) =>
  gradeNotices(uid, activityId, g, previous, logged(setDoc(doc(db, 'grades', `${uid}__${activityId}`), { uid, activityId, grade: g.grade, rubric: g.rubric, feedback: g.feedback, released: g.released, correction: !!g.correction, ...(g.attempt && g.attempt > 1 ? { attempt: g.attempt } : {}), gradedAt: serverTimestamp() }), 'grade', { uid, activityId,
    details: `${g.grade}/20${g.released ? ', released' : ''}${g.correction ? ', correction released' : ''}${g.attempt && g.attempt > 1 ? `, attempt ${g.attempt}` : ''}${previous && previous.grade !== g.grade ? ` (was ${previous.grade}/20${(previous.attempt ?? 1) !== (g.attempt ?? 1) ? ` for attempt ${previous.attempt ?? 1}` : ''})` : ''}` }));
/** After saving: tell the participant about a newly released correction (their grade has its own notice). */
const gradeNotices = async <T,>(uid: string, aid: string, g: { released: boolean; attempt?: number; correction?: boolean }, prev: Grade | undefined, p: Promise<T>) => {
  const r = await p;
  const same = prev && (prev.attempt ?? 1) === (g.attempt ?? 1);
  if (g.correction && !(same && prev?.correction)) void notifyAct(uid, 'correction', aid, { en: `The correction of ${aid} is available`, fr: `La correction de ${aid} est disponible` });
  return r;
};

export const releaseGrades = (ids: string[]) => logged(Promise.all(ids.map((id) => setDoc(doc(db, 'grades', id), { released: true }, { merge: true })))
  .then((r) => { ids.forEach((id) => { const [u, a] = id.split('__'); void notifyAct(u, 'grade', a, { en: `Your grade for ${a} is out`, fr: `Votre note pour ${a} est disponible` }); }); return r; }), 'release grades', { details: `${ids.length} grade(s): ${ids.map((i) => i.split('__')[1]).filter((v, k, a) => a.indexOf(v) === k).join(', ')}` });

// Attempts, history and the audit log (rules in firestore.rules):
// - allowance/{uid}__{aid}   { uid, activityId, max }  total attempts allowed (0 = unlimited); none = 1 attempt
// - history/{id}             copy of an earlier attempt: { uid, activityId, attempt, answersJson, status, submittedAt, grade?, action, by, at }
// - log/{id}                 professor's changes: { at, by, action, uid?, activityId?, details }
export interface Allowance { id: string; uid: string; activityId: string; max: number }
export interface HistoryEntry { id: string; uid: string; activityId: string; attempt: number; answersJson: string; status: string; submittedAt?: Timestamp; grade?: number; action: 'new-attempt' | 'reopen' | 'reset' | 'invalidate'; by: string; at?: Timestamp }
export interface LogEntry { id: string; at?: Timestamp; by: string; action: string; uid?: string; activityId?: string; details?: string }
export const attemptOf = (x?: { attempt?: number }) => x?.attempt ?? 1;
/** A grade still applies to a submission: same attempt, and given after it was (re)submitted. A reopened then resubmitted work needs grading again. */
export const gradeIsCurrent = (g: { attempt?: number; gradedAt?: Timestamp } | undefined, s: { attempt?: number; submittedAt?: Timestamp } | undefined) =>
  !!g && !!s && attemptOf(g) === attemptOf(s) && (!g.gradedAt || !s.submittedAt || g.gradedAt.toMillis() >= s.submittedAt.toMillis());

export function useCol<T>(name: string, enabled: boolean, uid?: string | null): T[] {
  const [v, setV] = useState<T[]>([]);
  useEffect(() => {
    if (!enabled) { setV([]); return; }
    const q = uid ? query(collection(db, name), where('uid', '==', uid)) : collection(db, name);
    return onSnapshot(q, (s) => setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T)), () => setV([]));
  }, [name, enabled, uid]);
  return v;
}

export const audit = (by: string, action: string, o: { uid?: string; activityId?: string; details?: string } = {}) =>
  addDoc(collection(db, 'log'), { at: serverTimestamp(), by: by || PROFESSOR_EMAIL, action, ...tag(), ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) }).catch(() => undefined);
/** Runs a professor change, then records it in the audit log (a failed log write never blocks the change). */
export const logged = async <T,>(p: Promise<T>, action: string, o: { uid?: string; activityId?: string; details?: string } = {}) => { const r = await p; void audit(PROFESSOR_EMAIL, action, o); return r; };

export const setAllowance = (uid: string, activityId: string, max: number | null) =>
  max === null ? deleteDoc(doc(db, 'allowance', `${uid}__${activityId}`))
    : setDoc(doc(db, 'allowance', `${uid}__${activityId}`), { uid, activityId, max, updatedAt: serverTimestamp() })
      .then(() => void notifyAct(uid, 'attempt', activityId, max === 0 ? { en: `You can submit ${activityId} again (unlimited attempts)`, fr: `Vous pouvez rendre ${activityId} à nouveau (tentatives illimitées)` } : { en: `You can submit ${activityId} again (${max} attempts in all)`, fr: `Vous pouvez rendre ${activityId} à nouveau (${max} tentatives en tout)` }));

/** Participant: copy the submitted attempt to history, then start the next one with the same answers. */
export async function startNewAttempt(sub: Submission) {
  const n = attemptOf(sub);
  const ms = sub.submittedAt?.toMillis();
  if (!ms) throw new Error('not submitted');
  await setDoc(doc(db, 'history', `${sub.id}__a${n}__${ms}`), { uid: sub.uid, activityId: sub.activityId, attempt: n, answersJson: sub.answersJson, status: sub.status, submittedAt: sub.submittedAt, action: 'new-attempt', by: 'participant', at: serverTimestamp() });
  await setDoc(doc(db, 'submissions', sub.id), { uid: sub.uid, activityId: sub.activityId, answersJson: sub.answersJson, status: 'draft', attempt: n + 1, updatedAt: serverTimestamp() });
  void notifyProf(sub.uid, 'attempt', { en: `started attempt ${n + 1} of ${sub.activityId}`, fr: `a commencé la tentative ${n + 1} de ${sub.activityId}` }, '/admin/participants', sub.activityId);
}

/** Professor: keep a copy in history, then reopen (same attempt), reset (start from blank) or invalidate (remove). */
export async function profAction(sub: Submission, action: 'reopen' | 'reset' | 'invalidate', by: string, grade?: Grade) {
  await setDoc(doc(db, 'history', `${sub.id}__a${attemptOf(sub)}__${action}__${Date.now()}`), {
    uid: sub.uid, activityId: sub.activityId, attempt: attemptOf(sub), answersJson: sub.answersJson, status: sub.status,
    ...(sub.submittedAt ? { submittedAt: sub.submittedAt } : {}), ...(grade ? { grade: grade.grade } : {}), action, by, at: serverTimestamp(),
  });
  if (action === 'reopen') {
    await setDoc(doc(db, 'submissions', sub.id), { status: 'draft' }, { merge: true });
    // Reopened work is not finished: its grade and its personal correction are withdrawn until it is graded again.
    if (grade) await setDoc(doc(db, 'grades', grade.id), { released: false, correction: false }, { merge: true });
  }
  else { await deleteDoc(doc(db, 'submissions', sub.id)); if (grade) await deleteDoc(doc(db, 'grades', grade.id)); }
  await audit(by, action, { uid: sub.uid, activityId: sub.activityId, details: `attempt ${attemptOf(sub)}${grade ? `, grade ${grade.grade}/20 kept in history` : ''}` });
  const a = sub.activityId;
  void notifyAct(sub.uid, 'attempt', a, action === 'reopen' ? { en: `${a} was reopened: you can edit and submit again. Its grade and correction are hidden until it is graded again.`, fr: `${a} a été rouverte : vous pouvez modifier et rendre à nouveau. Sa note et sa correction sont masquées jusqu’à la nouvelle correction.` }
    : action === 'reset' ? { en: `${a} was reset: you can start again`, fr: `${a} a été réinitialisée : vous pouvez recommencer` }
    : { en: `Your submission of ${a} was cancelled by the professor`, fr: `Votre rendu de ${a} a été annulé par le professeur` });
}

export const reopenSubmission = (uid: string, activityId: string) =>
  setDoc(doc(db, 'submissions', `${uid}__${activityId}`), { status: 'draft' }, { merge: true });

export const setKeyUrl = (activityId: string, url: string) => setDoc(doc(db, 'keys', activityId), { url }, { merge: true });

export const setRelease = (patch: Partial<{ rule: Record<string, ReleaseRule>; released: Record<string, boolean>; date: Record<string, Date> }>, before?: ReleaseCfg) => logged(
  setDoc(doc(db, 'config', cfgId('release')), patch, { merge: true }), 'release rule', { details: JSON.stringify(patch, (_k, v) => (v instanceof Date ? v.toLocaleString() : v)).slice(0, 300) })
  .then((r) => { Object.entries(patch.released ?? {}).filter(([a, on]) => on && !before?.released?.[a]).forEach(([a]) => void notifyAct('*', 'correction', a, { en: `The correction of ${a} is available`, fr: `La correction de ${a} est disponible` })); return r; });

/** The answer key of one activity (Drive link and per-question corrections), or null if not released to me (the rules decide). */
export function useKey(activityId: string, enabled: boolean, retrigger: unknown): ActivityKey | null {
  const [v, setV] = useState<ActivityKey | null>(null);
  useEffect(() => {
    if (!enabled) { setV(null); return; }
    // A one-time read, repeated whenever something that can release the key changes (retrigger): a key that is not
    // released is refused by the rules, and a refused live listener can break the database library in the browser.
    let live = true;
    getDoc(doc(db, 'keys', activityId)).then((s) => { if (live) setV(s.exists() ? (s.data() as ActivityKey) : null); }, () => { if (live) setV(null); });
    return () => { live = false; };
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
  batch.set(doc(db, 'config', cfgId('activities')), { open: {} });
  batch.set(doc(db, 'config', cfgId('release')), { rule: o.rule });
  batch.set(doc(db, 'config', cfgId('exam')), { [xid('diagnostic')]: { open: false }, [xid('final')]: { open: false } }, { merge: true });
  batch.set(doc(db, 'config', cfgId('cohort')), { name: o.name, startedAt: serverTimestamp() });
  await batch.commit();
  void audit(PROFESSOR_EMAIL, 'new cohort', { details: `${o.name} · ${uids.length} participant(s) archived` });
}

// Notices: events that leave no other trace a participant (or the professor) can read.
// - notices/{id}  { uid: participant uid | '*' (everyone) | 'prof', kind, text {en, fr}, aid?, to?, from?, at }
//   The professor writes them for participants; a participant writes only 'prof' notices about themselves.
export type NoticeKind = 'opened' | 'access' | 'correction' | 'grade' | 'exam-reset' | 'courses' | 'attempt' | 'retake' | 'profile' | 'request' | 'report';
export interface NoticeDoc { space?: string; id: string; uid: string; kind: NoticeKind; text: { en: string; fr: string }; aid?: string; to?: string; from?: string; at?: Timestamp }
const act = (aid: string) => `/course/${courseNow()}/activity/${aid}`;
/** Never blocks the action it follows: a failed notice is simply not shown. */
export const notify = (uid: string, kind: NoticeKind, text: { en: string; fr: string }, o: { aid?: string; to?: string; from?: string } = {}) =>
  addDoc(collection(db, 'notices'), { uid, kind, ...tag(), text: { en: text.en.slice(0, 280), fr: text.fr.slice(0, 280) }, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v)), at: serverTimestamp() }).catch(() => undefined);
export const notifyAct = (uid: string, kind: NoticeKind, aid: string, text: { en: string; fr: string }) => notify(uid, kind, text, { aid, to: act(aid) });
/** To the professor, from the signed-in participant. */
export const notifyProf = (from: string, kind: NoticeKind, text: { en: string; fr: string }, to?: string, aid?: string) => notify('prof', kind, text, { from, to, aid });

/** Notices for me (participant: mine and everyone's; professor: the ones sent to the professor). */
export function useNotices(uid: string | null, role: 'participant' | 'professor' | null): NoticeDoc[] {
  const [v, setV] = useState<NoticeDoc[]>([]);
  useEffect(() => {
    if (!uid || !role) { setV([]); return; }
    const q = query(collection(db, 'notices'), where('uid', 'in', role === 'professor' ? ['prof'] : [uid, '*']));
    return onSnapshot(q, (s) => setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NoticeDoc, 'id'>) })).filter(ownSpace)), () => setV([]));
  }, [uid, role]);
  return v;
}
