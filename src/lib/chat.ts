import { ownSpace, tag } from './space';
import { useEffect, useMemo, useState } from 'react';
import {
  arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { notifyProf } from './data';

// Messages between people on the platform (rules in firestore.rules, "Messages").
// - directory/{uid}          { name, organisation, role } written by each person, so others can find them
// - chats/{cid}              direct (dm__{a}__{b}), public group (anyone can read and join) or private group (members only)
// - chats/{cid}/messages     { from, text, at, file?: { id, name, type, size }, deleted? }
// - chats/{cid}/files/{id}   { data (data URL), from, at }, loaded only when someone opens the file
// - chatReads/{uid}          { reads: { cid: time } }
// - config/chat              { profUid, muted: { uid: true } }
// The professor reads only the chats they belong to and the public groups.

export type ChatKind = 'direct' | 'public' | 'private';
export interface Chat { space?: string; id: string; kind: ChatKind; name?: string; aid?: string; members: string[]; invited?: string[]; declined?: string[]; seen?: Record<string, Timestamp>; createdBy: string; createdAt?: Timestamp; lastAt?: Timestamp; lastText?: string; lastFrom?: string; closed?: boolean }
export interface ChatMessage { id: string; from: string; text: string; at?: Timestamp; file?: { id: string; name: string; type: string; size: number }; reply?: { id: string; from: string; text: string }; reactions?: Record<string, string>; deleted?: boolean }
export interface Person { id: string; name: string; organisation?: string; role: 'professor' | 'participant'; courses?: string[] }
/** A participant is listed (to pick or invite) only in the courses they follow; no list = the CDO 5-day course. */
export const inCourse = (p: Person, courseId: string) => p.role === 'professor' || (p.courses?.length ? p.courses : ['cdo-5day']).includes(courseId);
export interface ChatCfg { profUid?: string; muted?: Record<string, boolean> }

/** Largest file that can be attached (the free plan keeps files inside the database). */
export const MAX_FILE = 700 * 1024;
export const CLASS_ID = 'class';

export const dmId = (a: string, b: string) => { const [x, y] = [a, b].sort(); return `dm__${x}__${y}`; };

function useLive<T>(make: () => ReturnType<typeof query> | null, deps: unknown[], map: (d: { id: string; data: () => unknown }) => T): T[] {
  const [v, setV] = useState<T[]>([]);
  useEffect(() => {
    const q = make();
    if (!q) { setV([]); return; }
    return onSnapshot(q, (s) => setV(s.docs.map(map)), () => setV([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return v;
}
const asChat = (d: { id: string; data: () => unknown }) => ({ id: d.id, ...(d.data() as Omit<Chat, 'id'>) });

/** Chats I belong to, plus every public group. */
export function useMyChats(uid: string | null): Chat[] {
  const mine = useLive(() => (uid ? query(collection(db, 'chats'), where('members', 'array-contains', uid)) : null), [uid], asChat);
  const pub = useLive(() => (uid ? query(collection(db, 'chats'), where('kind', '==', 'public')) : null), [uid], asChat);
  const inv = useLive(() => (uid ? query(collection(db, 'chats'), where('invited', 'array-contains', uid)) : null), [uid], asChat);
  return useMemo(() => {
    const m = new Map<string, Chat>();
    // Direct conversations follow the person in every course; groups belong to one course.
    [...inv, ...pub, ...mine].filter((c) => c.kind === 'direct' || ownSpace(c)).forEach((c) => m.set(c.id, c));
    return [...m.values()].sort((a, b) => (b.lastAt?.toMillis() ?? b.createdAt?.toMillis() ?? 0) - (a.lastAt?.toMillis() ?? a.createdAt?.toMillis() ?? 0));
  }, [mine, pub, inv]);
}

export function useMessages(cid: string | null, n = 200): ChatMessage[] {
  const v = useLive(() => (cid ? query(collection(db, 'chats', cid, 'messages'), orderBy('at', 'desc'), limit(n)) : null), [cid, n],
    (d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }));
  return useMemo(() => [...v].reverse(), [v]);
}

export function useDirectory(enabled: boolean): Person[] {
  return useLive(() => (enabled ? query(collection(db, 'directory')) : null), [enabled], (d) => ({ id: d.id, ...(d.data() as Omit<Person, 'id'>) }));
}

export function useChatCfg(enabled: boolean): ChatCfg {
  const [v, setV] = useState<ChatCfg>({});
  useEffect(() => { if (!enabled) { setV({}); return; } return onSnapshot(doc(db, 'config', 'chat'), (s) => setV((s.data() as ChatCfg) ?? {}), () => setV({})); }, [enabled]);
  return v;
}

export function useReads(uid: string | null): Record<string, Timestamp> {
  const [v, setV] = useState<Record<string, Timestamp>>({});
  useEffect(() => { if (!uid) { setV({}); return; } return onSnapshot(doc(db, 'chatReads', uid), (s) => setV((s.get('reads') as Record<string, Timestamp>) ?? {}), () => setV({})); }, [uid]);
  return v;
}

/** Chats with a message I have not read yet (only chats I belong to). */
/** Group invitations waiting for my answer. */
export const invitesOf = (chats: Chat[], uid: string | null) => chats.filter((c) => uid && c.invited?.includes(uid));

export const unreadOf = (chats: Chat[], reads: Record<string, Timestamp>, uid: string | null) =>
  chats.filter((c) => uid && c.members.includes(uid) && c.lastAt && c.lastFrom !== uid && c.lastAt.toMillis() > (reads[c.id]?.toMillis() ?? 0));

export const markRead = (uid: string, cid: string) => setDoc(doc(db, 'chatReads', uid), { reads: { [cid]: serverTimestamp() } }, { merge: true }).catch(() => undefined);

/** My entry in the directory, so others can start a chat with me. */
export const saveDirectory = (uid: string, p: { name: string; organisation?: string; role: Person['role']; courses?: string[] }) =>
  setDoc(doc(db, 'directory', uid), { name: p.name.slice(0, 100) || '—', ...(p.organisation ? { organisation: p.organisation.slice(0, 120) } : {}), role: p.role, ...(p.role === 'participant' ? { courses: p.courses ?? [] } : {}) }).catch(() => undefined);

/** Professor: tell participants who the professor is, and create the Class group once. */
export async function setupAsProfessor(uid: string) {
  await setDoc(doc(db, 'config', 'chat'), { profUid: uid }, { merge: true }).catch(() => undefined);
  const c = await getDoc(doc(db, 'chats', CLASS_ID)).catch(() => null);
  if (c && !c.exists()) await setDoc(doc(db, 'chats', CLASS_ID), { kind: 'public', name: 'Class', members: [uid], createdBy: uid, createdAt: serverTimestamp() }).catch(() => undefined);
}

export async function openDirect(me: string, other: string): Promise<string> {
  const id = dmId(me, other);
  const s = await getDoc(doc(db, 'chats', id));
  if (!s.exists()) await setDoc(doc(db, 'chats', id), { kind: 'direct', members: [me, other].sort(), createdBy: me, createdAt: serverTimestamp() });
  return id;
}

/** A group starts with its creator; the others receive an invitation they accept or decline. */
export async function createGroup(me: string, g: { kind: 'public' | 'private'; name: string; aid?: string; members: string[] }): Promise<string> {
  const ref = doc(collection(db, 'chats'));
  const invited = [...new Set(g.members)].filter((x) => x !== me);
  await setDoc(ref, { kind: g.kind, ...tag(), name: g.name.trim().slice(0, 80), ...(g.aid ? { aid: g.aid } : {}), members: [me], ...(invited.length ? { invited } : {}), createdBy: me, createdAt: serverTimestamp() });
  return ref.id;
}
export const inviteToGroup = (cid: string, ids: string[]) => updateDoc(doc(db, 'chats', cid), { invited: arrayUnion(...ids), declined: arrayRemove(...ids) });
export const cancelInvite = (cid: string, id: string) => updateDoc(doc(db, 'chats', cid), { invited: arrayRemove(id) });
export async function acceptInvite(cid: string, me: string) {
  await updateDoc(doc(db, 'chats', cid), { members: arrayUnion(me), invited: arrayRemove(me) });
  await sendMessage(cid, me, '👋 joined the group').catch(() => undefined);
}
export const declineInvite = (cid: string, me: string) => updateDoc(doc(db, 'chats', cid), { invited: arrayRemove(me), declined: arrayUnion(me), [`seen.${me}`]: serverTimestamp() });

/** Read ticks: the time I last saw this chat (members only). */
export const markSeen = (cid: string, me: string) => updateDoc(doc(db, 'chats', cid), { [`seen.${me}`]: serverTimestamp() }).catch(() => undefined);

// "Typing…": chats/{cid}/typing/{uid} { at }, written at most every 3 seconds while typing.
const lastTyping: Record<string, number> = {};
export const setTyping = (cid: string, me: string) => {
  const now = Date.now();
  if (now - (lastTyping[cid] ?? 0) < 3000) return;
  lastTyping[cid] = now;
  void setDoc(doc(db, 'chats', cid, 'typing', me), { at: serverTimestamp() }).catch(() => undefined);
};
export const stopTyping = (cid: string) => { lastTyping[cid] = 0; };
/** Who else is typing in this chat now. */
export function useTyping(cid: string | null, me: string | null, enabled: boolean): string[] {
  const [v, setV] = useState<Record<string, number>>({});
  const [, tick] = useState(0);
  useEffect(() => {
    if (!cid || !enabled) { setV({}); return; }
    return onSnapshot(collection(db, 'chats', cid, 'typing'), (s) => setV(Object.fromEntries(s.docs.map((d) => [d.id, (d.get('at') as Timestamp | null)?.toMillis() ?? Date.now()]))), () => setV({}));
  }, [cid, enabled]);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 2000); return () => clearInterval(t); }, []);
  const now = Date.now();
  return Object.entries(v).filter(([u, t]) => u !== me && now - t < 6000).map(([u]) => u);
}

/** Professor: list every approved participant in the directory, so anyone can find them. */
export async function syncDirectory(members: { id: string; name: string; organisation?: string; courses?: string[] }[], have: Person[]) {
  for (const m of members) {
    const p = have.find((x) => x.id === m.id);
    if (p && p.name === m.name && (p.organisation ?? '') === (m.organisation ?? '') && (p.courses ?? []).join() === (m.courses ?? []).join()) continue;
    if (p?.role === 'professor') continue;
    await setDoc(doc(db, 'directory', m.id), { name: (m.name || '—').slice(0, 100), ...(m.organisation ? { organisation: m.organisation.slice(0, 120) } : {}), role: 'participant', courses: m.courses ?? [] }).catch(() => undefined);
  }
}

export const react = (cid: string, mid: string, me: string, emoji: string | null) =>
  updateDoc(doc(db, 'chats', cid, 'messages', mid), { [`reactions.${me}`]: emoji ?? deleteField() });

export const joinGroup = (cid: string, me: string) => updateDoc(doc(db, 'chats', cid), { members: arrayUnion(me) });
export const leaveGroup = (cid: string, me: string) => updateDoc(doc(db, 'chats', cid), { members: arrayRemove(me) });
export const updateGroup = (cid: string, patch: { name?: string; aid?: string | null; closed?: boolean; add?: string[]; remove?: string[] }) => {
  const p: Record<string, ReturnType<typeof arrayUnion> | string | boolean> = {};
  if (patch.name !== undefined) p.name = patch.name.trim().slice(0, 80);
  if (patch.aid !== undefined) p.aid = patch.aid ?? '';
  if (patch.closed !== undefined) p.closed = patch.closed;
  if (patch.add?.length) p.members = arrayUnion(...patch.add);
  if (patch.remove?.length) p.members = arrayRemove(...patch.remove);
  return updateDoc(doc(db, 'chats', cid), p);
};
export const deleteGroup = (cid: string) => deleteDoc(doc(db, 'chats', cid));
export const setMuted = (uid: string, on: boolean) => setDoc(doc(db, 'config', 'chat'), { muted: { [uid]: on } }, { merge: true });

const readAsDataUrl = (f: File) => new Promise<string>((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => ko(r.error); r.readAsDataURL(f); });

/** Sends a message (and its file, if any) and updates the chat preview, all at once. */
export async function sendMessage(cid: string, me: string, text: string, file?: File | null, reply?: { id: string; from: string; text: string }) {
  const t = text.trim().slice(0, 4000);
  if (!t && !file) return;
  if (file && file.size > MAX_FILE) throw new Error('too-big');
  const b = writeBatch(db);
  const msg: Record<string, unknown> = { from: me, text: t, at: serverTimestamp(), ...(reply ? { reply: { id: reply.id, from: reply.from, text: reply.text.slice(0, 200) } } : {}) };
  stopTyping(cid);
  if (file) {
    const fref = doc(collection(db, 'chats', cid, 'files'));
    b.set(fref, { data: await readAsDataUrl(file), from: me, at: serverTimestamp() });
    msg.file = { id: fref.id, name: file.name.slice(0, 200), type: (file.type || 'application/octet-stream').slice(0, 100), size: file.size };
  }
  b.set(doc(collection(db, 'chats', cid, 'messages')), msg);
  b.update(doc(db, 'chats', cid), { lastAt: serverTimestamp(), lastText: (t || `📎 ${file?.name ?? ''}`).slice(0, 140), lastFrom: me });
  await b.commit();
}

export async function deleteMessage(cid: string, m: ChatMessage) {
  await setDoc(doc(db, 'chats', cid, 'messages', m.id), { from: m.from, text: '', at: m.at, deleted: true });
  if (m.file) await deleteDoc(doc(db, 'chats', cid, 'files', m.file.id)).catch(() => undefined);
}

/** Loads an attached file (data URL). */
export async function loadFile(cid: string, id: string): Promise<string | null> {
  const s = await getDoc(doc(db, 'chats', cid, 'files', id));
  return s.exists() ? String(s.get('data')) : null;
}

/** Sends one message to the professor's notifications. */
export const reportMessage = (me: string, chatName: string, author: string, text: string) =>
  notifyProf(me, 'report', {
    en: `reported a message from ${author} in "${chatName}": "${text.slice(0, 160)}"`,
    fr: `a signalé un message de ${author} dans « ${chatName} » : « ${text.slice(0, 160)} »`,
  }, '/messages');
