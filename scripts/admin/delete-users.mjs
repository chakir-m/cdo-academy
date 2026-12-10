// Permanently deletes the participants the professor queued in deletions/{uid} (Registrations → Delete permanently):
// their sign-in account (Firebase Authentication) and every document about them, then the queue entry.
// Runs with the service-account key from the GitHub secret FIREBASE_SERVICE_ACCOUNT (Admin SDK: security rules do
// not apply, which is why the browser cannot do this part on the free plan).
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldPath, FieldValue } from 'firebase-admin/firestore';

const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!sa) { console.log('Secret FIREBASE_SERVICE_ACCOUNT is not set: nothing to do.'); process.exit(0); }
initializeApp({ credential: cert(JSON.parse(sa)) });
const db = getFirestore();
const auth = getAuth();

const queue = await db.collection('deletions').get();
if (queue.empty) { console.log('No account to delete.'); process.exit(0); }

const delAll = async (snap) => { for (const d of snap.docs) await d.ref.delete(); return snap.size; };
// Documents whose id starts with "<uid>__" (submissions, grades, attempts, results, papers, history, ...).
const byPrefix = (coll, uid) => db.collection(coll).orderBy(FieldPath.documentId()).startAt(`${uid}__`).endAt(`${uid}__`).get();

for (const q of queue.docs) {
  const uid = q.id;
  let n = 0;
  for (const c of ['users', 'directory', 'chatReads', 'prefs', 'access', 'surveys']) { const r = db.collection(c).doc(uid); if ((await r.get()).exists) { await r.delete(); n++; } }
  for (const c of ['submissions', 'grades', 'allowance', 'history', 'attempts', 'results', 'papers', 'examHistory']) n += await delAll(await byPrefix(c, uid));
  for (const [c, f] of [['certificates', 'uid'], ['notices', 'uid'], ['notices', 'from'], ['log', 'uid']]) n += await delAll(await db.collection(c).where(f, '==', uid).get());
  // Attendance sheets keep one mark (and note) per participant.
  for (const s of (await db.collection('attendance').get()).docs) {
    const patch = {};
    if (s.get('marks')?.[uid] !== undefined) patch[`marks.${uid}`] = FieldValue.delete();
    if (s.get('notes')?.[uid] !== undefined) patch[`notes.${uid}`] = FieldValue.delete();
    if (Object.keys(patch).length) { await s.ref.update(patch); n++; }
  }
  // Messages: their private chats go entirely; in groups, their messages, files and membership go.
  for (const c of (await db.collection('chats').get()).docs) {
    const d = c.data();
    if (d.kind === 'direct' && (d.members ?? []).includes(uid)) { await db.recursiveDelete(c.ref); n++; continue; }
    n += await delAll(await c.ref.collection('messages').where('from', '==', uid).get());
    n += await delAll(await c.ref.collection('files').where('from', '==', uid).get());
    const t = c.ref.collection('typing').doc(uid); if ((await t.get()).exists) await t.delete();
    const touched = ['members', 'invited', 'declined'].some((k) => (d[k] ?? []).includes(uid)) || d.seen?.[uid] !== undefined || d.lastFrom === uid;
    if (touched) await c.ref.update({ members: FieldValue.arrayRemove(uid), invited: FieldValue.arrayRemove(uid), declined: FieldValue.arrayRemove(uid), [`seen.${uid}`]: FieldValue.delete(), ...(d.lastFrom === uid ? { lastText: '', lastFrom: FieldValue.delete() } : {}) });
  }
  try { await auth.deleteUser(uid); console.log(`${uid}: sign-in account deleted.`); }
  catch (e) { console.log(`${uid}: no sign-in account (${e.code ?? e.message}).`); }
  await q.ref.delete();
  console.log(`${uid}: ${n} documents removed.`);
}
