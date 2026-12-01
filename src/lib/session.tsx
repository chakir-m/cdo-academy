import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ActivityStatus, Role } from '../data/types';
import { demoStatuses } from '../data/demo';

// Demo session. In phase 4 this is replaced by Firebase Authentication and Firestore;
// the rest of the app only talks to this context, so the pages do not change.

type Theme = 'light' | 'dark';

interface Session {
  role: Role | null;
  userName: string;
  signIn: (r: Role) => void;
  signOut: () => void;
  theme: Theme;
  toggleTheme: () => void;
  /** Activity statuses for the demo participant. */
  statuses: Record<string, ActivityStatus>;
  setStatus: (activityId: string, s: ActivityStatus) => void;
  /** Activities the professor opened in the demo console. */
  opened: Record<string, boolean>;
  setOpened: (ids: string[], open: boolean) => void;
  examAnswers: Record<string, number>;
  setExamAnswers: (a: Record<string, number>) => void;
  /** Private Drive links to each Part's full slides (set by the professor). */
  slideLinks: Record<string, string>;
  setSlideLink: (part: string, url: string) => void;
  docLinks: Record<string, string>;
  setDocLink: (activity: string, url: string) => void;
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
  const [role, setRole] = useState<Role | null>(() => {
    const v = safeGet('cdo-demo-role');
    return v === 'participant' || v === 'professor' ? v : null;
  });
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [statuses, setStatuses] = useState<Record<string, ActivityStatus>>(demoStatuses);
  const [opened, setOpenedState] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(Object.entries(demoStatuses).map(([k, s]) => [k, s !== 'locked'])),
  );
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [slideLinks, setSlideLinks] = useState<Record<string, string>>({});
  const setSlideLink = useCallback((part: string, url: string) => setSlideLinks((p) => ({ ...p, [part]: url })), []);
  const [docLinks, setDocLinks] = useState<Record<string, string>>({});
  const setDocLink = useCallback((id: string, url: string) => setDocLinks((p) => ({ ...p, [id]: url })), []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('cdo-theme', theme); } catch { /* ignore */ }
  }, [theme]);

  const signIn = useCallback((r: Role) => { setRole(r); safeSet('cdo-demo-role', r); }, []);
  const signOut = useCallback(() => { setRole(null); safeSet('cdo-demo-role', null); }, []);
  const setStatus = useCallback((id: string, s: ActivityStatus) => setStatuses((p) => ({ ...p, [id]: s })), []);
  const setOpened = useCallback((ids: string[], open: boolean) => {
    setOpenedState((p) => ({ ...p, ...Object.fromEntries(ids.map((i) => [i, open])) }));
    setStatuses((p) => {
      const n = { ...p };
      for (const i of ids) {
        if (open && n[i] === 'locked') n[i] = 'available';
        if (!open && (n[i] === 'available' || n[i] === 'in-progress')) n[i] = 'locked';
      }
      return n;
    });
  }, []);

  const value = useMemo<Session>(() => ({
    role,
    userName: role === 'professor' ? 'Chakir El Mostapha' : 'Salma Benali',
    signIn, signOut,
    theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    statuses, setStatus, opened, setOpened, examAnswers, setExamAnswers, slideLinks, setSlideLink, docLinks, setDocLink,
  }), [role, signIn, signOut, theme, statuses, setStatus, opened, setOpened, examAnswers, slideLinks, setSlideLink, docLinks, setDocLink]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession must be used inside SessionProvider');
  return v;
}
