import { cfgId, cfgPath, examsOf, inSpace, space } from './space';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { autoRelease, useCertCfg, useOne, type ExamCfg } from './exam';
import type { ActivityStatus, Course, Role } from '../data/types';
import { courseActivityIds, courses, enrolledCourses, spaceOf } from '../data/courses';
import { demoStatuses } from '../data/demo';
import { activities } from '../data/activities';
import { useAuth } from './auth';
import { effectiveOpen, openForAll, publicLinks, saveLinks, setOpen, setRemoved, type LinkKind, type LinkMaster, setRelease, type ActivitiesCfg, type Schedule, statusOf, useAllAccess, useDoc, useGrades, useMembers, useSubmissions, type AccessMap, type Grade, type Member, type MenuId, type ReleaseCfg, type Submission } from './data';

/** Local preview builds only (VITE_DEMO=1): lets screenshots be taken without a real account. Never set for the published site. */
export const DEMO = import.meta.env.VITE_DEMO === '1';

// Session for the pages: the role comes from the real account (auth.tsx); activity opening, answers and links come
// from Firestore (data.ts). Exams and certificates live in exam.ts.

type Theme = 'light' | 'dark';

interface Session {
  role: Role | null;
  uid: string | null;
  userName: string;
  signIn: (r: Role) => void;
  signOut: () => void;
  theme: Theme;
  toggleTheme: () => void;
  /** Activity statuses for the signed-in participant (the professor sees every activity as available). */
  statuses: Record<string, ActivityStatus>;
  /** My submissions (participant) or every submission (professor). */
  submissions: Submission[];
  /** Approved participants (professor only). */
  members: Member[];
  /** My released grades (participant) or every grade (professor). */
  grades: Grade[];
  release: ReleaseCfg;
  /** Which activities the professor opened. */
  opened: Record<string, boolean>;
  setOpened: (ids: string[], open: boolean) => Promise<void>;
  /** Per-participant overrides: every participant's (professor) or my own (participant, under my uid). */
  access: Record<string, AccessMap>;
  /** Participant menus hidden by the professor. */
  hiddenMenus: Partial<Record<MenuId, boolean>>;
  /** Planned opening and closing dates per activity. */
  schedule: Schedule;
  /** Private Drive links to each Part's full slides and each activity's handout (set by the professor). */
  slideLinks: Record<string, string>;
  setSlideLink: (part: string, url: string) => Promise<void>;
  docLinks: Record<string, string>;
  setDocLink: (activity: string, url: string) => Promise<void>;
  /** Professor: which links are shared with participants. */
  linkShared: (kind: LinkKind, id: string) => boolean;
  allLinksOff: boolean;
  setLinkShared: (kind: LinkKind, id: string, shared: boolean) => Promise<void>;
  setAllLinksOff: (off: boolean) => Promise<void>;
  /** Courses the signed-in participant is enrolled in (every course for the professor), and their activities. */
  myCourses: Course[];
  myActIds: Set<string>;
  /** Activities the professor took out of the course (hidden from participants, not counted in progress). */
  removed: Set<string>;
  setRemoved: (ids: string[], removed: boolean) => Promise<void>;
  /** Firestore data has arrived. */
  loaded: boolean;
}

const Ctx = createContext<Session | null>(null);

const safeGet = (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const safeSet = (k: string, v: string | null) => {
  try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* ignore */ }
};

function initialTheme(): Theme {
  try {
    const v = localStorage.getItem('cdo-theme');
    if (v === 'light' || v === 'dark') return v;
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const authState = useAuth();
  const [demoRole, setDemoRole] = useState<Role | null>(() => {
    if (!DEMO) return null;
    const v = safeGet('cdo-demo-role');
    return v === 'participant' || v === 'professor' ? v : null;
  });
  const role: Role | null = DEMO ? demoRole
    : authState.isProfessor ? 'professor'
    : authState.profile?.status === 'approved' ? 'participant' : null;
  const live = !DEMO && role !== null;
  const uid = DEMO ? null : authState.user?.uid ?? null;

  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [demoOpened, setDemoOpened] = useState<Record<string, boolean>>(() => Object.fromEntries(Object.entries(demoStatuses).map(([k, s]) => [k, s !== 'locked'])));
  const [demoLinks, setDemoLinks] = useState<LinkMaster>({ slides: {}, docs: {} });

  const cfgActs = useDoc<ActivitiesCfg>(cfgPath('activities'), live);
  // Re-check scheduled opening and closing dates every 30 seconds.
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setTick(Date.now()), 30000); return () => clearInterval(t); }, []);
  const cfgLinks = useDoc<{ slides?: Record<string, string>; docs?: Record<string, string> }>(cfgPath('links'), live);
  const privLinks = useDoc<LinkMaster>(`private/${cfgId('links')}`, live && role === 'professor');
  // Master copy (professor). Before the first save, it starts from the links already published.
  const master = useMemo<LinkMaster>(() => DEMO ? demoLinks : privLinks?.slides || privLinks?.docs ? privLinks
    : { slides: cfgLinks?.slides ?? {}, docs: cfgLinks?.docs ?? {}, off: privLinks?.off ?? {}, allOff: privLinks?.allOff ?? false }, [demoLinks, privLinks, cfgLinks]);
  // Only the records of the course space in use (activity ids carry their space; see lib/space.ts).
  const allSubs = useSubmissions(live ? uid : null, role === 'professor');
  const submissions = useMemo(() => allSubs.filter((x) => inSpace(x.activityId)), [allSubs]);
  const allMembers = useMembers(live && role === 'professor');
  // Participants enrolled in a course of this space (no list = the CDO courses, as before enrolment existed).
  const members = useMemo(() => allMembers.filter((m) => enrolledCourses(m.courses).some((c) => spaceOf(c.id) === space())), [allMembers]);
  const allGrades = useGrades(live ? uid : null, role === 'professor');
  const grades = useMemo(() => allGrades.filter((x) => inSpace(x.activityId)), [allGrades]);
  const release = useDoc<ReleaseCfg>(cfgPath('release'), live) ?? {};
  const allAccess = useAllAccess(live && role === 'professor');
  const myAccess = useDoc<{ acts?: AccessMap }>(`access/${uid ?? '_'}`, live && role === 'participant' && !!uid);
  const access = useMemo(() => role === 'professor' ? allAccess : uid ? { [uid]: myAccess?.acts ?? {} } : {}, [role, allAccess, uid, myAccess]);
  const ui = useDoc<{ hidden?: Partial<Record<MenuId, boolean>> }>(cfgPath('ui'), live);

  const opened = useMemo(() => DEMO ? demoOpened : Object.fromEntries(activities.map((a) => [a.id, openForAll(cfgActs, a.id, tick)])), [cfgActs, tick, demoOpened]);
  const statuses = useMemo<Record<string, ActivityStatus>>(() => {
    if (DEMO) return Object.fromEntries(activities.map((a) => [a.id, demoOpened[a.id] ? (demoStatuses[a.id] === 'locked' ? 'available' : demoStatuses[a.id]) : 'locked']));
    if (role === 'professor') return Object.fromEntries(activities.map((a) => [a.id, 'available' as ActivityStatus]));
    const mine = Object.fromEntries(submissions.map((s) => [s.activityId, s]));
    // A released grade counts only for the attempt it was given to, while that attempt is submitted.
    const graded = new Set(grades.filter((g) => g.released && mine[g.activityId]?.status === 'submitted' && (g.attempt ?? 1) === (mine[g.activityId]?.attempt ?? 1)).map((g) => g.activityId));
    return Object.fromEntries(activities.map((a) => [a.id, graded.has(a.id) ? 'corrected' : statusOf(effectiveOpen(opened, myAccess?.acts, a.id), mine[a.id])]));
  }, [role, submissions, opened, demoOpened, grades, myAccess]);

  // Rule “when everyone has submitted”: the professor's console releases the correction once every
  // approved participant who can see the activity has submitted it.
  useEffect(() => {
    if (DEMO || role !== 'professor' || !members.length) return;
    const ready = activities.filter((a) => a.hasKey && release.rule?.[a.id] === 'all' && !release.released?.[a.id]).filter((a) => {
      const who = members.filter((m) => effectiveOpen(opened, allAccess[m.id], a.id) || submissions.some((x) => x.id === `${m.id}__${a.id}`));
      return who.length > 0 && who.every((m) => submissions.some((x) => x.id === `${m.id}__${a.id}` && x.status === 'submitted'));
    });
    if (ready.length) void setRelease({ released: Object.fromEntries(ready.map((a) => [a.id, true])) }, release).catch(() => undefined);
  }, [role, members, submissions, release, opened, allAccess]);

  const certCfg = useCertCfg(!DEMO && live);
  // Exam results date: once it has passed, the professor's console marks the finished papers and releases them, once per date.
  const examCfg = useOne<ExamCfg>(!DEMO && live && role === 'professor' ? cfgPath('exam') : null);
  const autoBusy = useRef(false);
  useEffect(() => {
    if (!examCfg || autoBusy.current || !members.length) return;
    const due = examsOf().find((e) => { const c = examCfg[e]; return c?.resultsAt && tick >= c.resultsAt.toMillis() && c.resultsDone?.toMillis() !== c.resultsAt.toMillis(); });
    if (!due) return;
    autoBusy.current = true;
    void autoRelease(due, examCfg[due]!, members.map((m) => m.id)).catch(() => undefined).finally(() => { autoBusy.current = false; });
  }, [examCfg, tick, members]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('cdo-theme', theme); } catch { /* ignore */ }
  }, [theme]);

  const signIn = useCallback((r: Role) => { if (DEMO) { setDemoRole(r); safeSet('cdo-demo-role', r); } }, []);
  const authSignOut = authState.signOut;
  const signOut = useCallback(() => { if (DEMO) { setDemoRole(null); safeSet('cdo-demo-role', null); } else void authSignOut(); }, [authSignOut]);
  const userName = DEMO ? (role === 'professor' ? 'Chakir El Mostapha' : 'Salma Benali')
    : authState.profile?.name || authState.user?.displayName || authState.user?.email || '';

  const setOpened = useCallback(async (ids: string[], open: boolean) => {
    if (DEMO) { setDemoOpened((p) => ({ ...p, ...Object.fromEntries(ids.map((i) => [i, open])) })); return; }
    await setOpen(ids, open, cfgActs);
  }, [cfgActs]);
  const commitLinks = useCallback(async (m: LinkMaster, details: string) => { if (DEMO) { setDemoLinks(m); return; } await saveLinks(m, details); }, []);
  const setSlideLink = useCallback((k: string, url: string) => commitLinks({ ...master, slides: { ...master.slides, [k]: url } }, `slides ${k} link set`), [master, commitLinks]);
  const setDocLink = useCallback((k: string, url: string) => commitLinks({ ...master, docs: { ...master.docs, [k]: url } }, `documents ${k} link set`), [master, commitLinks]);
  const setLinkShared = useCallback((kind: LinkKind, k: string, shared: boolean) => commitLinks({ ...master, off: { ...master.off, [kind]: { ...master.off?.[kind], [k]: !shared } } }, `${kind === 'slides' ? 'slides' : 'documents'} ${k} ${shared ? 'shared' : 'not shared'}`), [master, commitLinks]);
  const setAllLinksOff = useCallback((off: boolean) => commitLinks({ ...master, allOff: off }, off ? 'all documents not shared' : 'documents shared again'), [master, commitLinks]);
  const linkShared = useCallback((kind: LinkKind, k: string) => !master.allOff && !master.off?.[kind]?.[k], [master]);
  const shownLinks = useMemo(() => role === 'professor' ? { slides: master.slides ?? {}, docs: master.docs ?? {} } : DEMO ? publicLinks(demoLinks) : { slides: cfgLinks?.slides ?? {}, docs: cfgLinks?.docs ?? {} }, [role, master, demoLinks, cfgLinks]);

  const enrolIds = role === 'participant' && !DEMO ? authState.profile?.courses : undefined;
  const myCourses = useMemo(() => (role === 'professor' ? courses : enrolledCourses(enrolIds)).filter((c) => spaceOf(c.id) === space()), [JSON.stringify(enrolIds), role]); // eslint-disable-line react-hooks/exhaustive-deps
  const [demoRemoved, setDemoRemoved] = useState<Record<string, boolean>>({});
  const removedMap = DEMO ? demoRemoved : cfgActs?.removed;
  const removed = useMemo(() => new Set(Object.entries(removedMap ?? {}).filter(([, v]) => v).map(([k]) => k)), [removedMap]);
  // Participants only see (and are measured on) the activities still in the course. The professor sees them all.
  const myActIds = useMemo(() => { const s = courseActivityIds(myCourses); if (role !== 'professor') removed.forEach((r) => s.delete(r)); return s; }, [myCourses, removed, role]);
  const setRemovedCb = useCallback(async (ids: string[], v: boolean) => {
    if (DEMO) { setDemoRemoved((p) => ({ ...p, ...Object.fromEntries(ids.map((i) => [i, v])) })); return; }
    await setRemoved(ids, v);
  }, []);
  const value = useMemo<Session>(() => ({
    role, uid, userName, signIn, signOut,
    theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    statuses, submissions, members, grades, release, opened, setOpened, access, hiddenMenus: DEMO ? {} : { ...(ui?.hidden ?? {}), ...(certCfg.enabled ? {} : { certificate: true }) }, schedule: cfgActs?.schedule ?? {},
    slideLinks: shownLinks.slides, setSlideLink,
    docLinks: shownLinks.docs, setDocLink, linkShared, allLinksOff: !!master.allOff, setLinkShared, setAllLinksOff,
    myCourses, myActIds, removed, setRemoved: setRemovedCb,
    loaded: DEMO || !live || cfgActs !== undefined,
  }), [role, uid, userName, signIn, signOut, theme, statuses, submissions, members, grades, release, grades, release, opened, setOpened, shownLinks, master, setSlideLink, setDocLink, linkShared, setLinkShared, setAllLinksOff, live, cfgActs, access, ui, certCfg.enabled, myCourses, myActIds, removed, setRemovedCb]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession must be used inside SessionProvider');
  return v;
}
