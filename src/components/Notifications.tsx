import { activityIn, bare, cfgPath, space, courseNow, examsOf, isFinal, spaceOfId } from '../lib/space';
import { courseLabel, courses, enrolledCourses, spaceOf } from '../data/courses';
import { useCatalog } from '../lib/catalog';
import { useCourse } from '../lib/course';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, query, where, type Timestamp } from 'firebase/firestore';
import { FlaskConical, MessagesSquare, Award, Bell, BookOpenCheck, CalendarRange, CheckCheck, ClipboardCheck, GraduationCap, Hand, Megaphone, MessageSquareHeart, RotateCcw, Timer, Unlock, UserCheck, UserRound, X } from 'lucide-react';
import { db, PROFESSOR_EMAIL } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { DEMO, useSession } from '../lib/session';
import { canStart, useMine, useOne, type Attempt, type Certificate, type ExamCfg, type Result } from '../lib/exam';
import { gradeIsCurrent, savePrefs, useDoc, useMembers, useNotices, usePrefs, type Grade, type NoticeDoc, type Submission } from '../lib/data';
import { activities } from '../data/activities';
import type { L10n } from '../data/types';
import { useCalendarItems, type Announcement } from '../pages/Community';
import { useAuth } from '../lib/auth';
import { cx } from './ui';
import { invitesOf, useMyChats, useDirectory, useReads, unreadOf, CLASS_ID } from '../lib/chat';

// Only in-app paths may become links (notices can be written by participants): no //host, no backslash, no spaces.
/** Where an older professor notice with no link leads. */
const PROF_TO: Partial<Record<string, string>> = { retake: '/admin/exams?tab=mark', attempt: '/admin/grading', request: '/admin/grading', profile: '/admin/participants', report: '/messages' };
const SAFE_TO = /^\/(?![/\\])[\w\-/?=&.#%]*$/;

/** Unread chats, as notices (both roles). */
function useChatNotices(enabled: boolean): Notice[] {
  const { uid } = useSession();
  const chats = useMyChats(enabled ? uid : null);
  const reads = useReads(enabled ? uid : null);
  const people = useDirectory(enabled);
  return useMemo(() => {
    const nameOf = (id?: string) => people.find((p) => p.id === id)?.name ?? '';
    const msgs = unreadOf(chats, reads, uid).map((c) => {
      const where = c.kind === 'direct' ? '' : c.id === CLASS_ID ? ' · Class' : ` · ${c.name ?? ''}`;
      return { id: `chat-${c.id}-${c.lastAt?.toMillis()}`, ms: c.lastAt?.toMillis() ?? 0, kind: 'message' as const, title: { en: `${nameOf(c.lastFrom)}${where}`, fr: `${nameOf(c.lastFrom)}${where}` }, body: c.lastText, to: `/messages?c=${c.id}` };
    });
    // Invitations to a group, and (for the group's creator) the people who declined one.
    const invites = invitesOf(chats, uid).map((c) => ({ id: `invite-${c.id}`, ms: Math.max(c.createdAt?.toMillis() ?? 0, c.lastAt?.toMillis() ?? 0) || Date.now(), kind: 'message' as const,
      title: { en: `Invitation: ${c.name ?? ''}`, fr: `Invitation : ${c.name ?? ''}` }, body: { en: `${nameOf(c.createdBy)} invites you to this group. Accept or decline it in Messages.`, fr: `${nameOf(c.createdBy)} vous invite dans ce groupe. Acceptez ou refusez dans Messages.` }, to: '/messages' }));
    const declined = chats.filter((c) => c.createdBy === uid).flatMap((c) => (c.declined ?? []).map((d) => ({ id: `declined-${c.id}-${d}`, ms: c.seen?.[d]?.toMillis() ?? 0, kind: 'message' as const,
      title: { en: `${nameOf(d)} declined`, fr: `${nameOf(d)} a refusé` }, body: { en: `Your invitation to “${c.name ?? ''}” was declined.`, fr: `Votre invitation à « ${c.name ?? ''} » a été refusée.` }, to: `/messages?c=${c.id}` })));
    return [...msgs, ...invites, ...declined];
  }, [chats, reads, uid, people]);
}

// The bell in the header. Notifications are computed from what is already in the database
// (nothing extra is stored). "Read" is only the time the bell was last opened, kept in this browser.

type Kind = 'message' | 'announcement' | 'calendar' | 'grade' | 'opens' | 'exam' | 'results' | 'survey' | 'certificate' | 'registration' | 'submission' | 'correction' | 'attempt' | 'request' | 'profile' | 'reminder' | 'lab';
/** course: the course the notice belongs to (opening it switches to that course); none = any course. */
export interface Notice { id: string; ms: number; kind: Kind; title: L10n | string; body?: L10n | string; to?: string; daily?: boolean; course?: string }

const ICON: Record<Kind, { I: typeof Bell; c: string }> = {
  message: { I: MessagesSquare, c: 'bg-blue-500/15 text-blue-600 dark:text-blue-300' },
  announcement: { I: Megaphone, c: 'bg-sky-500/15 text-sky-600 dark:text-sky-300' },
  calendar: { I: CalendarRange, c: 'bg-violet-500/15 text-violet-600 dark:text-violet-300' },
  grade: { I: CheckCheck, c: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' },
  opens: { I: Unlock, c: 'bg-teal-500/15 text-teal-600 dark:text-teal-300' },
  exam: { I: Timer, c: 'bg-orange-500/15 text-orange-600 dark:text-orange-300' },
  results: { I: ClipboardCheck, c: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' },
  survey: { I: MessageSquareHeart, c: 'bg-pink-500/15 text-pink-600 dark:text-pink-300' },
  certificate: { I: Award, c: 'bg-amber-500/15 text-amber-600 dark:text-amber-300' },
  registration: { I: UserCheck, c: 'bg-red-500/15 text-red-600 dark:text-red-300' },
  submission: { I: GraduationCap, c: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' },
  correction: { I: BookOpenCheck, c: 'bg-lime-500/15 text-lime-700 dark:text-lime-300' },
  attempt: { I: RotateCcw, c: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300' },
  request: { I: Hand, c: 'bg-rose-500/15 text-rose-600 dark:text-rose-300' },
  reminder: { I: Bell, c: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  profile: { I: UserRound, c: 'bg-slate-500/15 text-slate-600 dark:text-slate-300' },
  lab: { I: FlaskConical, c: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300' },
};
/** A stored notice's kind as shown by the bell. */
/** Stable filter (a new array each render would restart the listener). */
const RELEASED: [string, unknown] = ['released', true];
const KIND_OF: Record<NoticeDoc['kind'], Kind> = { opened: 'opens', access: 'opens', correction: 'correction', grade: 'grade', 'exam-reset': 'exam', courses: 'profile', attempt: 'attempt', retake: 'exam', profile: 'profile', request: 'request', report: 'request' };

const DAY = 86_400_000;
/** Calendar items show up as a reminder this long before they happen. */
const SOON = 2 * DAY;
const KEEP = 30 * DAY;
const ms = (t?: Timestamp) => t?.toMillis() ?? 0;
const actTitle = (id: string) => activities.find((a) => a.id === id)?.title;

interface Pending { id: string; name: string; organisation?: string; createdAt?: Timestamp }
function usePendingUsers(enabled: boolean): Pending[] {
  const [v, setV] = useState<Pending[]>([]);
  useEffect(() => {
    if (!enabled || DEMO) { setV([]); return; }
    return onSnapshot(query(collection(db, 'users'), where('status', '==', 'pending')),
      (s) => setV(s.docs.filter((d) => String(d.get('email')).toLowerCase() !== PROFESSOR_EMAIL).map((d) => ({ id: d.id, ...(d.data() as Omit<Pending, 'id'>) }))), () => setV([]));
  }, [enabled]);
  return v;
}

/** Calendar reminders shared by both roles: what happens in the next two days. */
function useSoon(enabled: boolean): Notice[] {
  const items = useCalendarItems();
  const now = Date.now();
  return enabled ? items.filter((it) => it.ms > now && it.ms - now <= SOON).map((it) => ({
    id: `cal-${it.kind}-${it.ms}-${it.title}`, ms: it.ms - SOON, kind: 'calendar' as const, title: it.title,
    body: { en: `${new Date(it.ms).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, fr: `${new Date(it.ms).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` },
    to: it.to ?? '/calendar',
  })) : [];
}

function useParticipantNotices(live: boolean): Notice[] {
  const { uid, hiddenMenus: h, grades, schedule, statuses, myActIds, release } = useSession();
  // Notices and announcements of every course I follow: those of another course carry it (opening one switches course).
  const auth = useAuth();
  const mySpaces = useMemo(() => new Set(enrolledCourses(auth.profile?.courses).map((c) => spaceOf(c.id))), [JSON.stringify(auth.profile?.courses)]); // eslint-disable-line react-hooks/exhaustive-deps
  const storedAll = useNotices(live ? uid : null, live ? 'participant' : null, true);
  const stored = useMemo(() => storedAll.filter((n) => mySpaces.has(n.space ?? 'cdo')), [storedAll, mySpaces]);
  const annAll = useAll<Announcement>('announcements', live && !h.announcements && mySpaces.size > 0, [...mySpaces].sort().slice(0, 10));
  const ann = useMemo(() => annAll.filter((a) => mySpaces.has(a.space ?? 'cdo')), [annAll, mySpaces]);
  const soon = useSoon(live && !h.calendar);
  const exam = useOne<ExamCfg>(live ? cfgPath('exam') : null);
  const survey = useDoc<{ open?: boolean; openedAt?: Timestamp }>(cfgPath('survey'), live && !h.survey);
  const mySurvey = useDoc<{ submittedAt?: unknown }>(`surveys/${uid ?? '_'}`, live && !h.survey && !!survey?.open);
  const results = useMine<Result>('results', live && !h.exam && !h.results ? uid : null, false, RELEASED); // only released results: the rules refuse any other list
  const attempts = useMine<Attempt>('attempts', live && !h.exam ? uid : null, false);
  const certs = useMine<Certificate>('certificates', live && !h.certificate ? uid : null, false);
  return useMemo(() => {
    if (!live) return [];
    const now = Date.now();
    const out: Notice[] = [];
    const here = space();
    const courseOf = (sp?: string) => (sp ?? 'cdo') === here ? undefined : enrolledCourses(auth.profile?.courses).find((c) => spaceOf(c.id) === (sp ?? 'cdo'))?.id;
    for (const a of ann.filter((x) => !x.hidden)) out.push({ id: `ann-${a.id}`, ms: ms(a.at) || now, kind: 'announcement', title: a.title, body: a.body.slice(0, 140), to: '/announcements', course: courseOf(a.space) });
    out.push(...soon);
    // Notices the professor's actions left (opened, reopened, corrections, grades, exam resets, enrolment).
    const storedGrades = new Map<string, number>();
    for (const n of stored) {
      const other = courseOf(n.space);
      if (!other && n.aid && !myActIds.has(n.aid)) continue;
      if (!other && n.uid === '*' && n.kind === 'opened' && n.aid && statuses[n.aid] === 'locked') continue;
      if ((n.kind === 'opened' || n.kind === 'access') && h.activities) continue;
      if ((n.kind === 'exam-reset') && h.exam) continue;
      if (n.kind === 'grade' && n.aid) storedGrades.set(n.aid, Math.max(storedGrades.get(n.aid) ?? 0, ms(n.at) || now));
      out.push({ id: `n-${n.id}`, ms: ms(n.at) || now, kind: KIND_OF[n.kind] ?? 'announcement', title: n.text, body: n.aid ? activityIn(n.aid)?.title : undefined, to: n.to, course: n.kind === 'courses' ? undefined : other });
    }
    // Corrections released on a date.
    for (const a of activities.filter((x) => x.hasKey && myActIds.has(x.id) && release.rule?.[x.id] === 'date')) {
      const at = ms(release.date?.[a.id]);
      if (at && at <= now) out.push({ id: `rel-${a.id}-${at}`, ms: at, kind: 'correction', title: { en: `The correction of ${bare(a.id)} is available`, fr: `La correction de ${bare(a.id)} est disponible` }, body: a.title, to: `/course/${courseNow()}/activity/${a.id}` });
    }
    for (const g of grades.filter((x) => x.released && !((storedGrades.get(x.activityId) ?? 0) >= ms(x.gradedAt)))) out.push({ id: `grade-${g.id}-${ms(g.gradedAt)}`, ms: ms(g.gradedAt), kind: 'grade', title: { en: `Your grade for ${bare(g.activityId)} is out`, fr: `Votre note pour ${bare(g.activityId)} est disponible` }, body: actTitle(g.activityId), to: `/course/${courseNow()}/activity/${g.activityId}` });
    if (!h.activities) for (const a of activities.filter((x) => myActIds.has(x.id))) {
      const from = ms(schedule[a.id]?.from);
      if (from && from <= now && statuses[a.id] !== 'locked') out.push({ id: `open-${a.id}-${from}`, ms: from, kind: 'opens', title: { en: `${bare(a.id)} is open`, fr: `${bare(a.id)} est ouverte` }, body: a.title, to: `/course/${courseNow()}/activity/${a.id}` });
    }
    // Daily reminder: open activities not submitted yet (not started or in progress). A new one each day, so it shows as unread once a day.
    if (!h.activities) {
      const todo = activities.filter((a) => myActIds.has(a.id) && (statuses[a.id] === 'available' || statuses[a.id] === 'in-progress'));
      if (todo.length) {
        const day = new Date(now); day.setHours(0, 0, 0, 0);
        const notStarted = todo.filter((a) => statuses[a.id] === 'available').map((a) => a.id);
        const inProgress = todo.filter((a) => statuses[a.id] === 'in-progress').map((a) => a.id);
        const part = (en: string, fr: string, ids: string[]) => ids.length ? [{ en: `${en}: ${ids.join(', ')}`, fr: `${fr} : ${ids.join(', ')}` }] : [];
        const bits = [...part('Not started', 'Pas commencées', notStarted), ...part('In progress', 'En cours', inProgress)];
        out.push({ id: `todo-${day.getTime()}`, ms: day.getTime(), kind: 'reminder', daily: true,
          title: todo.length === 1 ? { en: `Reminder: ${todo[0].id} is not submitted yet`, fr: `Rappel : ${todo[0].id} n’est pas encore rendue` } : { en: `Reminder: ${todo.length} activities are not submitted yet`, fr: `Rappel : ${todo.length} activités ne sont pas encore rendues` },
          body: { en: bits.map((b) => b.en).join(' · '), fr: bits.map((b) => b.fr).join(' · ') },
          to: todo.length === 1 ? `/course/${courseNow()}/activity/${todo[0].id}` : '/activities' });
      }
    }
    if (!h.exam) for (const e of examsOf()) {
      const c = exam?.[e];
      const name: L10n = isFinal(e) ? { en: 'The final exam', fr: 'L’examen final' } : { en: 'The diagnostic test', fr: 'Le test diagnostique' };
      const started = attempts.some((x) => x.examId === e);
      const since = Math.max(ms(c?.opensAt) <= now ? ms(c?.opensAt) : 0, ms(c?.openedAt));
      if (canStart(c, now) && !started) out.push({ id: `exam-${e}-${since}`, ms: since || now, kind: 'exam', title: { en: `${name.en} is open`, fr: `${name.fr} est ouvert` }, to: '/exam' });
    }
    for (const r of results.filter((x) => x.released)) {
      const e = r.examId;
      out.push({ id: `res-${r.id}-${r.n ?? 1}`, ms: ms(exam?.[e]?.releasedAt), kind: 'results', title: isFinal(e) ? { en: 'Your final exam result is out', fr: 'Votre résultat à l’examen final est disponible' } : { en: 'Your diagnostic result is out', fr: 'Votre résultat au diagnostic est disponible' }, to: '/results' });
    }
    if (survey?.open && mySurvey && !mySurvey.submittedAt) out.push({ id: `survey-${ms(survey.openedAt)}`, ms: ms(survey.openedAt), kind: 'survey', title: { en: 'The course feedback survey is open', fr: 'Le questionnaire d’évaluation est ouvert' }, body: { en: 'About 3 minutes, anonymous.', fr: 'Environ 3 minutes, anonyme.' }, to: '/survey' });
    for (const c of certs) out.push({ id: `cert-${c.id}`, ms: ms(c.issuedAt), kind: 'certificate', title: { en: 'Your certificate is ready', fr: 'Votre certificat est prêt' }, to: '/certificate' });
    return out;
  }, [live, ann, soon, grades, schedule, statuses, h, exam, attempts, results, survey, mySurvey, certs, myActIds, stored, release, auth.profile?.courses]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** An id without its course prefix: 'fund.M1-1' → 'M1-1'. */
const short = (id: string) => (id.includes('.') ? id.slice(id.indexOf('.') + 1) : id);

/** Every document of a collection, unfiltered (the professor's bell covers all courses). */
/** A whole collection (professor), or only the items of the given course spaces (participant: announcements). */
function useAll<T,>(coll: string, enabled: boolean, spaces?: string[]): T[] {
  const [v, setV] = useState<T[]>([]);
  const key = spaces?.join() ?? '';
  useEffect(() => {
    if (!enabled) { setV([]); return; }
    const q = spaces ? query(collection(db, coll), where('space', 'in', spaces)) : collection(db, coll);
    return onSnapshot(q, (s) => setV(s.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T)), () => setV([]));
  }, [coll, enabled, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

/** The professor's bell covers every course: each notice carries its course, and opening it switches to that course. */
function useProfessorNotices(live: boolean): Notice[] {
  const { uid: me } = useSession();
  const pending = usePendingUsers(live);
  const soon = useSoon(live);
  const members = useMembers(live);
  const submissions = useAll<Submission>('submissions', live);
  const grades = useAll<Grade>('grades', live);
  const attempts = useAll<Attempt>('attempts', live);
  const results = useAll<Result>('results', live);
  const surveys = useAll<{ id: string; submittedAt?: Timestamp }>('surveys', live);
  const stored = useNotices(live ? me : null, live ? 'professor' : null, true);
  const { version: catalogVersion } = useCatalog();
  return useMemo(() => {
    if (!live) return [];
    const out: Notice[] = [];
    const name = (uid: string) => members.find((m) => m.id === uid)?.name ?? '';
    // A participant who follows the course of this space (records of people who left a course stay quiet).
    const inSp = (uid: string, sp: string) => members.some((m) => m.id === uid && enrolledCourses(m.courses).some((c) => spaceOf(c.id) === sp));
    const courseOf = (sp: string) => courses.find((c) => spaceOf(c.id) === sp)?.id;
    // What participants did that leaves no other trace here: new attempts, exam retakes, requests, profile changes.
    for (const n of stored) {
      if (!n.from || !members.some((m) => m.id === n.from)) continue;
      const who = name(n.from);
      out.push({ id: `n-${n.id}`, ms: ms(n.at), kind: KIND_OF[n.kind] ?? 'request', title: { en: `${who} ${n.text.en}`, fr: `${who} ${n.text.fr}` }, body: n.aid ? activityIn(n.aid)?.title : undefined, to: n.to ?? PROF_TO[n.kind], course: n.kind === 'profile' ? undefined : courseOf(n.space ?? 'cdo') });
    }
    for (const p of pending) out.push({ id: `reg-${p.id}`, ms: ms(p.createdAt), kind: 'registration', title: { en: `New registration: ${p.name}`, fr: `Nouvelle inscription : ${p.name}` }, body: { en: `${p.organisation ? `${p.organisation} · ` : ''}waiting for your approval`, fr: `${p.organisation ? `${p.organisation} · ` : ''}en attente de votre validation` }, to: '/admin/registrations' });
    // Submitted work: to grade (no grade yet for that attempt), or an interactive lab completed (labs are not graded).
    for (const s of submissions.filter((x) => x.status === 'submitted')) {
      const sp = spaceOfId(s.activityId), a = activityIn(s.activityId), course = courseOf(sp);
      if (!a || !inSp(s.uid, sp)) continue;
      if (a.lab) {
        out.push({ id: `lab-${s.id}-${s.attempt ?? 1}-${ms(s.submittedAt)}`, ms: ms(s.submittedAt), kind: 'lab', title: { en: `${name(s.uid)} completed the lab ${short(s.activityId)}`, fr: `${name(s.uid)} a terminé le lab ${short(s.activityId)}` }, body: a.title, to: `/course/${course}/activity/${s.activityId}`, course });
        continue;
      }
      const g = grades.find((x) => x.id === s.id);
      if (gradeIsCurrent(g, s)) continue;
      out.push({ id: `sub-${s.id}-${s.attempt ?? 1}-${ms(s.submittedAt)}`, ms: ms(s.submittedAt), kind: 'submission', title: { en: `${name(s.uid)} submitted ${short(s.activityId)}`, fr: `${name(s.uid)} a rendu ${short(s.activityId)}` }, body: { en: 'To grade', fr: 'À noter' }, to: `/admin/grading?s=${encodeURIComponent(s.id)}`, course });
    }
    for (const a of attempts.filter((x) => x.status === 'submitted' && !results.some((r) => r.id === x.id))) {
      const sp = spaceOfId(a.examId);
      if (!inSp(a.uid, sp)) continue;
      out.push({ id: `att-${a.id}-${a.n ?? 1}`, ms: ms(a.submittedAt), kind: 'exam', title: { en: `${name(a.uid)} finished the ${isFinal(a.examId) ? 'final exam' : 'diagnostic'}`, fr: `${name(a.uid)} a terminé ${isFinal(a.examId) ? 'l’examen final' : 'le diagnostic'}` }, body: { en: 'To mark', fr: 'À corriger' }, to: `/admin/exams?tab=mark&a=${encodeURIComponent(a.id)}`, course: courseOf(sp) });
    }
    for (const r of results.filter((x) => x.pending && inSp(x.uid, spaceOfId(x.examId)))) {
      const at = attempts.find((x) => x.id === r.id);
      out.push({ id: `rev-${r.id}-${r.n ?? 1}`, ms: ms(at?.submittedAt) || ms((r as { markedAt?: Timestamp }).markedAt), kind: 'exam', title: { en: `${name(r.uid)}: written answer to review`, fr: `${name(r.uid)} : réponse rédigée à relire` }, body: { en: 'Final exam', fr: 'Examen final' }, to: `/admin/exams?tab=mark&a=${encodeURIComponent(r.id)}`, course: courseOf(spaceOfId(r.examId)) });
    }
    // Survey answers: surveys/{uid} (5-day program) or surveys/{space}.{uid}.
    for (const s of surveys.filter((x) => x.submittedAt)) {
      const sp = spaceOfId(s.id), uid = s.id.includes('.') ? s.id.slice(s.id.indexOf('.') + 1) : s.id;
      if (!inSp(uid, sp)) continue;
      out.push({ id: `srv-${s.id}`, ms: ms(s.submittedAt), kind: 'survey', title: { en: 'New course feedback answer', fr: 'Nouvelle réponse à l’évaluation' }, body: { en: 'Anonymous', fr: 'Anonyme' }, to: '/admin/survey', course: courseOf(sp) });
    }
    out.push(...soon);
    return out;
  }, [live, pending, submissions, grades, members, attempts, results, surveys, soon, stored, catalogVersion]); // eslint-disable-line react-hooks/exhaustive-deps
}

const SEEN = 'cdo-notif-seen';
const readSeen = (uid: string | null) => { try { return Number(localStorage.getItem(`${SEEN}-${uid}`) ?? 0); } catch { return 0; } };

/** The bell, its unread count and the list. */
export function NotificationBell() {
  const { pick, lang } = useI18n();
  const { role, uid } = useSession();
  const { course: current, choose } = useCourse();
  const live = !DEMO && !!uid;
  const { hiddenMenus } = useSession();
  const chatN = useChatNotices(live && !(role === 'participant' && hiddenMenus.messages));
  const part = useParticipantNotices(live && role === 'participant');
  const prof = useProfessorNotices(live && role === 'professor');
  // "Read" is kept with the account (prefs/{uid}), so it follows the user across devices; the older per-browser time still counts.
  const prefs = usePrefs(live ? uid : null);
  const [local, setLocal] = useState(() => readSeen(uid));
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => setLocal(readSeen(uid)), [uid]);
  const seen = Math.max(local, prefs?.bellSeen ?? 0);
  const now = Date.now();
  const list = useMemo(() => [...(role === 'professor' ? prof : part), ...chatN].filter((n) => now - n.ms < KEEP || n.kind === 'registration' || n.kind === 'submission').sort((a, b) => b.ms - a.ms).slice(0, 40), [role, prof, part, chatN, now]);
  const unread = list.filter((n) => n.ms > seen).length;
  const markRead = () => { const t = Date.now(); setLocal(t); void savePrefs(uid, { bellSeen: t }); };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey); document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [open]);
  if (!role || DEMO) return null;
  const when = (t: number) => {
    const d = Math.round((Date.now() - t) / 60000);
    if (t > Date.now()) return '';
    if (d < 1) return pick({ en: 'just now', fr: 'à l’instant' });
    if (d < 60) return pick({ en: `${d} min ago`, fr: `il y a ${d} min` });
    if (d < 1440) return pick({ en: `${Math.round(d / 60)} h ago`, fr: `il y a ${Math.round(d / 60)} h` });
    return new Date(t).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short' });
  };
  const text = (v?: L10n | string) => (v === undefined ? '' : typeof v === 'string' ? v : pick(v));
  const label = pick({ en: 'Notifications', fr: 'Notifications' });
  return (
    <div ref={box} className="relative">
      <button onClick={() => { if (open) markRead(); setOpen(!open); }} className="relative rounded-lg p-2 text-muted hover:bg-raised hover:text-ink" aria-label={unread ? `${label} (${unread})` : label} aria-expanded={open} aria-haspopup="dialog" title={label}>
        <Bell size={18} />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 animate-ping rounded-full bg-red-500 opacity-60 [animation-duration:2s] motion-reduce:hidden h-[18px] w-[18px]" aria-hidden />}
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white tabular-nums ring-2 ring-surface" data-bell-count>{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div role="dialog" aria-label={label} className="fixed inset-x-2 top-16 z-50 max-h-[75vh] overflow-hidden rounded-xl border border-line bg-surface shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-96">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <span className="font-semibold">{label}</span>
            {unread > 0 && <span className="rounded-full bg-red-600/10 px-2 text-xs font-semibold text-red-600">{pick({ en: `${unread} new`, fr: `${unread} nouvelle${unread > 1 ? 's' : ''}` })}</span>}
            <button onClick={markRead} disabled={!unread} className="ml-auto text-xs font-semibold text-accent disabled:text-muted">{pick({ en: 'Mark all as read', fr: 'Tout marquer comme lu' })}</button>
            <button onClick={() => { markRead(); setOpen(false); }} className="rounded-lg p-1 text-muted hover:bg-raised hover:text-ink" aria-label={pick({ en: 'Close', fr: 'Fermer' })}><X size={16} /></button>
          </div>
          {list.length === 0 ? <p className="px-4 py-8 text-center text-sm text-muted">{pick({ en: 'Nothing new for now.', fr: 'Rien de nouveau pour le moment.' })}</p>
            : <ul className="max-h-[calc(75vh-3.25rem)] divide-y divide-line overflow-y-auto">{list.map((n) => {
              const { I, c } = ICON[n.kind];
              const isNew = n.ms > seen;
              const inner = <><span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', c)}><I size={16} /></span>
                <span className="min-w-0 flex-1"><span className={cx('block text-sm', isNew ? 'font-semibold' : 'text-ink/90')}>{text(n.title)}</span>
                  {n.body && <span className="mt-0.5 block truncate text-xs text-muted">{text(n.body)}</span>}
                  <span className="mt-0.5 block text-[11px] text-muted">{n.daily ? pick({ en: 'Today', fr: 'Aujourd’hui' }) : when(n.ms)}{n.course && n.course !== current && <span className="ml-1.5 rounded-full bg-raised px-1.5 py-px font-medium text-ink/80" data-notice-course>{pick(courseLabel(n.course))}</span>}</span></span>
                {isNew && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-600" aria-label={pick({ en: 'new', fr: 'nouveau' })} />}</>;
              return <li key={n.id}>{n.to && SAFE_TO.test(n.to) ? <Link to={n.to} onClick={() => { markRead(); setOpen(false); if (n.course && n.course !== current) choose(n.course); }} className="flex gap-3 px-4 py-3 hover:bg-raised">{inner}</Link> : <div className="flex gap-3 px-4 py-3">{inner}</div>}</li>;
            })}</ul>}
        </div>
      )}
    </div>
  );
}
