import { useEffect, useMemo, useState } from 'react';
import {
  arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type Timestamp,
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
export interface Chat { id: string; kind: ChatKind; name?: string; aid?: string; members: string[]; createdBy: string; createdAt?: Timestamp; lastAt?: Timestamp; lastText?: string; lastFrom?: string; closed?: boolean }
export interface ChatMessage { id: string; from: string; text: string; at?: Timestamp; file?: { id: string; name: string; type: string; size: number }; deleted?: boolean }
export interface Person { id: string; name: string; organisation?: string; role: 'professor' | 'participant' }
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
  return useMemo(() => {
    const m = new Map<string, Chat>();
    [...pub, ...mine].forEach((c) => m.set(c.id, c));
    return [...m.values()].sort((a, b) => (b.lastAt?.toMillis() ?? b.createdAt?.toMillis() ?? 0) - (a.lastAt?.toMillis() ?? a.createdAt?.toMillis() ?? 0));
  }, [mine, pub]);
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
export const unreadOf = (chats: Chat[], reads: Record<string, Timestamp>, uid: string | null) =>
  chats.filter((c) => uid && c.members.includes(uid) && c.lastAt && c.lastFrom !== uid && c.lastAt.toMillis() > (reads[c.id]?.toMillis() ?? 0));

export const markRead = (uid: string, cid: string) => setDoc(doc(db, 'chatReads', uid), { reads: { [cid]: serverTimestamp() } }, { merge: true }).catch(() => undefined);

/** My entry in the directory, so others can start a chat with me. */
export const saveDirectory = (uid: string, p: { name: string; organisation?: string; role: Person['role'] }) =>
  setDoc(doc(db, 'directory', uid), { name: p.name.slice(0, 100) || '—', ...(p.organisation ? { organisation: p.organisation.slice(0, 120) } : {}), role: p.role }).catch(() => undefined);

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

export async function createGroup(me: string, g: { kind: 'public' | 'private'; name: string; aid?: string; members: string[] }): Promise<string> {
  const ref = doc(collection(db, 'chats'));
  await setDoc(ref, { kind: g.kind, name: g.name.trim().slice(0, 80), ...(g.aid ? { aid: g.aid } : {}), members: [...new Set([me, ...g.members])], createdBy: me, createdAt: serverTimestamp() });
  return ref.id;
}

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
export async function sendMessage(cid: string, me: string, text: string, file?: File | null) {
  const t = text.trim().slice(0, 4000);
  if (!t && !file) return;
  if (file && file.size > MAX_FILE) throw new Error('too-big');
  const b = writeBatch(db);
  const msg: Record<string, unknown> = { from: me, text: t, at: serverTimestamp() };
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
