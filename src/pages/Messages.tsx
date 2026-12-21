import { courseNow } from '../lib/space';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Ban, Check, CheckCheck, Download, Eye, File as FileIcon, Flag, Globe2, Hash, Loader2, Lock, LogOut, Maximize2, MessagesSquare, Minimize2,
  Paperclip, Plus, Reply, Search, Send, Settings2, Smile, SmilePlus, Trash2, UserPlus, Users, X,
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useAuth } from '../lib/auth';
import { DEMO, useSession } from '../lib/session';
import { activities, activityById } from '../data/activities';
import {
  CLASS_ID, MAX_FILE, acceptInvite, cancelInvite, createGroup, declineInvite, deleteGroup, deleteMessage, invitesOf, inviteToGroup, joinGroup, leaveGroup, loadFile,
  markRead, markSeen, openDirect, react, reportMessage, saveDirectory, sendMessage, setMuted, setTyping, setupAsProfessor, syncDirectory, unreadOf, updateGroup,
  inCourse, useChatCfg, useDirectory, useMessages, useMyChats, useReads, useTyping, type Chat, type ChatMessage, type Person,
} from '../lib/chat';
import { Button, Card, PageHeader, cx } from '../components/ui';

const EMOJIS = ['😀', '😂', '😊', '😉', '😍', '🤔', '😅', '😎', '🙏', '👍', '👎', '👏', '🙌', '💪', '🤝', '👀', '✅', '❌', '⚠️', '❓', '💡', '🔥', '🎉', '🚀', '⭐', '❤️', '💯', '📌', '📎', '📝', '📊', '🔒', '🔓', '🛡️', '🐞', '💻', '🖥️', '🌐', '🔍', '⏰', '☕', '🎯'];
const QUICK = ['👍', '❤️', '😂', '😮', '🙏', '✅'];
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || '?';
const kb = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
type Pick = (x: { en: string; fr: string }) => string;
const errCode = (e: unknown) => String((e as { code?: string }).code ?? e);

/** Everything Messages needs, shared by the page and the floating chat. */
function useChatData(live: boolean) {
  const { uid, role, userName, members } = useSession();
  const a = useAuth();
  const { pick } = useI18n();
  const chats = useMyChats(live ? uid : null);
  const people = useDirectory(live);
  const cfg = useChatCfg(live);
  const reads = useReads(live ? uid : null);
  const prof = role === 'professor';
  // My directory entry (so others can find me), and the professor's one-time setup.
  useEffect(() => {
    if (!live || !uid) return;
    void saveDirectory(uid, { name: a.profile?.name ?? userName, organisation: a.profile?.organisation, role: prof ? 'professor' : 'participant', courses: a.profile?.courses });
    if (prof) void setupAsProfessor(uid);
  }, [live, uid, prof, a.profile?.name, a.profile?.organisation, a.profile?.courses?.join(), userName]);
  // The professor lists every approved participant in the directory, so everyone can be found and invited.
  const synced = useRef('');
  useEffect(() => {
    if (!live || !prof || !members.length) return;
    const k = members.map((m) => `${m.id}:${m.status}:${m.name}:${m.organisation}:${(m.courses ?? []).join()}`).join('|') + `#${people.length}`;
    if (synced.current === k) return;
    synced.current = k;
    void syncDirectory(members.filter((m) => m.status === 'approved'), people);
  }, [live, prof, members, people]);
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? (id === uid ? userName : pick({ en: 'Someone', fr: 'Quelqu’un' }));
  const title = (c: Chat) => c.kind === 'direct' ? nameOf(c.members.find((m) => m !== uid) ?? uid ?? '') : c.id === CLASS_ID ? pick({ en: 'Class (everyone)', fr: 'Classe (tout le monde)' }) : c.name || pick({ en: 'Group', fr: 'Groupe' });
  // People shown to pick or invite: those who follow the selected course (names of existing chat members still resolve).
  const course = courseNow();
  const pickable = useMemo(() => people.filter((p) => inCourse(p, course)), [people, course]);
  return { chats, people, pickable, cfg, reads, nameOf, title, prof };
}

/** Chat list + conversation. compact = one pane at a time (floating chat). */
function ChatShell({ cid, setCid, compact, newGroupAid, onNewGroupDone }: { cid: string | null; setCid: (c: string | null) => void; compact?: boolean; newGroupAid?: string | null; onNewGroupDone?: () => void }) {
  const { pick } = useI18n();
  const { uid, myActIds } = useSession();
  const live = !DEMO && !!uid;
  const { chats, people, pickable, cfg, reads, nameOf, title, prof } = useChatData(live);
  const [q, setQ] = useState('');
  const [modal, setModal] = useState<null | 'direct' | 'group'>(null);
  const [err, setErr] = useState('');
  useEffect(() => { if (newGroupAid !== undefined && newGroupAid !== null) setModal('group'); }, [newGroupAid]);
  const unread = new Set(unreadOf(chats, reads, uid).map((c) => c.id));
  const invites = invitesOf(chats, uid);
  const visible = chats.filter((c) => !c.invited?.includes(uid ?? '') && (prof || !c.aid || myActIds.has(c.aid) || c.members.includes(uid ?? '')) && (!q || title(c).toLowerCase().includes(q.toLowerCase())));
  const mine = visible.filter((c) => c.members.includes(uid ?? ''));
  const toJoin = visible.filter((c) => !c.members.includes(uid ?? ''));
  const current = chats.find((c) => c.id === cid && (c.members.includes(uid ?? '') || c.kind === 'public')) ?? null;
  const run = (p: Promise<unknown>) => { setErr(''); p.catch((e) => setErr(errCode(e))); };

  const item = (c: Chat) => (
    <li key={c.id}>
      <button onClick={() => setCid(c.id)} data-chat={c.id} className={cx('flex w-full items-center gap-3 px-3 py-2.5 text-left', c.id === cid ? 'bg-accent-soft' : 'hover:bg-raised')}>
        <ChatAvatar c={c} label={title(c)} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5"><span className={cx('truncate text-sm', unread.has(c.id) ? 'font-bold' : 'font-semibold')}>{title(c)}</span>
            {c.aid && <span className="shrink-0 rounded bg-raised px-1 font-mono text-[10px] text-muted">{c.aid}</span>}
            {c.closed && <Lock size={12} className="shrink-0 text-muted" aria-label={pick({ en: 'closed', fr: 'fermé' })} />}
            {c.lastAt && <span className="ml-auto shrink-0 text-[11px] text-muted">{shortTime(c.lastAt.toMillis(), pick)}</span>}</span>
          <span className="block truncate text-xs text-muted">{c.lastText ? `${c.lastFrom === uid ? pick({ en: 'You: ', fr: 'Vous : ' }) : c.kind !== 'direct' && c.lastFrom ? `${nameOf(c.lastFrom).split(' ')[0]}: ` : ''}${c.lastText}` : kindLabel(c.kind, pick)}</span>
        </span>
        {unread.has(c.id) && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-600" aria-label={pick({ en: 'unread', fr: 'non lu' })} />}
      </button>
    </li>);

  const list = (
    <div className={cx('flex min-h-0 flex-col border-line', !compact && 'md:border-r', cid && (compact ? 'hidden' : 'hidden md:flex'))}>
      <div className="flex items-center gap-2 border-b border-line p-3">
        <label className="relative flex-1"><Search size={15} className="absolute left-2.5 top-2.5 text-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick({ en: 'Search', fr: 'Rechercher' })} aria-label={pick({ en: 'Search chats', fr: 'Rechercher une discussion' })} className="w-full rounded-lg border border-line bg-bg py-2 pl-8 pr-2 text-sm" /></label>
        <button onClick={() => setModal('direct')} title={pick({ en: 'New chat', fr: 'Nouvelle discussion' })} aria-label={pick({ en: 'New chat', fr: 'Nouvelle discussion' })} className="rounded-lg border border-line p-2 hover:bg-raised"><Plus size={16} /></button>
        <button onClick={() => setModal('group')} title={pick({ en: 'New group', fr: 'Nouveau groupe' })} aria-label={pick({ en: 'New group', fr: 'Nouveau groupe' })} className="rounded-lg border border-line p-2 hover:bg-raised"><Users size={16} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {err && <p role="alert" className="px-3 pt-2 text-xs text-red-600">{err}</p>}
        {invites.length > 0 && <div className="border-b border-line bg-accent-soft/40" data-invites>
          <div className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-accent">{pick({ en: 'Invitations', fr: 'Invitations' })}</div>
          <ul>{invites.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm" data-invite={c.name}>
              <ChatAvatar c={c} label={title(c)} />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{title(c)}{c.aid && <span className="ml-1 font-mono text-[10px] text-muted">{c.aid}</span>}</span>
                <span className="block truncate text-xs text-muted">{pick({ en: `${nameOf(c.createdBy)} invites you`, fr: `${nameOf(c.createdBy)} vous invite` })} · {kindLabel(c.kind, pick)}</span></span>
              <Button className="px-2.5 py-1" onClick={() => run(acceptInvite(c.id, uid!).then(() => setCid(c.id)))}><Check size={15} /> {pick({ en: 'Accept', fr: 'Accepter' })}</Button>
              <Button variant="secondary" className="px-2.5 py-1" onClick={() => run(declineInvite(c.id, uid!))}>{pick({ en: 'Decline', fr: 'Refuser' })}</Button>
            </li>))}</ul>
        </div>}
        {mine.length === 0 && toJoin.length === 0 && !invites.length && <p className="p-4 text-sm text-muted">{pick({ en: 'No chat yet. Start one with + or create a group.', fr: 'Aucune discussion. Commencez avec + ou créez un groupe.' })}</p>}
        <ul className="divide-y divide-line">{mine.map(item)}</ul>
        {toJoin.length > 0 && <><div className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-muted">{pick({ en: 'Public groups you can join', fr: 'Groupes publics à rejoindre' })}</div><ul className="divide-y divide-line">{toJoin.map(item)}</ul></>}
      </div>
    </div>);

  return (
    <>
      <div className={cx('grid h-full min-h-0 overflow-hidden', !compact && 'md:grid-cols-[19rem_minmax(0,1fr)]')}>
        {list}
        <div className={cx('min-h-0 min-w-0', !cid && (compact ? 'hidden' : 'hidden md:block'))}>
          {current && uid ? <Conversation key={current.id} c={current} me={uid} title={title(current)} people={people} nameOf={nameOf} muted={!!cfg.muted?.[uid]} mutedMap={cfg.muted ?? {}} compact={compact}
            onBack={() => setCid(null)} onGone={() => setCid(null)} onRead={() => { void markRead(uid, current.id); if (current.members.includes(uid)) void markSeen(current.id, uid); }} />
            : <div className="grid h-full place-items-center p-6 text-center text-sm text-muted">{cid ? <Loader2 className="animate-spin" /> : pick({ en: 'Choose a chat, or start a new one.', fr: 'Choisissez une discussion, ou commencez-en une.' })}</div>}
        </div>
      </div>
      {modal === 'direct' && uid && <PeoplePicker title={pick({ en: 'New chat', fr: 'Nouvelle discussion' })} people={pickable.filter((p) => p.id !== uid)} single onClose={() => setModal(null)}
        onPick={async ([id]) => { setModal(null); try { setCid(await openDirect(uid, id)); } catch (e) { setErr(errCode(e)); } }} />}
      {modal === 'group' && uid && <GroupForm people={pickable.filter((p) => p.id !== uid)} prof={prof} aid0={newGroupAid ?? ''} myActIds={myActIds}
        onClose={() => { setModal(null); onNewGroupDone?.(); }}
        onCreate={async (g) => { try { const id = await createGroup(uid, g); setModal(null); onNewGroupDone?.(); setCid(id); } catch (e) { setErr(errCode(e)); } }} />}
    </>
  );
}

/** Messages page (#/messages?c=chatId, ?new=group&aid=P4-2). */
export default function MessagesPage() {
  const { pick } = useI18n();
  const [sp, setSp] = useSearchParams();
  if (DEMO) return (<><PageHeader title={pick({ en: 'Messages', fr: 'Messages' })} /><Card className="max-w-read p-6 text-sm text-muted">{pick({ en: 'Messages work only with real accounts. In the live platform, participants and the professor chat here, one to one or in groups.', fr: 'La messagerie fonctionne seulement avec de vrais comptes. Sur la plateforme réelle, participants et professeur échangent ici, en direct ou en groupe.' })}</Card></>);
  return (
    <>
      <PageHeader title={pick({ en: 'Messages', fr: 'Messages' })}><span className="hidden sm:inline">{pick({ en: 'Chat one to one or in groups, and work together on an activity. Files up to 700 KB; share bigger ones as a link.', fr: 'Échangez en direct ou en groupe, et travaillez ensemble sur une activité. Fichiers jusqu’à 700 Ko ; partagez les plus gros par un lien.' })}</span></PageHeader>
      <Card className="h-[calc(100dvh-11.5rem)] min-h-[26rem] overflow-hidden sm:h-[calc(100dvh-16rem)]">
        <ChatShell cid={sp.get('c')} setCid={(c) => setSp(c ? { c } : {})} newGroupAid={sp.get('new') === 'group' ? sp.get('aid') ?? '' : null}
          onNewGroupDone={() => { if (sp.get('new')) setSp(sp.get('c') ? { c: sp.get('c')! } : {}); }} />
      </Card>
    </>
  );
}

const kindLabel = (k: Chat['kind'], pick: Pick) =>
  k === 'direct' ? pick({ en: 'Private chat', fr: 'Discussion privée' }) : k === 'public' ? pick({ en: 'Public group', fr: 'Groupe public' }) : pick({ en: 'Private group', fr: 'Groupe privé' });
const dayKey = (ms: number) => new Date(ms).toDateString();
function dayLabel(ms: number, pick: Pick, lang: string) {
  const d = new Date(ms); const today = new Date(); const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return pick({ en: 'Today', fr: 'Aujourd’hui' });
  if (d.toDateString() === y.toDateString()) return pick({ en: 'Yesterday', fr: 'Hier' });
  return d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}
function shortTime(ms: number, pick: Pick) {
  const d = new Date(ms); const today = new Date();
  if (d.toDateString() === today.toDateString()) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return pick({ en: 'Yesterday', fr: 'Hier' });
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

function ChatAvatar({ c, label }: { c: Chat; label: string }) {
  const Icon = c.aid ? Hash : c.kind === 'public' ? Globe2 : Users;
  return c.kind === 'direct'
    ? <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-pink-500 text-xs font-bold text-white">{initials(label)}</span>
    : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Icon size={17} /></span>;
}

function Conversation({ c, me, title, people, nameOf, muted, mutedMap, compact, onBack, onGone, onRead }: {
  c: Chat; me: string; title: string; people: Person[]; nameOf: (id: string) => string; muted: boolean; mutedMap: Record<string, boolean>; compact?: boolean;
  onBack: () => void; onGone: () => void; onRead: () => void;
}) {
  const { pick, lang } = useI18n();
  const { role } = useSession();
  const prof = role === 'professor';
  const msgs = useMessages(c.id);
  const member = c.members.includes(me);
  const typing = useTyping(c.id, me, member);
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [emoji, setEmoji] = useState(false);
  const [reply, setReply] = useState<ChatMessage | null>(null);
  const [reacting, setReacting] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [manage, setManage] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const ta = useRef<HTMLTextAreaElement>(null);
  const fileIn = useRef<HTMLInputElement>(null);
  const canManage = c.kind !== 'direct' && (c.createdBy === me || prof);
  const last = msgs[msgs.length - 1]?.id;
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); onRead(); }, [last]); // eslint-disable-line react-hooks/exhaustive-deps
  const otherIsProf = c.kind === 'direct' && people.find((p) => p.id === c.members.find((m) => m !== me))?.role === 'professor';
  const who = c.kind === 'public'
    ? pick({ en: 'Public group: everyone in the course can read it, including the professor.', fr: 'Groupe public : tout le monde dans le cours peut le lire, y compris le professeur.' })
    : c.kind === 'private' ? pick({ en: `Private group: only its ${c.members.length} members can read it.`, fr: `Groupe privé : seuls ses ${c.members.length} membres peuvent le lire.` })
    : otherIsProf || prof ? pick({ en: 'Private chat: only you two can read it.', fr: 'Discussion privée : vous seuls pouvez la lire.' })
    : pick({ en: 'Private chat: only you two can read it. The professor cannot see it.', fr: 'Discussion privée : vous seuls pouvez la lire. Le professeur ne la voit pas.' });
  const typingLine = typing.length ? (c.kind === 'direct' ? pick({ en: 'typing…', fr: 'écrit…' }) : `${typing.map((u) => nameOf(u).split(' ')[0]).join(', ')} ${typing.length > 1 ? pick({ en: 'are typing…', fr: 'écrivent…' }) : pick({ en: 'is typing…', fr: 'écrit…' })}`) : '';

  const send = async () => {
    if (busy || (!text.trim() && !file)) return;
    setBusy(true); setErr('');
    try {
      await sendMessage(c.id, me, text, file, reply ? { id: reply.id, from: reply.from, text: (reply.text || reply.file?.name || '').slice(0, 200) } : undefined);
      setText(''); setFile(null); setEmoji(false); setReply(null); ta.current?.focus();
    } catch (e) {
      setErr((e as Error).message === 'too-big' ? pick({ en: 'This file is larger than 700 KB. Share it as a link (Drive, OneDrive…).', fr: 'Ce fichier dépasse 700 Ko. Partagez-le par un lien (Drive, OneDrive…).' }) : errCode(e));
    }
    setBusy(false);
  };
  const pickFile = (f: File | null) => {
    setErr('');
    if (f && f.size > MAX_FILE) { setErr(pick({ en: `“${f.name}” is ${kb(f.size)}: files are limited to 700 KB. Share bigger files as a link.`, fr: `« ${f.name} » fait ${kb(f.size)} : les fichiers sont limités à 700 Ko. Partagez les plus gros par un lien.` })); return; }
    setFile(f);
  };
  const addEmoji = (e: string) => {
    const el = ta.current; const s = el?.selectionStart ?? text.length, t = el?.selectionEnd ?? text.length;
    setText(text.slice(0, s) + e + text.slice(t));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(s + e.length, s + e.length); });
  };
  const time = (m: ChatMessage) => m.at ? m.at.toDate().toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) : '…';
  // Read ticks on my messages: ✓ sent, ✓✓ seen by someone, ✓✓ in blue when everyone has seen it.
  const others = c.members.filter((x) => x !== me);
  const seenBy = (m: ChatMessage) => (m.at ? others.filter((x) => (c.seen?.[x]?.toMillis() ?? 0) >= m.at!.toMillis()).length : 0);
  const blocked = c.closed ? pick({ en: 'This group is closed: you can read it but not post.', fr: 'Ce groupe est fermé : vous pouvez le lire mais pas écrire.' })
    : muted ? pick({ en: 'The professor has paused your messages.', fr: 'Le professeur a suspendu vos messages.' }) : '';

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <button onClick={onBack} className={cx('rounded-lg p-1.5 hover:bg-raised', !compact && 'md:hidden')} aria-label={pick({ en: 'Back to chats', fr: 'Retour aux discussions' })}><ArrowLeft size={18} /></button>
        <ChatAvatar c={c} label={title} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 font-semibold"><span className="truncate">{title}</span>{c.aid && <Link to={`/course/${courseNow()}/activity/${c.aid}`} className="shrink-0 rounded bg-raised px-1.5 font-mono text-[11px] text-accent">{c.aid}</Link>}</div>
          {typingLine ? <div className="text-xs font-medium text-ok" data-typing>{typingLine}</div>
            : <div className="flex items-start gap-1 text-xs text-muted" data-visibility><Eye size={12} className="mt-0.5 shrink-0" aria-hidden /><span className={cx(compact && 'line-clamp-1')}>{who}</span></div>}
        </div>
        {c.kind !== 'direct' && <button onClick={() => setManage(!manage)} className={cx('rounded-lg p-2 hover:bg-raised', manage && 'bg-raised')} aria-label={pick({ en: 'Group details', fr: 'Détails du groupe' })} title={pick({ en: 'Group details', fr: 'Détails du groupe' })}><Settings2 size={17} /></button>}
      </div>
      {manage && <GroupPanel c={c} me={me} people={people} nameOf={nameOf} canManage={canManage} mutedMap={mutedMap} onGone={onGone} />}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3" aria-live="polite" onClick={() => setReacting(null)}>
        {msgs.length === 0 && <p className="py-8 text-center text-sm text-muted">{pick({ en: 'No message yet. Say hello 👋', fr: 'Aucun message. Dites bonjour 👋' })}</p>}
        {msgs.map((m, i) => {
          const own = m.from === me; const prev = msgs[i - 1];
          const newDay = !!m.at && (!prev?.at || dayKey(prev.at.toMillis()) !== dayKey(m.at.toMillis()));
          const first = newDay || !prev || prev.from !== m.from;
          const reacts = Object.entries(m.reactions ?? {});
          const counts = reacts.reduce<Record<string, number>>((acc, [, e]) => ({ ...acc, [e]: (acc[e] ?? 0) + 1 }), {});
          const n = own ? seenBy(m) : 0;
          return (
            <div key={m.id}>
              {newDay && <div className="my-3 flex justify-center"><span className="rounded-full bg-raised px-3 py-0.5 text-[11px] font-medium text-muted" data-day>{dayLabel(m.at!.toMillis(), pick, lang)}</span></div>}
              <div className={cx('group flex flex-col', own ? 'items-end' : 'items-start')} data-msg>
                {first && !own && c.kind !== 'direct' && <span className="mb-0.5 px-1 text-xs font-semibold text-muted">{nameOf(m.from)}</span>}
                <div className={cx('max-w-[85%] rounded-2xl px-3 py-2 text-sm [overflow-wrap:anywhere]', m.deleted ? 'italic text-muted ring-1 ring-line' : own ? 'bg-brand text-white' : 'bg-raised')}>
                  {m.deleted ? pick({ en: 'Message deleted', fr: 'Message supprimé' }) : <>
                    {m.reply && <div className={cx('mb-1 rounded-lg border-l-4 px-2 py-1 text-xs', own ? 'border-white/70 bg-white/15' : 'border-accent bg-surface')} data-quote>
                      <div className="font-semibold">{m.reply.from === me ? pick({ en: 'You', fr: 'Vous' }) : nameOf(m.reply.from)}</div><div className="line-clamp-2 opacity-90">{m.reply.text}</div></div>}
                    {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
                    {m.file && <Attachment cid={c.id} f={m.file} own={own} />}
                  </>}
                </div>
                {reacts.length > 0 && !m.deleted && <div className="-mt-1.5 flex gap-1 px-2" data-reactions>{Object.entries(counts).map(([e, k]) => (
                  <button key={e} onClick={() => member && void react(c.id, m.id, me, m.reactions?.[me] === e ? null : e)} className={cx('rounded-full border bg-surface px-1.5 text-xs shadow-sm', m.reactions?.[me] === e ? 'border-accent' : 'border-line')} title={reacts.filter(([, x]) => x === e).map(([u]) => nameOf(u)).join(', ')}>{e}{k > 1 && <span className="ml-0.5 text-[10px] text-muted">{k}</span>}</button>))}</div>}
                <div className="relative mt-0.5 flex items-center gap-2 px-1 text-[11px] text-muted">
                  <span>{time(m)}</span>
                  {own && !m.deleted && (n === 0 ? <Check size={13} aria-label={pick({ en: 'sent', fr: 'envoyé' })} data-seen="0" /> : <CheckCheck size={13} className={cx(n === others.length && 'text-sky-500')} aria-label={n === others.length ? pick({ en: 'seen by everyone', fr: 'vu par tous' }) : pick({ en: `seen by ${n}`, fr: `vu par ${n}` })} data-seen={n} />)}
                  {!m.deleted && member && !blocked && <>
                    <button onClick={() => { setReply(m); ta.current?.focus(); }} className="opacity-70 hover:text-ink hover:opacity-100" aria-label={pick({ en: 'Reply', fr: 'Répondre' })} title={pick({ en: 'Reply', fr: 'Répondre' })}><Reply size={13} /></button>
                    <button onClick={(e) => { e.stopPropagation(); setReacting(reacting === m.id ? null : m.id); }} className="opacity-70 hover:text-ink hover:opacity-100" aria-label={pick({ en: 'React', fr: 'Réagir' })} title={pick({ en: 'React', fr: 'Réagir' })}><SmilePlus size={13} /></button>
                  </>}
                  {!m.deleted && own && <button onClick={() => { if (window.confirm(pick({ en: 'Delete this message?', fr: 'Supprimer ce message ?' }))) void deleteMessage(c.id, m); }} className="opacity-70 hover:text-red-600 hover:opacity-100" aria-label={pick({ en: 'Delete', fr: 'Supprimer' })}><Trash2 size={12} /></button>}
                  {!m.deleted && !own && !prof && <button onClick={() => { if (window.confirm(pick({ en: 'Report this message to the professor?', fr: 'Signaler ce message au professeur ?' }))) void reportMessage(me, title, nameOf(m.from), m.text || m.file?.name || ''); }} className="opacity-70 hover:text-red-600 hover:opacity-100" aria-label={pick({ en: 'Report to the professor', fr: 'Signaler au professeur' })} title={pick({ en: 'Report to the professor', fr: 'Signaler au professeur' })}><Flag size={12} /></button>}
                  {reacting === m.id && <div className={cx('absolute bottom-full z-10 mb-1 flex gap-0.5 rounded-full border border-line bg-surface p-1 shadow-lg', own ? 'right-0' : 'left-0')} role="dialog" aria-label={pick({ en: 'React', fr: 'Réagir' })} onClick={(e) => e.stopPropagation()}>
                    {QUICK.map((e) => <button key={e} onClick={() => { setReacting(null); void react(c.id, m.id, me, m.reactions?.[me] === e ? null : e); }} className="rounded-full px-1 text-lg hover:bg-raised">{e}</button>)}</div>}
                </div>
              </div>
            </div>);
        })}
        <div ref={end} />
      </div>
      {!member && c.kind === 'public' ? (
        <div className="border-t border-line p-3 text-center"><Button onClick={() => void joinGroup(c.id, me).catch((e) => setErr(errCode(e)))}><UserPlus size={16} /> {pick({ en: 'Join this group', fr: 'Rejoindre ce groupe' })}</Button></div>
      ) : blocked ? <div className="border-t border-line p-3 text-center text-sm text-muted">{blocked}</div> : (
        <div className="relative border-t border-line p-2">
          {err && <p role="alert" className="px-1 pb-1 text-xs text-red-600">{err}</p>}
          {reply && <div className="mb-1 flex items-start gap-2 rounded-lg border-l-4 border-accent bg-raised px-2 py-1 text-xs" data-replying><Reply size={14} className="mt-0.5 shrink-0" /><span className="min-w-0 flex-1"><b>{reply.from === me ? pick({ en: 'You', fr: 'Vous' }) : nameOf(reply.from)}</b><span className="line-clamp-1 text-muted">{reply.text || reply.file?.name}</span></span><button onClick={() => setReply(null)} aria-label={pick({ en: 'Cancel the reply', fr: 'Annuler la réponse' })}><X size={14} /></button></div>}
          {file && <div className="mb-1 flex items-center gap-2 rounded-lg bg-raised px-2 py-1 text-xs"><FileIcon size={14} /><span className="truncate">{file.name}</span><span className="text-muted">{kb(file.size)}</span><button onClick={() => setFile(null)} className="ml-auto" aria-label={pick({ en: 'Remove the file', fr: 'Retirer le fichier' })}><X size={14} /></button></div>}
          {emoji && <div className="absolute bottom-full left-2 right-2 z-10 mb-1 grid grid-cols-8 gap-1 rounded-xl border border-line bg-surface p-2 shadow-xl sm:right-auto sm:w-80" role="dialog" aria-label={pick({ en: 'Emojis', fr: 'Émojis' })}>
            {EMOJIS.map((e) => <button key={e} type="button" onClick={() => addEmoji(e)} className="rounded-md p-1 text-xl hover:bg-raised">{e}</button>)}</div>}
          <div className="flex items-end gap-1">
            <button type="button" onClick={() => setEmoji(!emoji)} className={cx('rounded-lg p-2 text-muted hover:bg-raised hover:text-ink', emoji && 'bg-raised')} aria-label={pick({ en: 'Emojis', fr: 'Émojis' })}><Smile size={19} /></button>
            <button type="button" onClick={() => fileIn.current?.click()} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-ink" aria-label={pick({ en: 'Attach a file (up to 700 KB)', fr: 'Joindre un fichier (jusqu’à 700 Ko)' })} title={pick({ en: 'Attach a file (up to 700 KB)', fr: 'Joindre un fichier (jusqu’à 700 Ko)' })}><Paperclip size={19} /></button>
            <input ref={fileIn} type="file" hidden onChange={(e) => { pickFile(e.target.files?.[0] ?? null); e.target.value = ''; }} />
            <textarea ref={ta} value={text} onChange={(e) => { setText(e.target.value); if (e.target.value) setTyping(c.id, me); }} rows={1} maxLength={4000}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } if (e.key === 'Escape') setReply(null); }}
              placeholder={pick({ en: 'Write a message…', fr: 'Écrivez un message…' })} aria-label={pick({ en: 'Message', fr: 'Message' })}
              className="max-h-32 min-h-[40px] min-w-0 flex-1 resize-none rounded-lg border border-line bg-bg px-3 py-2 text-sm" />
            <Button onClick={() => void send()} disabled={busy || (!text.trim() && !file)} className="h-10 px-3" aria-label={pick({ en: 'Send', fr: 'Envoyer' })}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}</Button>
          </div>
        </div>)}
    </div>
  );
}

function Attachment({ cid, f, own }: { cid: string; f: NonNullable<ChatMessage['file']>; own: boolean }) {
  const { pick } = useI18n();
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const img = f.type.startsWith('image/');
  const get = async () => { if (url) return url; setBusy(true); const u = await loadFile(cid, f.id).catch(() => null); setBusy(false); setUrl(u); return u; };
  const download = async () => { const u = await get(); if (!u) return; const el = document.createElement('a'); el.href = u; el.download = f.name; el.click(); };
  return (
    <div className="mt-1">
      {img && url && <img src={url} alt={f.name} className="mb-1 max-h-60 rounded-lg" />}
      <div className={cx('flex items-center gap-2 rounded-lg px-2 py-1.5', own ? 'bg-white/15' : 'bg-surface')}>
        <FileIcon size={16} className="shrink-0" /><span className="min-w-0 truncate text-xs font-medium">{f.name}</span><span className="shrink-0 text-[11px] opacity-75">{kb(f.size)}</span>
        {img && !url && <button onClick={() => void get()} className="ml-auto shrink-0 text-xs font-semibold underline">{pick({ en: 'Show', fr: 'Afficher' })}</button>}
        <button onClick={() => void download()} className={cx('shrink-0', !(img && !url) && 'ml-auto')} aria-label={pick({ en: `Download ${f.name}`, fr: `Télécharger ${f.name}` })}>{busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}</button>
      </div>
    </div>);
}

function GroupPanel({ c, me, people, nameOf, canManage, mutedMap, onGone }: { c: Chat; me: string; people: Person[]; nameOf: (id: string) => string; canManage: boolean; mutedMap: Record<string, boolean>; onGone: () => void }) {
  const { pick } = useI18n();
  const { role, myActIds } = useSession();
  const prof = role === 'professor';
  const [name, setName] = useState(c.name ?? '');
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState('');
  const run = (p: Promise<unknown>) => { setErr(''); p.catch((e) => setErr(errCode(e))); };
  const acts = activities.filter((x) => prof || myActIds.has(x.id));
  const invited = c.invited ?? [], declined = c.declined ?? [];
  return (
    <div className="max-h-[50%] overflow-y-auto border-b border-line bg-raised/40 px-3 py-3 text-sm" data-group-panel>
      {err && <p role="alert" className="mb-2 text-xs text-red-600">{err}</p>}
      {canManage && c.id !== CLASS_ID && <div className="mb-3 flex flex-wrap items-end gap-2">
        <label className="min-w-[10rem] flex-1 text-xs font-medium">{pick({ en: 'Name', fr: 'Nom' })}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="mt-1 w-full rounded-lg border border-line bg-bg px-2 py-1.5 text-sm" /></label>
        <label className="text-xs font-medium">{pick({ en: 'Activity', fr: 'Activité' })}<select value={c.aid ?? ''} onChange={(e) => run(updateGroup(c.id, { aid: e.target.value || null }))} className="mt-1 block rounded-lg border border-line bg-bg px-2 py-1.5 text-sm"><option value="">{pick({ en: 'None (general)', fr: 'Aucune (général)' })}</option>{acts.map((x) => <option key={x.id} value={x.id}>{x.id}</option>)}</select></label>
        <Button variant="secondary" className="py-1.5" disabled={!name.trim() || name === c.name} onClick={() => run(updateGroup(c.id, { name }))}>{pick({ en: 'Save', fr: 'Enregistrer' })}</Button>
      </div>}
      <div className="mb-1 font-semibold">{pick({ en: `Members (${c.members.length})`, fr: `Membres (${c.members.length})` })}</div>
      <ul className="mb-2 space-y-1">{c.members.map((id) => (
        <li key={id} className="flex flex-wrap items-center gap-2">
          <span>{nameOf(id)}{id === me && pick({ en: ' (you)', fr: ' (vous)' })}{id === c.createdBy && <span className="text-xs text-muted"> · {pick({ en: 'creator', fr: 'créateur' })}</span>}{mutedMap[id] && <span className="text-xs text-red-600"> · {pick({ en: 'paused', fr: 'suspendu' })}</span>}</span>
          {canManage && id !== me && c.kind === 'private' && <button onClick={() => run(updateGroup(c.id, { remove: [id] }))} className="text-xs text-red-600 underline">{pick({ en: 'Remove', fr: 'Retirer' })}</button>}
          {prof && id !== me && <button onClick={() => run(setMuted(id, !mutedMap[id]))} className="text-xs text-muted underline">{mutedMap[id] ? pick({ en: 'Allow messages again', fr: 'Réautoriser les messages' }) : pick({ en: 'Pause their messages', fr: 'Suspendre ses messages' })}</button>}
        </li>))}</ul>
      {(invited.length > 0 || declined.length > 0) && <ul className="mb-2 space-y-1" data-invite-status>
        {invited.map((id) => <li key={id} className="flex flex-wrap items-center gap-2"><span>{nameOf(id)}</span><span className="rounded-full bg-amber-500/15 px-2 text-xs text-amber-700 dark:text-amber-300">{pick({ en: 'invited · waiting', fr: 'invité · en attente' })}</span>
          {canManage && <button onClick={() => run(cancelInvite(c.id, id))} className="text-xs text-muted underline">{pick({ en: 'Cancel', fr: 'Annuler' })}</button>}</li>)}
        {declined.map((id) => <li key={id} className="flex flex-wrap items-center gap-2"><span>{nameOf(id)}</span><span className="rounded-full bg-red-500/10 px-2 text-xs text-red-600">{pick({ en: 'declined', fr: 'a refusé' })}</span>
          {canManage && <button onClick={() => run(inviteToGroup(c.id, [id]))} className="text-xs text-accent underline">{pick({ en: 'Invite again', fr: 'Réinviter' })}</button>}</li>)}
      </ul>}
      <div className="flex flex-wrap gap-2">
        {canManage && c.id !== CLASS_ID && <Button variant="secondary" className="py-1" onClick={() => setAdding(true)}><UserPlus size={15} /> {pick({ en: 'Invite people', fr: 'Inviter des personnes' })}</Button>}
        {canManage && <Button variant="secondary" className="py-1" onClick={() => run(updateGroup(c.id, { closed: !c.closed }))}><Lock size={15} /> {c.closed ? pick({ en: 'Reopen the group', fr: 'Rouvrir le groupe' }) : pick({ en: 'Close the group', fr: 'Fermer le groupe' })}</Button>}
        {c.members.includes(me) && c.id !== CLASS_ID && <Button variant="ghost" className="py-1" onClick={() => { if (window.confirm(pick({ en: 'Leave this group?', fr: 'Quitter ce groupe ?' }))) run(leaveGroup(c.id, me).then(c.kind === 'private' ? onGone : undefined)); }}><LogOut size={15} /> {pick({ en: 'Leave', fr: 'Quitter' })}</Button>}
        {canManage && c.id !== CLASS_ID && <Button variant="ghost" className="py-1 text-red-600" onClick={() => { if (window.confirm(pick({ en: 'Delete this group for everyone?', fr: 'Supprimer ce groupe pour tout le monde ?' }))) run(deleteGroup(c.id).then(onGone)); }}><Ban size={15} /> {pick({ en: 'Delete the group', fr: 'Supprimer le groupe' })}</Button>}
      </div>
      {adding && <PeoplePicker title={pick({ en: 'Invite people', fr: 'Inviter des personnes' })} people={people.filter((p) => inCourse(p, courseNow()) && !c.members.includes(p.id) && !invited.includes(p.id))} onClose={() => setAdding(false)} onPick={(ids) => { setAdding(false); run(inviteToGroup(c.id, ids)); }} />}
    </div>);
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { pick } = useI18n();
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-3" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="flex max-h-[90dvh] w-full max-w-md flex-col p-5">
        <div className="mb-3 flex items-center gap-2"><h2 className="flex-1 text-lg font-semibold">{title}</h2><button onClick={onClose} className="rounded-lg p-1 hover:bg-raised" aria-label={pick({ en: 'Close', fr: 'Fermer' })}><X size={18} /></button></div>
        {children}
      </Card>
    </div>);
}

function PeoplePicker({ title, people, single, onPick, onClose }: { title: string; people: Person[]; single?: boolean; onPick: (ids: string[]) => void; onClose: () => void }) {
  const { pick } = useI18n();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const list = useMemo(() => people.filter((p) => !q || `${p.name} ${p.organisation ?? ''}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (a.role === 'professor' ? -1 : b.role === 'professor' ? 1 : a.name.localeCompare(b.name))), [people, q]);
  return (
    <Modal title={title} onClose={onClose}>
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick({ en: `Search among ${people.length} people`, fr: `Rechercher parmi ${people.length} personnes` })} className="mb-2 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" />
      <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto rounded-lg border border-line" data-people>
        {list.length === 0 && <li className="p-3 text-sm text-muted">{pick({ en: 'Nobody found.', fr: 'Personne trouvé.' })}</li>}
        {list.map((p) => (
          <li key={p.id}>
            <button onClick={() => (single ? onPick([p.id]) : setSel(sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id]))} className={cx('flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-raised', sel.includes(p.id) && 'bg-accent-soft')} data-person={p.name}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-pink-500 text-[11px] font-bold text-white">{initials(p.name)}</span>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.name}</span><span className="block truncate text-xs text-muted">{p.role === 'professor' ? pick({ en: 'Professor', fr: 'Professeur' }) : p.organisation}</span></span>
              {!single && <input type="checkbox" readOnly checked={sel.includes(p.id)} className="accent-[rgb(var(--accent))]" tabIndex={-1} aria-hidden />}
            </button>
          </li>))}
      </ul>
      {!single && <Button className="mt-3" disabled={!sel.length} onClick={() => onPick(sel)} data-invite-confirm>{pick({ en: `Invite ${sel.length || ''}`.trim(), fr: `Inviter ${sel.length || ''}`.trim() })}</Button>}
    </Modal>);
}

function GroupForm({ people, prof, aid0, myActIds, onCreate, onClose }: { people: Person[]; prof: boolean; aid0: string; myActIds: Set<string>; onCreate: (g: { kind: 'public' | 'private'; name: string; aid?: string; members: string[] }) => void; onClose: () => void }) {
  const { pick } = useI18n();
  const [name, setName] = useState(aid0 ? `${aid0} team` : '');
  const [kind, setKind] = useState<'public' | 'private'>('private');
  const [aid, setAid] = useState(aid0);
  const [members, setMembers] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const acts = activities.filter((x) => prof || myActIds.has(x.id));
  return (
    <Modal title={pick({ en: 'New group', fr: 'Nouveau groupe' })} onClose={onClose}>
      <div className="grid gap-3 overflow-y-auto text-sm">
        <label className="font-medium">{pick({ en: 'Name', fr: 'Nom' })}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 font-normal" /></label>
        <fieldset><legend className="mb-1 font-medium">{pick({ en: 'Who can see it', fr: 'Qui peut le voir' })}</legend>
          {(['private', 'public'] as const).map((k) => (
            <label key={k} className="flex items-start gap-2 py-1"><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} className="mt-1 accent-[rgb(var(--accent))]" />
              <span>{k === 'private' ? <><b>{pick({ en: 'Private', fr: 'Privé' })}</b><span className="block text-xs text-muted">{pick({ en: 'Only the people who accept your invitation can read it.', fr: 'Seules les personnes qui acceptent votre invitation peuvent le lire.' })}</span></>
                : <><b>{pick({ en: 'Public', fr: 'Public' })}</b><span className="block text-xs text-muted">{pick({ en: 'Everyone in the course, including the professor, can read and join it.', fr: 'Tout le monde dans le cours, professeur compris, peut le lire et le rejoindre.' })}</span></>}</span></label>))}
        </fieldset>
        <label className="font-medium">{pick({ en: 'Linked activity (optional)', fr: 'Activité liée (facultatif)' })}
          <select value={aid} onChange={(e) => setAid(e.target.value)} className="mt-1 block w-full rounded-lg border border-line bg-bg px-3 py-2 font-normal">
            <option value="">{pick({ en: 'None: a general group', fr: 'Aucune : groupe général' })}</option>
            {acts.map((x) => <option key={x.id} value={x.id}>{x.id} · {pick(activityById(x.id)!.title)}</option>)}
          </select></label>
        <div>
          <div className="mb-1 font-medium">{pick({ en: `Invite people (${members.length})`, fr: `Inviter des personnes (${members.length})` })}</div>
          <div className="flex flex-wrap gap-1">{members.map((id) => <span key={id} className="inline-flex items-center gap-1 rounded-full bg-raised px-2 py-0.5 text-xs">{people.find((p) => p.id === id)?.name}<button onClick={() => setMembers(members.filter((x) => x !== id))} aria-label={pick({ en: 'Remove', fr: 'Retirer' })}><X size={12} /></button></span>)}
            <button onClick={() => setPicking(true)} className="inline-flex items-center gap-1 rounded-full border border-dashed border-line px-2 py-0.5 text-xs text-accent" data-invite-btn><UserPlus size={12} /> {pick({ en: 'Choose', fr: 'Choisir' })}</button></div>
          <p className="mt-1 text-xs text-muted">{pick({ en: 'They receive an invitation to accept or decline.', fr: 'Ils reçoivent une invitation à accepter ou refuser.' })}</p>
        </div>
        <Button disabled={!name.trim()} onClick={() => onCreate({ kind, name, aid: aid || undefined, members })}>{pick({ en: 'Create the group', fr: 'Créer le groupe' })}</Button>
      </div>
      {picking && <PeoplePicker title={pick({ en: 'Invite people', fr: 'Inviter des personnes' })} people={people.filter((p) => !members.includes(p.id))} onClose={() => setPicking(false)} onPick={(ids) => { setMembers([...members, ...ids]); setPicking(false); }} />}
    </Modal>);
}

/** Activity page: the team chats linked to this activity that I can open, and a button to start one. */
export function TeamChats({ aid }: { aid: string }) {
  const { pick } = useI18n();
  const { uid, hiddenMenus, role } = useSession();
  const live = !DEMO && !!uid && !(role === 'participant' && hiddenMenus.messages);
  const chats = useMyChats(live ? uid : null).filter((c) => c.aid === aid && !c.invited?.includes(uid ?? ''));
  if (!live) return null;
  return (
    <Card className="mb-4 max-w-read p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Users size={17} className="text-accent" /><span className="flex-1 font-semibold">{pick({ en: 'Team chat', fr: 'Discussion d’équipe' })}</span>
        <Link to={`/messages?new=group&aid=${aid}`} className="text-sm font-semibold text-accent hover:underline">{pick({ en: '+ New team chat', fr: '+ Nouvelle discussion d’équipe' })}</Link>
      </div>
      {chats.length ? <ul className="mt-2 flex flex-wrap gap-2">{chats.map((c) => <li key={c.id}><button onClick={() => window.dispatchEvent(new CustomEvent('cdo-open-chat', { detail: c.id }))} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-sm hover:bg-raised" data-team-chat>{c.kind === 'public' ? <Globe2 size={13} /> : <Lock size={13} />}{c.name}{uid && !c.members.includes(uid) && <span className="text-xs text-muted">· {pick({ en: 'join', fr: 'rejoindre' })}</span>}</button></li>)}</ul>
        : <p className="mt-1 text-sm text-muted">{pick({ en: 'Work on this activity with others: create a group linked to it.', fr: 'Travaillez sur cette activité avec d’autres : créez un groupe lié.' })}</p>}
    </Card>);
}

/** Unread chats and pending invitations, for the menu badge and the floating button. */
export function useUnreadChats(enabled: boolean) {
  const { uid } = useSession();
  const chats = useMyChats(enabled ? uid : null);
  const reads = useReads(enabled ? uid : null);
  return useMemo(() => [...unreadOf(chats, reads, uid), ...invitesOf(chats, uid)], [chats, reads, uid]);
}

/** The floating chat: a small round button at the bottom right of every page. It opens a panel (computer) or a
 *  sheet over the lower part of the screen (phone), so you can chat while working on an activity. */
export function ChatDock() {
  const { pick } = useI18n();
  const { uid, role, hiddenMenus } = useSession();
  const loc = useLocation();
  const enabled = !DEMO && !!uid && !!role && !(role === 'participant' && hiddenMenus.messages);
  const unread = useUnreadChats(enabled).length;
  const [open, setOpen] = useState(false);
  const [big, setBig] = useState(false);
  const [cid, setCid] = useState<string | null>(null);
  useEffect(() => {
    const h = (e: Event) => { setCid((e as CustomEvent<string>).detail); setOpen(true); };
    window.addEventListener('cdo-open-chat', h);
    return () => window.removeEventListener('cdo-open-chat', h);
  }, []);
  if (!enabled || loc.pathname === '/messages') return null;
  // On activity pages the Save / Submit bar sits at the bottom of phones: keep the button above it.
  const onActivity = loc.pathname.includes('/activity/');
  return (
    <>
      {!open && <button onClick={() => setOpen(true)} className={cx('fixed right-4 z-40 grid h-12 w-12 place-items-center rounded-full bg-brand text-white shadow-[0_10px_24px_-8px_rgb(var(--accent)/.9)] transition hover:scale-105 sm:bottom-6 sm:right-6', onActivity ? 'bottom-24' : 'bottom-4')}
        aria-label={unread ? pick({ en: `Messages (${unread} unread)`, fr: `Messages (${unread} non lus)` }) : pick({ en: 'Messages', fr: 'Messages' })} title={pick({ en: 'Messages', fr: 'Messages' })} data-dock>
        <MessagesSquare size={22} />
        {unread > 0 && <span className="absolute -right-1 -top-1 min-w-[20px] rounded-full bg-red-600 px-1 text-center text-xs font-bold leading-5 ring-2 ring-bg">{unread}</span>}
      </button>}
      {open && (
        <div className={cx('fixed z-50 flex flex-col overflow-hidden border border-line bg-surface shadow-2xl',
          'inset-x-0 bottom-0 rounded-t-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:rounded-2xl',
          big ? 'h-[92dvh] sm:h-[min(44rem,calc(100dvh-3rem))] sm:w-[34rem]' : 'h-[58dvh] sm:h-[min(34rem,calc(100dvh-3rem))] sm:w-[24rem]')} role="dialog" aria-label={pick({ en: 'Messages', fr: 'Messages' })} data-dock-panel>
          <div className="flex items-center gap-1 border-b border-line bg-brand px-3 py-1.5 text-white">
            <MessagesSquare size={16} /><span className="flex-1 text-sm font-semibold">{pick({ en: 'Messages', fr: 'Messages' })}</span>
            <Link to={cid ? `/messages?c=${cid}` : '/messages'} onClick={() => setOpen(false)} className="rounded px-1.5 py-1 text-xs font-semibold hover:bg-white/15">{pick({ en: 'Full page', fr: 'Pleine page' })}</Link>
            <button onClick={() => setBig(!big)} className="rounded p-1.5 hover:bg-white/15" aria-label={big ? pick({ en: 'Smaller', fr: 'Plus petit' }) : pick({ en: 'Bigger', fr: 'Plus grand' })} data-dock-size>{big ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
            <button onClick={() => setOpen(false)} className="rounded p-1.5 hover:bg-white/15" aria-label={pick({ en: 'Close the chat', fr: 'Fermer la discussion' })} data-dock-close><X size={16} /></button>
          </div>
          <div className="min-h-0 flex-1"><ChatShell compact cid={cid} setCid={setCid} /></div>
        </div>)}
    </>
  );
}
