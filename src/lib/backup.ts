import { collection, doc, getDoc, getDocs, query, where, Timestamp, type DocumentData } from 'firebase/firestore';
import { courses } from '../data/courses';
import { db } from './firebase';

// Backup for the professor: every document the professor is allowed to read, saved as one JSON file on the
// professor's own computer. Read only: nothing is written to the database. lib/restore.ts keeps only some courses or one
// cohort of it, and puts a file back.
// Private messages between participants are not readable by the professor (by design) and are not in it.
// Sign-in accounts (passwords) live in Firebase Authentication, not in the database, and are not in it either.

export const BACKUP_COLLECTIONS = [
  'users', 'config', 'private', 'announcements', 'deletions', 'events', 'surveys', 'allowance', 'history', 'log',
  'attendance', 'access', 'submissions', 'grades', 'directory', 'notices', 'keys', 'bank', 'papers', 'attempts',
  'examHistory', 'results', 'certificates', 'courses', 'cohorts',
] as const;

/** Firestore values to plain JSON; timestamps become {"__ts": milliseconds} so a restore can rebuild them. */
export function plain(v: unknown): unknown {
  if (v instanceof Timestamp) return { __ts: v.toMillis() };
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as DocumentData).map(([k, x]) => [k, plain(x)]));
  return v;
}

export type BackupScope = { type: 'all' } | { type: 'courses'; courses: string[] } | { type: 'cohort'; id: string; name: string; course: string };
/** Version 1 (before December 24, 2026) had no scope, builder courses, cohorts nor private links of the other courses. */
export type Backup = { kind: 'cdo-backup'; version: 1 | 2; at: string; scope?: BackupScope; counts: Record<string, number>; skipped: string[]; data: Record<string, Record<string, unknown>> };

export async function makeBackup(uid: string, onStep?: (name: string) => void): Promise<Backup> {
  const data: Backup['data'] = {};
  const counts: Record<string, number> = {};
  const skipped: string[] = [];
  for (const name of BACKUP_COLLECTIONS) {
    onStep?.(name);
    if (name === 'private') { // one document per course (private/links, private/links.<course>): they cannot be listed
      data[name] = {};
      for (const id of ['links', ...courses.map((c) => c.id).filter((c) => c !== 'cdo-5day').map((c) => `links.${c}`)]) {
        const d = await getDoc(doc(db, 'private', id)).catch(() => null);
        if (!d) skipped.push(`private/${id}`);
        if (d?.exists()) data[name][id] = plain(d.data());
      }
      counts[name] = Object.keys(data[name]).length; continue;
    }
    const snap = await getDocs(collection(db, name)).catch(() => null);
    if (!snap) { skipped.push(name); continue; }
    data[name] = Object.fromEntries(snap.docs.map((d) => [d.id, plain(d.data())]));
    counts[name] = snap.size;
  }
  // Chats the professor can read: their own conversations, public groups and groups they are invited to, with their messages.
  onStep?.('chats');
  const seen = new Map<string, DocumentData>();
  for (const q of [where('members', 'array-contains', uid), where('kind', '==', 'public'), where('invited', 'array-contains', uid)]) {
    const s = await getDocs(query(collection(db, 'chats'), q)).catch(() => null);
    s?.docs.forEach((d) => seen.set(d.id, d.data()));
  }
  data.chats = {};
  let msgs = 0;
  for (const [id, c] of seen) {
    const sub: Record<string, Record<string, unknown>> = {};
    for (const s of ['messages', 'files']) {
      const r = await getDocs(collection(db, 'chats', id, s)).catch(() => null);
      sub[s] = Object.fromEntries((r?.docs ?? []).map((d) => [d.id, plain(d.data())]));
      if (s === 'messages') msgs += r?.size ?? 0;
    }
    data.chats[id] = { ...(plain(c) as object), __sub: sub };
  }
  counts.chats = seen.size; counts.chatMessages = msgs;
  return { kind: 'cdo-backup', version: 2, at: new Date().toISOString(), scope: { type: 'all' }, counts, skipped, data };
}

export function downloadJson(name: string, value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
