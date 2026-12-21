import { bare, cfgPath, courseNow, examKind, examsOf, ownSpace, space, xid } from '../lib/space';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, setDoc, Timestamp, addDoc, where } from 'firebase/firestore';
import { Award, BadgeCheck, CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, Eye, EyeOff, Flag, Megaphone, MessageSquareHeart, Pin, Rocket, Star, Trash2, Trophy, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { DEMO, useSession } from '../lib/session';
import { logged, savePrefs, useDoc, usePrefs } from '../lib/data';
import { activities, activitiesOf } from '../data/activities';
import { modules } from '../data/courses';
import { useMine, useOne, type Attempt, type Certificate, type ExamCfg, type Result } from '../lib/exam';
import { DONE } from '../lib/progress';
import { Button, Card, PageHeader, cx } from '../components/ui';
import type { L10n } from '../data/types';

// Announcements (announcements/{id}), calendar events (events/{id}) and badges.
// The professor writes announcements and events; approved participants read them. Badges are computed from the
// participant's own work and are never stored.

export interface Announcement { space?: string; id: string; title: string; body: string; pinned?: boolean; hidden?: boolean; by: string; at?: Timestamp }
export interface CalEvent { space?: string; id: string; title: string; date: Timestamp; kind: 'deadline' | 'session' | 'event'; note?: string }

// Announcements and calendar entries belong to one course (field space). A participant may only read those of a
// course they follow (database rules), so they ask for the selected course only; the professor reads them all.
// Older CDO items had no course label: the professor's page adds space 'cdo' to them once (nothing else changes).
function useColl<T>(name: string, enabled: boolean) {
  const { role } = useSession();
  const [v, setV] = useState<T[]>([]);
  const sp = space();
  useEffect(() => {
    if (!enabled || DEMO || !role) { setV([]); return; }
    const prof = role === 'professor';
    const q = prof ? collection(db, name) : query(collection(db, name), where('space', '==', sp));
    return onSnapshot(q, (s) => {
      if (prof) s.docs.filter((d) => !d.get('space')).forEach((d) => { void setDoc(doc(db, name, d.id), { space: 'cdo' }, { merge: true }).catch(() => undefined); });
      setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T).filter((x) => ownSpace(x as { space?: string })));
    }, () => setV([]));
  }, [name, enabled, role, sp]);
  return v;
}
export const useAnnouncements = (enabled: boolean) => useColl<Announcement>('announcements', enabled)
  .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (b.at?.toMillis() ?? Date.now()) - (a.at?.toMillis() ?? Date.now()));
export const useEvents = (enabled: boolean) => useColl<CalEvent>('events', enabled).sort((a, b) => a.date.toMillis() - b.date.toMillis());

const fmtDate = (ms: number, lang: string, time = true) => new Date(ms).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) });
/** A participant's announcements: the ones the professor has not hidden, which are new (not read yet) and which they
 *  dismissed. "Read" is kept with the account (prefs/{uid}), so it follows them from phone to laptop. */
export function useAnnouncementState() {
  const { uid, role, hiddenMenus } = useSession();
  const enabled = role === 'participant' && !hiddenMenus.announcements;
  const all = useAnnouncements(enabled);
  const prefs = usePrefs(enabled && !DEMO ? uid : null);
  return useMemo(() => {
    const list = all.filter((a) => !a.hidden);
    const dismissed = new Set(prefs?.annHidden ?? []);
    const seen = prefs?.annSeen ?? 0;
    const isNew = (a: Announcement) => prefs !== undefined && !dismissed.has(a.id) && (a.at?.toMillis() ?? Date.now()) > seen;
    const unread = list.filter(isNew);
    return {
      list, unread, dismissed, isNew,
      markRead: () => savePrefs(uid, { annSeen: Date.now() }),
      dismiss: (id: string) => savePrefs(uid, { annHidden: [...dismissed, id].slice(-200) }),
      restore: (id: string) => savePrefs(uid, { annHidden: [...dismissed].filter((x) => x !== id) }),
    };
  }, [all, prefs, uid]);
}

/** A soft pulsing red dot with a count (stops for people who ask their device to reduce motion). */
export function PulseCount({ n, label }: { n: number; label: string }) {
  if (!n) return null;
  return (
    <span className="relative ml-auto inline-flex" aria-label={label}>
      <span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-60 [animation-duration:2s] motion-reduce:hidden" aria-hidden />
      <span className="relative rounded-full bg-red-600 px-2 text-xs font-bold text-white tabular-nums">{n}</span>
    </span>);
}

/** Participant dashboard: new announcements stand out (pinned first) until read or dismissed; then the latest ones. */
export function AnnouncementsBanner() {
  const { pick, lang } = useI18n();
  const { list, unread, dismissed, isNew, markRead, dismiss } = useAnnouncementState();
  const shown = (unread.length ? unread : list.filter((a) => !dismissed.has(a.id)).slice(0, 2));
  if (!shown.length) return null;
  const fresh = unread.length > 0;
  return (
    <Card className={cx('mb-4 p-4', fresh && 'ring-2 ring-red-500/60')} data-ann-banner>
      <div className="mb-2 flex flex-wrap items-center gap-2 font-semibold">
        <span className="relative inline-flex"><Megaphone size={16} className="text-accent" />{fresh && <span className="absolute -right-1 -top-1 h-2 w-2 animate-ping rounded-full bg-red-500 [animation-duration:2s] motion-reduce:animate-none" aria-hidden />}</span>
        {fresh ? pick({ en: unread.length > 1 ? `${unread.length} new announcements` : 'New announcement', fr: unread.length > 1 ? `${unread.length} nouvelles annonces` : 'Nouvelle annonce' }) : pick({ en: 'Announcements', fr: 'Annonces' })}
        <Link to="/announcements" className="ml-auto text-sm font-semibold text-accent">{pick({ en: 'See all', fr: 'Tout voir' })} →</Link>
      </div>
      <ul className="space-y-2">{shown.slice(0, 3).map((a) => (
        <li key={a.id} className={cx('rounded-lg px-3 py-2 text-sm', isNew(a) ? 'bg-red-500/5 ring-1 ring-red-500/30' : 'bg-raised/50')}>
          <div className="flex flex-wrap items-center gap-2 font-medium">{a.pinned && <Pin size={13} className="text-accent" />}{a.title}{isNew(a) && <span className="rounded-full bg-red-600 px-1.5 text-[10px] font-bold uppercase text-white">{pick({ en: 'new', fr: 'nouveau' })}</span>}<span className="ml-auto text-xs font-normal text-muted">{a.at ? fmtDate(a.at.toMillis(), lang) : ''}</span>
            <button onClick={() => void dismiss(a.id)} className="rounded p-0.5 text-muted hover:bg-raised hover:text-ink" aria-label={pick({ en: 'Hide this announcement', fr: 'Masquer cette annonce' })} title={pick({ en: 'Hide', fr: 'Masquer' })}><X size={14} /></button></div>
          <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-muted">{a.body}</p></li>))}</ul>
      {fresh && <div className="mt-3 flex flex-wrap gap-2">
        <Link to="/announcements" className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white">{pick({ en: 'Read', fr: 'Lire' })}</Link>
        <Button variant="ghost" className="py-1.5 text-sm" onClick={() => void markRead()}>{pick({ en: 'Mark as read', fr: 'Marquer comme lu' })}</Button>
      </div>}
    </Card>
  );
}

/** Participant: every announcement. Opening the page marks them read; each one can be hidden (and shown again). */
export function AnnouncementsPage() {
  const { pick, lang } = useI18n();
  const { role } = useSession();
  const prof = role === 'professor';
  const profList = useAnnouncements(prof);
  const st = useAnnouncementState();
  const [showHidden, setShowHidden] = useState(false);
  const [fresh] = useState(() => new Set<string>());
  // Remember which were new when the page opened (to badge them), then mark everything read.
  useEffect(() => { if (prof || !st.unread.length) return; st.unread.forEach((a) => fresh.add(a.id)); void st.markRead(); }, [prof, st.unread.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = prof ? profList.filter((a) => !a.hidden) : st.list;
  const list = prof ? all : all.filter((a) => showHidden || !st.dismissed.has(a.id));
  const nHidden = prof ? 0 : all.filter((a) => st.dismissed.has(a.id)).length;
  return (
    <>
      <PageHeader title={pick({ en: 'Announcements', fr: 'Annonces' })}>{pick({ en: 'Messages from the professor to the whole group.', fr: 'Messages du professeur à tout le groupe.' })}</PageHeader>
      {nHidden > 0 && <button onClick={() => setShowHidden(!showHidden)} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">{showHidden ? <EyeOff size={15} /> : <Eye size={15} />} {showHidden ? pick({ en: 'Hide the announcements I hid', fr: 'Masquer les annonces que j’ai masquées' }) : pick({ en: `Show the ${nHidden} announcement${nHidden > 1 ? 's' : ''} I hid`, fr: `Afficher les ${nHidden} annonce${nHidden > 1 ? 's' : ''} masquée${nHidden > 1 ? 's' : ''}` })}</button>}
      {list.length === 0 ? <Card className="max-w-read p-8 text-center text-muted">{pick({ en: 'No announcement yet.', fr: 'Aucune annonce pour le moment.' })}</Card> : (
        <div className="max-w-read space-y-3">{list.map((a) => {
          const hidden = st.dismissed.has(a.id);
          return (
          <Card key={a.id} className={cx('p-5', fresh.has(a.id) && 'ring-2 ring-red-500/50', hidden && 'opacity-60')} data-ann={a.title}><div className="flex flex-wrap items-center gap-2"><span className="text-lg font-semibold">{a.title}</span>{a.pinned && <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 text-xs font-semibold text-accent"><Pin size={12} /> {pick({ en: 'pinned', fr: 'épinglée' })}</span>}{fresh.has(a.id) && <span className="rounded-full bg-red-600 px-1.5 text-[10px] font-bold uppercase text-white">{pick({ en: 'new', fr: 'nouveau' })}</span>}
            {!prof && <button onClick={() => void (hidden ? st.restore(a.id) : st.dismiss(a.id))} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted hover:bg-raised hover:text-ink" data-ann-hide>{hidden ? <><Eye size={13} /> {pick({ en: 'Show again', fr: 'Réafficher' })}</> : <><EyeOff size={13} /> {pick({ en: 'Hide', fr: 'Masquer' })}</>}</button>}</div>
            <div className="mt-0.5 text-xs text-muted">{a.by}{a.at ? ` · ${fmtDate(a.at.toMillis(), lang)}` : ''}</div>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">{a.body}</p></Card>); })}</div>)}
    </>
  );
}

/** Professor: write, pin and delete announcements. */
export function AdminAnnouncements() {
  const { pick, lang } = useI18n();
  const { userName } = useSession();
  const list = useAnnouncements(true);
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [pinned, setPinned] = useState(false);
  const [edit, setEdit] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const run = (p: Promise<unknown>, ok: L10n) => { setMsg('…'); p.then(() => setMsg(pick(ok)), (e) => setMsg(String(e.code ?? e))); };
  const post = () => {
    if (!title.trim() || !body.trim()) return;
    const data = { title: title.trim().slice(0, 200), body: body.trim().slice(0, 5000), pinned, by: userName };
    const p: Promise<unknown> = edit ? setDoc(doc(db, 'announcements', edit), { ...data, updatedAt: serverTimestamp() }, { merge: true }) : addDoc(collection(db, 'announcements'), { ...data, space: space(), at: serverTimestamp() });
    run(logged(p, edit ? 'edit announcement' : 'post announcement', { details: data.title }).then(() => { setTitle(''); setBody(''); setPinned(false); setEdit(null); }), edit ? { en: 'Announcement updated', fr: 'Annonce mise à jour' } : { en: 'Announcement posted', fr: 'Annonce publiée' });
  };
  const field = 'w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm';
  return (
    <>
      <PageHeader title={pick({ en: 'Announcements', fr: 'Annonces' })}>{pick({ en: 'Post a message to every approved participant. It shows on their dashboard and on the Announcements page, marked new until they read it. Nothing is emailed. Hide keeps an announcement but takes it away from participants; the bin deletes it for good.', fr: 'Publiez un message pour tous les participants validés. Il apparaît sur leur tableau de bord et sur la page Annonces, signalé comme nouveau jusqu’à sa lecture. Aucun e-mail n’est envoyé. Masquer garde l’annonce mais la retire aux participants ; la corbeille la supprime définitivement.' })}</PageHeader>
      <Card className="mb-4 max-w-read space-y-3 p-5">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={pick({ en: 'Title', fr: 'Titre' })} aria-label="title" maxLength={200} className={field} />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={pick({ en: 'Message', fr: 'Message' })} aria-label="message" rows={5} maxLength={5000} className={field} />
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" /> {pick({ en: 'Pin at the top', fr: 'Épingler en haut' })}</label>
          <Button className="ml-auto" disabled={!title.trim() || !body.trim()} onClick={post}><Megaphone size={16} /> {edit ? pick({ en: 'Save changes', fr: 'Enregistrer' }) : pick({ en: 'Post', fr: 'Publier' })}</Button>
          {edit && <Button variant="ghost" onClick={() => { setEdit(null); setTitle(''); setBody(''); setPinned(false); }}>{pick({ en: 'Cancel', fr: 'Annuler' })}</Button>}
        </div>
        {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
      </Card>
      <div className="max-w-read space-y-3">{list.map((a) => (
        <Card key={a.id} className={cx('p-4', a.hidden && 'opacity-60')}><div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{a.title}</span>{a.pinned && <Pin size={14} className="text-accent" />}{a.hidden && <span className="rounded-full bg-raised px-2 text-xs font-semibold text-muted">{pick({ en: 'hidden from participants', fr: 'masquée aux participants' })}</span>}<span className="text-xs text-muted">{a.at ? fmtDate(a.at.toMillis(), lang) : ''}</span>
          <span className="ml-auto flex gap-1">
            <Button variant="ghost" className="py-1 text-xs" onClick={() => run(logged(setDoc(doc(db, 'announcements', a.id), { pinned: !a.pinned }, { merge: true }), a.pinned ? 'unpin announcement' : 'pin announcement', { details: a.title }), { en: 'Saved', fr: 'Enregistré' })}><Pin size={13} /> {a.pinned ? pick({ en: 'Unpin', fr: 'Désépingler' }) : pick({ en: 'Pin', fr: 'Épingler' })}</Button>
            <Button variant="ghost" className="py-1 text-xs" onClick={() => run(logged(setDoc(doc(db, 'announcements', a.id), { hidden: !a.hidden }, { merge: true }), a.hidden ? 'show announcement' : 'hide announcement', { details: a.title }), { en: 'Saved', fr: 'Enregistré' })} data-ann-toggle>{a.hidden ? <><Eye size={13} /> {pick({ en: 'Show to participants', fr: 'Montrer aux participants' })}</> : <><EyeOff size={13} /> {pick({ en: 'Hide from participants', fr: 'Masquer aux participants' })}</>}</Button>
            <Button variant="ghost" className="py-1 text-xs" onClick={() => { setEdit(a.id); setTitle(a.title); setBody(a.body); setPinned(!!a.pinned); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{pick({ en: 'Edit', fr: 'Modifier' })}</Button>
            <Button variant="ghost" className="py-1 text-xs text-red-600" onClick={() => { if (window.confirm(pick({ en: 'Delete this announcement?', fr: 'Supprimer cette annonce ?' }))) run(logged(deleteDoc(doc(db, 'announcements', a.id)), 'delete announcement', { details: a.title }), { en: 'Deleted', fr: 'Supprimée' }); }}><Trash2 size={13} /></Button>
          </span></div>
          <p className="mt-2 whitespace-pre-line text-sm text-muted">{a.body}</p></Card>))}</div>
    </>
  );
}

// Calendar ------------------------------------------------------------------------------------------------

export interface Item { ms: number; title: string; kind: 'deadline' | 'opens' | 'session' | 'event' | 'exam'; to?: string; note?: string }
const KIND: Record<Item['kind'], { l: L10n; c: string }> = {
  deadline: { l: { en: 'Deadline', fr: 'Échéance' }, c: 'bg-red-500' }, opens: { l: { en: 'Opens', fr: 'Ouverture' }, c: 'bg-emerald-500' },
  exam: { l: { en: 'Exam', fr: 'Examen' }, c: 'bg-orange-500' }, session: { l: { en: 'Session', fr: 'Séance' }, c: 'bg-sky-500' }, event: { l: { en: 'Event', fr: 'Événement' }, c: 'bg-violet-500' },
};
/** Style of a calendar kind; an unknown kind (an older or imported entry) shows as an event instead of breaking the page. */
const kindOf = (k: string) => KIND[k as Item['kind']] ?? KIND.event;

/** Everything dated: activity opening and closing dates, exam dates and the professor's own events. */
export function useCalendarItems(): Item[] {
  const { pick } = useI18n();
  const { role, schedule, statuses, hiddenMenus, myActIds } = useSession();
  const live = role !== null;
  const events = useEvents(live);
  const exam = useOne<ExamCfg>(live && !DEMO ? cfgPath('exam') : null);
  return useMemo(() => {
    const out: Item[] = [];
    for (const a of activities) {
      const s = schedule[a.id];
      if (!s) continue;
      if (role === 'participant' && (!myActIds.has(a.id) || (statuses[a.id] === 'locked' && !s.from))) continue;
      const to = `/course/${courseNow()}/activity/${a.id}`;
      if (s.from) out.push({ ms: s.from.toMillis(), title: `${bare(a.id)} · ${pick(a.title)}`, kind: 'opens', to });
      if (s.until) out.push({ ms: s.until.toMillis(), title: `${bare(a.id)} · ${pick(a.title)}`, kind: 'deadline', to });
    }
    const names: Record<string, L10n> = { diagnostic: { en: 'Diagnostic test', fr: 'Test diagnostique' }, final: { en: 'Final exam', fr: 'Examen final' } };
    for (const e of examsOf()) {
      if (role === 'participant' && hiddenMenus.exam) break;
      const c = exam?.[e];
      if (examKind(e) === 'diagnostic' && c?.enabled === false) continue;
      if (c?.opensAt) out.push({ ms: c.opensAt.toMillis(), title: `${pick(names[e])} · ${pick({ en: 'opens', fr: 'ouverture' })}`, kind: 'exam', to: '/exam' });
      if (c?.closesAt) out.push({ ms: c.closesAt.toMillis(), title: `${pick(names[e])} · ${pick({ en: 'last start', fr: 'dernier départ' })}`, kind: 'deadline', to: '/exam' });
      if (c?.resultsAt) out.push({ ms: c.resultsAt.toMillis(), title: `${pick(names[e])} · ${pick({ en: 'results', fr: 'résultats' })}`, kind: 'exam', to: role === 'participant' && hiddenMenus.results ? undefined : '/results' });
    }
    for (const ev of events) out.push({ ms: ev.date.toMillis(), title: ev.title, kind: ev.kind, note: ev.note });
    return out.sort((a, b) => a.ms - b.ms);
  }, [schedule, statuses, role, events, exam, pick, hiddenMenus, myActIds]);
}

function MonthGrid({ items, month, setMonth }: { items: Item[]; month: Date; setMonth: (d: Date) => void }) {
  const { lang, pick } = useI18n();
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const by = new Map<string, Item[]>(); for (const it of items) { const k = key(new Date(it.ms)); by.set(k, [...(by.get(k) ?? []), it]); }
  const today = key(new Date());
  const wd = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short' }));
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center gap-2"><Button variant="ghost" className="p-1.5" aria-label="previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={16} /></Button>
        <span className="flex-1 text-center font-semibold capitalize">{month.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { month: 'long', year: 'numeric' })}</span>
        <Button variant="ghost" className="p-1.5" aria-label="next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={16} /></Button></div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">{wd.map((w) => <div key={w} className="py-1 capitalize">{w}</div>)}</div>
      <div className="grid grid-cols-7 gap-1">{days.map((d) => { const its = by.get(key(d)) ?? []; const out = d.getMonth() !== month.getMonth(); return (
        <div key={key(d)} title={its.map((x) => x.title).join('\n')} className={cx('min-h-[3.25rem] rounded-lg border border-line p-1 text-left text-xs', out && 'opacity-40', key(d) === today && 'border-accent ring-1 ring-accent')}>
          <div className="font-semibold tabular-nums">{d.getDate()}</div>
          <div className="mt-0.5 flex flex-wrap gap-0.5">{its.slice(0, 4).map((x, i) => <span key={i} className={cx('h-1.5 w-1.5 rounded-full', kindOf(x.kind).c)} />)}</div>
        </div>); })}</div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">{Object.entries(KIND).map(([k, v]) => <span key={k} className="inline-flex items-center gap-1"><span className={cx('h-2 w-2 rounded-full', v.c)} />{pick(v.l)}</span>)}</div>
    </Card>
  );
}

function Agenda({ items }: { items: Item[] }) {
  const { pick, lang } = useI18n();
  const now = Date.now();
  const [past, setPast] = useState(false);
  const shown = items.filter((x) => (past ? x.ms < now : x.ms >= now - 3600e3));
  return (
    <Card className="p-4">
      <div className="mb-2 flex items-center gap-2 font-semibold">{past ? pick({ en: 'Past', fr: 'Passé' }) : pick({ en: 'Coming up', fr: 'À venir' })}<button onClick={() => setPast(!past)} className="ml-auto text-xs font-semibold text-accent underline">{past ? pick({ en: 'Show coming up', fr: 'Voir à venir' }) : pick({ en: 'Show past', fr: 'Voir passé' })}</button></div>
      {shown.length === 0 ? <p className="text-sm text-muted">{pick({ en: 'Nothing scheduled.', fr: 'Rien de programmé.' })}</p> : (
        <ul className="divide-y divide-line text-sm">{(past ? [...shown].reverse() : shown).map((x, i) => {
          const soon = !past && x.kind === 'deadline' && x.ms - now < 48 * 3600e3;
          const body = <><span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', kindOf(x.kind).c)} /><span className="min-w-0 flex-1"><span className="font-medium">{x.title}</span>{x.note && <span className="block text-xs text-muted">{x.note}</span>}</span><span className="shrink-0 text-right text-xs"><span className={cx('block font-semibold', soon ? 'text-red-600' : 'text-muted')}>{pick(kindOf(x.kind).l)}</span><span className="text-muted">{fmtDate(x.ms, lang)}</span></span></>;
          return <li key={i}>{x.to ? <Link to={x.to} className="flex gap-3 py-2 hover:bg-raised/50">{body}</Link> : <div className="flex gap-3 py-2">{body}</div>}</li>; })}</ul>)}
    </Card>
  );
}

/** Participant and professor: the calendar with deadlines. */
export function CalendarPage() {
  const { pick } = useI18n();
  const items = useCalendarItems();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  return (
    <>
      <PageHeader title={pick({ en: 'Calendar', fr: 'Calendrier' })}>{pick({ en: 'Opening dates and deadlines of the activities, exam dates and the professor’s events. Times are your device’s local time.', fr: 'Dates d’ouverture et échéances des activités, dates d’examen et événements du professeur. Heures locales de votre appareil.' })}</PageHeader>
      <div className="grid gap-4 xl:grid-cols-[1fr_24rem]"><MonthGrid items={items} month={month} setMonth={setMonth} /><Agenda items={items} /></div>
    </>
  );
}

/** Professor: add events to the calendar; activity and exam dates appear by themselves. */
export function AdminCalendar() {
  const { pick, lang } = useI18n();
  const events = useEvents(true);
  const [title, setTitle] = useState(''); const [date, setDate] = useState(''); const [kind, setKind] = useState<CalEvent['kind']>('session'); const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const run = (p: Promise<unknown>, ok: L10n) => { setMsg('…'); p.then(() => setMsg(pick(ok)), (e) => setMsg(String(e.code ?? e))); };
  const add = () => { if (!title.trim() || !date) return;
    run(logged(addDoc(collection(db, 'events'), { space: space(), title: title.trim().slice(0, 200), date: Timestamp.fromDate(new Date(date)), kind, note: note.trim().slice(0, 500), updatedAt: serverTimestamp() }), 'add calendar event', { details: `${title} · ${date}` }).then(() => { setTitle(''); setNote(''); }), { en: 'Event added', fr: 'Événement ajouté' }); };
  const field = 'rounded-lg border border-line bg-bg px-3 py-2 text-sm';
  return (
    <>
      <CalendarPage />
      <Card className="mt-4 p-5">
        <div className="mb-1 font-semibold">{pick({ en: 'Add an event', fr: 'Ajouter un événement' })}</div>
        <p className="mb-3 text-xs text-muted">{pick({ en: 'Activity dates (Activities page) and exam dates (Exams page, Settings) appear by themselves. Add here class sessions, external deadlines or anything else.', fr: 'Les dates des activités (page Activités) et des examens (page Examens, Paramètres) apparaissent d’elles-mêmes. Ajoutez ici les séances, échéances externes ou autre.' })}</p>
        <div className="flex flex-wrap items-end gap-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={pick({ en: 'Title', fr: 'Titre' })} aria-label="event title" className={cx(field, 'min-w-[14rem] flex-1')} />
          <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} aria-label="event date" className={field} />
          <select value={kind} onChange={(e) => setKind(e.target.value as CalEvent['kind'])} aria-label="event kind" className={field}>{(['session', 'deadline', 'event'] as const).map((k) => <option key={k} value={k}>{pick(KIND[k].l)}</option>)}</select>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={pick({ en: 'Note (optional)', fr: 'Note (facultatif)' })} aria-label="event note" className={cx(field, 'min-w-[14rem] flex-1')} />
          <Button disabled={!title.trim() || !date} onClick={add}><CalendarDays size={16} /> {pick({ en: 'Add', fr: 'Ajouter' })}</Button>
        </div>
        {msg && <p className="mt-2 text-sm text-muted" role="status">{msg}</p>}
        {events.length > 0 && <ul className="mt-4 divide-y divide-line rounded-lg border border-line text-sm">{events.map((e) => (
          <li key={e.id} className="flex items-center gap-3 px-3 py-2"><span className={cx('h-2 w-2 rounded-full', kindOf(e.kind).c)} /><span className="flex-1"><b>{e.title}</b>{e.note && <span className="text-muted"> · {e.note}</span>}</span><span className="text-xs text-muted">{fmtDate(e.date.toMillis(), lang)}</span>
            <Button variant="ghost" className="py-1 text-xs text-red-600" aria-label="delete event" onClick={() => { if (window.confirm(pick({ en: 'Delete this event?', fr: 'Supprimer cet événement ?' }))) run(logged(deleteDoc(doc(db, 'events', e.id)), 'delete calendar event', { details: e.title }), { en: 'Deleted', fr: 'Supprimé' }); }}><Trash2 size={13} /></Button></li>))}</ul>}
      </Card>
    </>
  );
}

// Badges --------------------------------------------------------------------------------------------------

interface Badge { id: string; l: L10n; how: L10n; Icon: typeof Award; tone: string; got: boolean }

/** Badges earned by the signed-in participant, from their own work. */
export function useBadges(): Badge[] {
  const { role, uid, statuses, grades, hiddenMenus, myActIds } = useSession();
  const live = role === 'participant' && !!uid && !DEMO;
  const inCourse = activities.filter((a) => myActIds.has(a.id));
  const attempts = useMine<Attempt>('attempts', live ? uid : null, false);
  const final = useOne<Result>(live ? `results/${uid}__${xid('final')}` : null);
  const certs = useMine<Certificate>('certificates', live ? uid : null, false);
  const survey = useDoc<{ submittedAt?: unknown }>(`surveys/${uid ?? '_'}`, live);
  const done = (id: string) => DONE.includes(statuses[id]);
  const mine = grades.filter((g) => g.released && g.uid === uid);
  const all: Badge[] = [
    { id: 'first', l: { en: 'First step', fr: 'Premier pas' }, how: { en: 'Submit your first activity', fr: 'Rendre votre première activité' }, Icon: Rocket, tone: 'from-sky-500 to-indigo-500', got: inCourse.some((a) => done(a.id)) },
    { id: 'diag', l: { en: 'Starting point', fr: 'Point de départ' }, how: { en: 'Take the diagnostic test', fr: 'Passer le test diagnostique' }, Icon: Flag, tone: 'from-teal-500 to-emerald-500', got: attempts.some((a) => examKind(a.examId) === 'diagnostic') },
    ...modules.flatMap((m, i) => !activitiesOf(m.id).some((a) => myActIds.has(a.id)) ? [] : [{ id: m.id, l: { en: `Part ${i + 1} complete`, fr: `Partie ${i + 1} terminée` }, how: { en: `Submit every activity of ${m.title.en}`, fr: `Rendre toutes les activités de ${m.title.fr ?? m.title.en}` }, Icon: BadgeCheck, tone: 'from-orange-500 to-rose-500', got: activitiesOf(m.id).some((a) => myActIds.has(a.id)) && activitiesOf(m.id).filter((a) => myActIds.has(a.id)).every((a) => done(a.id)) }]),
    { id: 'all', l: { en: 'Full course', fr: 'Parcours complet' }, how: { en: 'Submit every activity of the course', fr: 'Rendre toutes les activités du cours' }, Icon: ClipboardCheck, tone: 'from-violet-500 to-fuchsia-500', got: inCourse.length > 0 && inCourse.every((a) => done(a.id)) },
    { id: 'top', l: { en: 'High flyer', fr: 'Excellence' }, how: { en: 'Get 16/20 or more on an activity', fr: 'Obtenir 16/20 ou plus à une activité' }, Icon: Star, tone: 'from-amber-400 to-orange-500', got: mine.some((g) => g.grade >= 16) },
    { id: 'perfect', l: { en: 'Perfect score', fr: 'Sans faute' }, how: { en: 'Get 20/20 on an activity', fr: 'Obtenir 20/20 à une activité' }, Icon: Trophy, tone: 'from-yellow-400 to-amber-500', got: mine.some((g) => g.grade >= 20) },
    { id: 'exam', l: { en: 'Exam passed', fr: 'Examen réussi' }, how: { en: 'Pass the final exam', fr: 'Réussir l’examen final' }, Icon: Award, tone: 'from-emerald-500 to-green-600', got: !!final?.released && !!final.passed },
    { id: 'survey', l: { en: 'Voice heard', fr: 'Avis donné' }, how: { en: 'Answer the course feedback survey', fr: 'Répondre au questionnaire d’évaluation' }, Icon: MessageSquareHeart, tone: 'from-pink-500 to-rose-500', got: !!survey?.submittedAt },
    { id: 'cert', l: { en: 'Certified', fr: 'Certifié' }, how: { en: 'Receive your certificate', fr: 'Recevoir votre certificat' }, Icon: BadgeCheck, tone: 'from-red-500 to-orange-500', got: certs.length > 0 },
  ];
  // Badges tied to a hidden menu are left out.
  const off: Record<string, boolean | undefined> = { diag: hiddenMenus.exam, exam: hiddenMenus.exam, survey: hiddenMenus.survey, cert: hiddenMenus.certificate };
  return all.filter((b) => !off[b.id]);
}

function BadgeTile({ b }: { b: Badge }) {
  const { pick } = useI18n();
  return (
    <div className={cx('flex flex-col items-center rounded-xl border border-line p-4 text-center', !b.got && 'opacity-50 grayscale')}>
      <span className={cx('grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br text-white shadow', b.tone)}><b.Icon size={24} /></span>
      <div className="mt-2 text-sm font-semibold">{pick(b.l)}</div>
      <div className="mt-0.5 text-xs text-muted">{pick(b.how)}</div>
      <div className={cx('mt-2 text-[11px] font-semibold uppercase tracking-wide', b.got ? 'text-ok' : 'text-muted')}>{b.got ? pick({ en: 'earned', fr: 'obtenu' }) : pick({ en: 'to earn', fr: 'à obtenir' })}</div>
    </div>
  );
}

export function BadgesPage() {
  const { pick } = useI18n();
  const bs = useBadges();
  return (
    <>
      <PageHeader title={pick({ en: 'Badges', fr: 'Badges' })}>{pick({ en: `You have earned ${bs.filter((b) => b.got).length} of ${bs.length} badges. They follow your own progress and are only visible to you.`, fr: `Vous avez obtenu ${bs.filter((b) => b.got).length} badges sur ${bs.length}. Ils suivent votre propre progression et ne sont visibles que par vous.` })}</PageHeader>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{bs.map((b) => <BadgeTile key={b.id} b={b} />)}</div>
    </>
  );
}

/** Dashboard card: badge count and the latest ones. */
export function BadgesCard() {
  const { pick } = useI18n();
  const bs = useBadges();
  const got = bs.filter((b) => b.got);
  return (
    <Card className="card-hover p-5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-300"><Trophy size={18} /></span><div><div className="text-sm text-muted">{pick({ en: 'Badges', fr: 'Badges' })}</div><div className="font-semibold">{got.length} / {bs.length}</div></div>
      <div className="ml-auto flex -space-x-2">{got.slice(-4).map((b) => <span key={b.id} title={pick(b.l)} className={cx('grid h-8 w-8 place-items-center rounded-full border-2 border-surface bg-gradient-to-br text-white', b.tone)}><b.Icon size={14} /></span>)}</div></div>
      <Link to="/badges" className="mt-3 inline-block text-sm font-semibold text-accent">{pick({ en: 'See my badges', fr: 'Voir mes badges' })} →</Link></Card>
  );
}
