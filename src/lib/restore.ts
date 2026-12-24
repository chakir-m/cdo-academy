import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { collection, disableNetwork, doc, enableNetwork, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { spaceOf } from '../data/courses';
import { makeBackup, type Backup, type BackupScope } from './backup';
import { audit } from './data';
import { auth, db, PROFESSOR_EMAIL } from './firebase';
import { ACCESS_DOC, PICK_DOC } from './exam';

// Restore a backup file (Admin → Backup and restore).
// buildPlan compares the file with what is on the platform now and lists what would be written: it changes nothing.
// runRestore asks for the password, saves a copy of the platform as it is now, then writes the plan in small groups.
// Nothing is ever deleted: a record made after the backup stays. Running the same restore again is safe.

type Doc = Record<string, unknown>;
type Data = Record<string, Record<string, Doc>>;
export type RestoreMode = 'missing' | 'replace';

/** Records that belong to one participant in one course. */
const PERSONAL = ['submissions', 'grades', 'allowance', 'history', 'attempts', 'results', 'papers', 'examHistory', 'certificates', 'surveys'];
/** Put back in this order: accounts and courses first, the records that use them after. */
const ORDER = ['users', 'courses', 'cohorts', 'config', 'private', 'bank', 'keys', 'announcements', 'events', 'attendance', 'access', 'papers', ...PERSONAL.filter((c) => c !== 'papers'), 'log'];
/** History is never rewritten: an existing entry stays as it is, also with "replace". */
const APPEND_ONLY = ['history', 'examHistory', 'log'];
/** In the file for reading, but never put back: private conversations, notifications, deletion orders… */
export const NOT_RESTORED = ['chats', 'notices', 'directory', 'deletions', 'restores'];

const USER_FIELDS = ['name', 'organisation', 'email', 'status', 'createdAt', 'decidedAt', 'courses', 'wanted'];
const ids = (d: Doc) => { const c = d.courses as string[] | undefined; return c?.length ? c : ['cdo-5day']; };
const mailOf = (d?: Doc) => String(d?.email ?? '').toLowerCase();
const prefix = (id: string) => (/^[a-z0-9-]+\..+/.test(id) ? id.split('.')[0] : 'cdo');
const surveyOwner = (id: string) => (prefix(id) === 'cdo' ? id : id.slice(id.indexOf('.') + 1));

/** The participant a record belongs to. */
export const ownerOf = (coll: string, id: string, d: Doc): string | null =>
  coll === 'users' || coll === 'access' || coll === 'directory' ? id : coll === 'surveys' ? surveyOwner(id) : PERSONAL.includes(coll) ? (typeof d.uid === 'string' ? d.uid : id.split('__')[0]) : null;

/** The course space a record belongs to; null = shared by every course. */
export function spaceOfDoc(coll: string, id: string, d: Doc): string | null {
  switch (coll) {
    case 'courses': return id;
    case 'config': return id === 'catalog' || id === 'chat' ? null : id.split('.')[1] ?? 'cdo';
    case 'private': return id.split('.')[1] ?? 'cdo';
    case 'bank': return [ACCESS_DOC, PICK_DOC].includes(id.split('.')[0]) ? id.split('.')[1] ?? 'cdo' : prefix(id);
    case 'keys': case 'attendance': case 'surveys': return prefix(id);
    case 'announcements': case 'events': case 'log': case 'notices': case 'chats': case 'cohorts': return typeof d.space === 'string' ? d.space : 'cdo';
    case 'certificates': return typeof d.course === 'string' ? spaceOf(d.course) : 'cdo';
    default: return typeof d.activityId === 'string' ? prefix(d.activityId) : typeof d.examId === 'string' ? prefix(d.examId) : null;
  }
}

const each = (data: Data, f: (coll: string, id: string, d: Doc) => void) => Object.entries(data).forEach(([c, docs]) => Object.entries(docs ?? {}).forEach(([id, d]) => f(c, id, d)));
const put = (out: Data, coll: string, id: string, d: Doc) => { (out[coll] ??= {})[id] = d; };
const actsOf = (d: Doc, spaces: string[]) => Object.fromEntries(Object.entries((d.acts ?? {}) as Record<string, boolean>).filter(([a]) => spaces.includes(prefix(a))));

/** Only what belongs to these courses, with the accounts of the people who follow them or have work in them. */
export function pickCourses(data: Data, courseIds: string[]): Data {
  const spaces = courseIds.map(spaceOf), out: Data = {}, people = new Set<string>();
  each(data, (c, id, d) => {
    if (c === 'users' || c === 'directory' || c === 'deletions' || c === 'restores') return;
    if (c === 'access') { const acts = actsOf(d, spaces); if (Object.keys(acts).length) { put(out, c, id, { acts }); people.add(id); } return; }
    const sp = spaceOfDoc(c, id, d);
    // The 3-day course uses the question bank of the 5-day program.
    if (sp === null || !(spaces.includes(sp) || (c === 'bank' && sp === 'cdo' && spaces.includes('cdo-exec') && !id.startsWith('zz-')))) return;
    put(out, c, id, d);
    const o = ownerOf(c, id, d); if (o) people.add(o);
  });
  Object.entries(data.users ?? {}).forEach(([id, d]) => { if (people.has(id) || ids(d).some((x) => courseIds.includes(x))) put(out, 'users', id, d); });
  return out;
}

/** Only one recorded cohort: its entry, its participants' accounts and their records in its course. */
export function pickCohort(data: Data, cohortId: string): Data {
  const c = data.cohorts?.[cohortId]; if (!c) return {};
  const sp = String(c.space), uids = new Set(((c.members ?? []) as { uid: string }[]).map((m) => m.uid));
  const out: Data = { cohorts: { [cohortId]: c } };
  each(data, (coll, id, d) => {
    if (coll === 'users') { if (uids.has(id)) put(out, coll, id, d); return; }
    if (coll === 'access') { const acts = actsOf(d, [sp]); if (uids.has(id) && Object.keys(acts).length) put(out, coll, id, { acts }); return; }
    if (PERSONAL.includes(coll) && uids.has(ownerOf(coll, id, d) ?? '') && spaceOfDoc(coll, id, d) === sp) put(out, coll, id, d);
  });
  return out;
}

const countsOf = (data: Data) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Object.keys(v).length]));
/** A smaller backup made from a full one. */
export function scoped(b: Backup, scope: BackupScope): Backup {
  if (scope.type === 'all') return b;
  const data = scope.type === 'courses' ? pickCourses(b.data as Data, scope.courses) : pickCohort(b.data as Data, scope.id);
  return { ...b, scope, data, counts: countsOf(data) };
}

/** Reads a file: a backup, or the file downloaded for one cohort on Cohorts and reset. Throws 'not-a-backup'. */
export function readBackup(text: string): Backup {
  let x: Record<string, unknown>;
  try { x = JSON.parse(text); } catch { throw new Error('not-a-backup'); }
  const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  if (!isObj(x) || !isObj(x.data)) throw new Error('not-a-backup');
  if (x.kind === 'cdo-cohort-backup' && isObj(x.cohort)) {
    const { id, ...c } = x.cohort as Doc & { id: string; name: string; course: string };
    const data = { ...(x.data as Data), cohorts: { [id]: c } };
    x = { kind: 'cdo-backup', version: 2, at: x.at, scope: { type: 'cohort', id, name: String(c.name), course: String(c.course) }, counts: countsOf(data), skipped: [], data };
  }
  if (x.kind !== 'cdo-backup' || (x.version !== 1 && x.version !== 2)) throw new Error('not-a-backup');
  // Only known collections, whole documents and safe names.
  const data: Data = {};
  for (const [c, docs] of Object.entries(x.data as Record<string, unknown>)) {
    if (![...ORDER, ...NOT_RESTORED].includes(c) || !isObj(docs)) continue;
    data[c] = {};
    for (const [id, d] of Object.entries(docs)) if (isObj(d) && id && !id.includes('/') && !/^\.{1,2}$|^__.*__$/.test(id)) data[c][id] = d;
  }
  return { ...(x as unknown as Backup), scope: (x.scope as BackupScope) ?? { type: 'all' }, data, counts: countsOf(data) };
}

/** The courses that have something in a file. */
export function coursesIn(b: Backup): string[] {
  const s = new Set<string>();
  each(b.data as Data, (c, id, d) => { if (c !== 'users' && c !== 'log' && !NOT_RESTORED.includes(c)) { const sp = spaceOfDoc(c, id, d); if (sp) s.add(sp === 'cdo' ? 'cdo-5day' : sp); } });
  Object.values((b.data as Data).users ?? {}).forEach((d) => { if (mailOf(d) !== PROFESSOR_EMAIL) ids(d).forEach((c) => s.add(c)); });
  return [...s];
}

/** Same content, whatever the order of the fields. */
const canon = (v: unknown): string => Array.isArray(v) ? `[${v.map(canon).join()}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon((v as Doc)[k])}`).join()}}` : JSON.stringify(v) ?? 'null';

export interface Write { coll: string; id: string; data: Doc }
export interface Row { coll: string; add: number; replace: number; same: number; kept: number }
export interface Plan { writes: Write[]; rows: Row[]; missing: { uid: string; name: string }[]; moved: { name: string; email: string }[] }
export interface PlanOptions { mode: RestoreMode; scope: BackupScope; withMissing: boolean }

export function buildPlan(file: Backup, now: Backup, o: PlanOptions): Plan {
  const cur = now.data as Data, curUsers = cur.users ?? {};
  let src = (o.scope.type === 'courses' ? pickCourses(file.data as Data, o.scope.courses) : o.scope.type === 'cohort' ? pickCohort(file.data as Data, o.scope.id) : file.data) as Data;

  // Someone whose account was deleted and who registered again (same email, approved): their old records follow them.
  const moved: Plan['moved'] = [];
  const byMail = new Map(Object.entries(curUsers).filter(([, d]) => d.status === 'approved').map(([id, d]) => [mailOf(d), id]));
  const swap = new Map<string, string>();
  const old = [...Object.entries(src.users ?? {}).map(([uid, d]) => ({ uid, name: String(d.name), email: mailOf(d) })),
    ...Object.values(src.cohorts ?? {}).flatMap((c) => ((c.members ?? []) as { uid: string; name: string; email: string }[]).map((m) => ({ uid: m.uid, name: m.name, email: (m.email ?? '').toLowerCase() })))];
  for (const p of old) {
    const to = byMail.get(p.email);
    if (!curUsers[p.uid] && !swap.has(p.uid) && p.uid.length >= 20 && /^\w+$/.test(p.uid) && to && p.email !== PROFESSOR_EMAIL) { swap.set(p.uid, to); moved.push({ name: p.name, email: p.email }); }
  }
  if (swap.size) src = JSON.parse(JSON.stringify(src).replace(new RegExp([...swap.keys()].join('|'), 'g'), (x) => swap.get(x) ?? x)) as Data;

  const profs = new Set(Object.entries(src.users ?? {}).filter(([, d]) => mailOf(d) === PROFESSOR_EMAIL).map(([id]) => id));
  const names = new Map(old.map((p) => [p.uid, p.name]));
  const gone = new Map<string, string>();
  const writes: Write[] = [], rows: Row[] = [];
  const picked = o.scope.type === 'courses' ? o.scope.courses : null;
  // The 3-day course alone: the 5-day program's questions it uses are added if absent, never overwritten.
  const shared = (coll: string, id: string) => coll === 'bank' && !!picked && !picked.includes('cdo-5day') && spaceOfDoc(coll, id, {}) === 'cdo';
  for (const coll of ORDER) {
    const r: Row = { coll, add: 0, replace: 0, same: 0, kept: 0 };
    for (const [id, d0] of Object.entries(src[coll] ?? {})) {
      const owner = ownerOf(coll, id, d0);
      if (owner && (profs.has(owner) || mailOf(curUsers[owner]) === PROFESSOR_EMAIL)) continue; // the professor's own account never changes
      if (owner && !curUsers[owner]) { gone.set(owner, names.get(owner) ?? owner); if (!o.withMissing || (!src.users?.[owner])) continue; }
      const have = cur[coll]?.[id];
      let d = d0;
      if (coll === 'users') {
        d = Object.fromEntries(Object.entries(d0).filter(([k]) => USER_FIELDS.includes(k)));
        // Only some courses: a new account follows those only; an existing one keeps everything and gets them back.
        if (picked) {
          const back = ids(d0).filter((c) => picked.includes(c));
          d = have ? { ...have, ...(back.length ? { courses: [...new Set([...(have.status === 'archived' && d0.status === 'approved' ? [] : ids(have)), ...back])], status: d0.status === 'approved' ? 'approved' : have.status } : {}) }
            : back.length ? { ...d, courses: back } : { ...d, status: 'archived' };
        } else if (have) d = o.scope.type === 'cohort' ? have : { ...d, email: have.email };
        // Same enrolment written differently (an old account without a list follows the 5-day program): no change.
        if (have && !have.courses && canon(ids(d)) === canon(['cdo-5day'])) { d = { ...d }; delete d.courses; }
      }
      // Exceptions of the other courses stay.
      if (coll === 'access' && have) d = { acts: { ...(have.acts as object), ...(d.acts as object) } };
      if ((coll === 'announcements' || coll === 'events') && !d.space) d = { ...d, space: 'cdo' };
      if (!have) { r.add++; writes.push({ coll, id, data: d }); }
      else if (canon(have) === canon(d)) r.same++;
      else if (o.mode === 'missing' || APPEND_ONLY.includes(coll) || shared(coll, id)) r.kept++;
      else { r.replace++; writes.push({ coll, id, data: d }); }
    }
    if (r.add + r.replace + r.same + r.kept) rows.push(r);
  }
  return { writes, rows, moved, missing: [...gone].map(([uid, name]) => ({ uid, name })) };
}

/** Timestamps of the file ({"__ts": milliseconds}) back to database values. */
export function revive(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(revive);
  if (v && typeof v === 'object') {
    const o = v as Doc;
    if (typeof o.__ts === 'number' && Object.keys(o).length === 1) return Timestamp.fromMillis(o.__ts);
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, revive(x)]));
  }
  return v;
}

/** Groups small enough for one database request (documents and size). */
export function groups(writes: Write[], maxDocs = 200, maxBytes = 4_000_000): Write[][] {
  const out: Write[][] = []; let g: Write[] = [], size = 0;
  for (const w of writes) {
    const n = JSON.stringify(w.data).length;
    if (g.length && (g.length >= maxDocs || size + n > maxBytes)) { out.push(g); g = []; size = 0; }
    g.push(w); size += n;
  }
  if (g.length) out.push(g);
  return out;
}

export class RestoreError extends Error {
  constructor(public step: 'password' | 'copy' | 'rules' | 'write', public written = 0, public total = 0, public code = '') { super(step); }
}

/** Password → copy of the platform as it is now (saveCopy downloads it) → write. */
export async function runRestore(file: Backup, fileName: string, o: PlanOptions, password: string, saveCopy: (b: Backup) => void, onStep: (s: { step: 'copy' | 'write'; done: number; total: number }) => void) {
  const u = auth.currentUser;
  const code = (e: unknown) => String((e as { code?: string }).code ?? e);
  if (!u?.email) throw new RestoreError('password');
  try { await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password)); await u.getIdToken(true); } catch (e) { throw new RestoreError('password', 0, 0, code(e)); }
  // The open database connection still carries the older sign-in: close and open it again.
  await disableNetwork(db); await enableNetwork(db);
  onStep({ step: 'copy', done: 0, total: 0 });
  const now = await makeBackup(u.uid).catch(() => null);
  if (!now || now.skipped.length) throw new RestoreError('copy', 0, 0, now?.skipped.join(', '));
  const plan = buildPlan(file, now, o); // again, with the platform as it is this minute
  const total = plan.writes.length;
  if (!total) return { written: 0 };
  saveCopy(now);
  const ref = doc(collection(db, 'restores'));
  const scope = o.scope.type === 'courses' ? o.scope.courses.join(', ') : o.scope.type === 'cohort' ? `${o.scope.course} · ${o.scope.name}` : 'all';
  try { await setDoc(ref, { at: serverTimestamp(), by: PROFESSOR_EMAIL, file: fileName.slice(0, 200), fileAt: String(file.at ?? '').slice(0, 40), mode: o.mode, scope: scope.slice(0, 300), total, written: 0, state: 'running' }); }
  catch (e) { throw new RestoreError('rules', 0, total, code(e)); }
  let written = 0;
  onStep({ step: 'write', done: 0, total });
  try {
    for (const g of groups(plan.writes)) {
      const batch = writeBatch(db);
      g.forEach((w) => batch.set(doc(db, w.coll, w.id), revive(w.data) as Doc));
      await batch.commit();
      written += g.length; onStep({ step: 'write', done: written, total });
    }
  } catch (e) {
    await updateDoc(ref, { state: 'stopped', written, error: code(e).slice(0, 200), endedAt: serverTimestamp() }).catch(() => undefined);
    throw new RestoreError('write', written, total, code(e));
  }
  await updateDoc(ref, { state: 'done', written, endedAt: serverTimestamp() }).catch(() => undefined);
  void audit(PROFESSOR_EMAIL, 'restore backup', { details: `${fileName} · ${scope} · ${o.mode === 'replace' ? 'replace' : 'add what is missing'} · ${written} record(s)`.slice(0, 500) });
  return { written };
}
