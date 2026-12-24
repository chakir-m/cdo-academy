import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { BUILT_IN, courses } from '../data/courses';
import type { Activity, Course, Module } from '../data/types';
import { db } from './firebase';
import { registerSpace } from './space';
import { withBlocks } from './markup';
import { useAuth } from './auth';
import { DEMO } from './session';

// Courses made in the course builder (Admin → Courses and modules) live in courses/{courseId}:
//   { status: 'draft' | 'published', course: Course (no id), modules: Module[], activities: Activity[], updatedAt }
// Each one is its own course space (space id = course id; activity ids '<course>.M1-1'). They are added to the
// course list next to the built-in courses. Participants and visitors read published courses only; the professor
// also sees drafts.

export interface CourseDoc { status: 'draft' | 'published'; course: Omit<Course, 'id'>; modules: Module[]; activities: Activity[] }
const Ctx = createContext<{ version: number; drafts: string[] }>({ version: 0, drafts: [] });

function install(docs: { id: string; data: CourseDoc }[]) {
  courses.splice(0, courses.length, ...courses.filter((c) => BUILT_IN.includes(c.id)));
  for (const { id, data } of docs) {
    if (BUILT_IN.includes(id) || !data?.course) continue;
    registerSpace(id, { activities: (data.activities ?? []).map(withBlocks), modules: (data.modules ?? []).map(withBlocks) });
    courses.push({ ...data.course, id, moduleIds: (data.modules ?? []).map((m) => m.id), schedule: data.course.schedule ?? [], prerequisites: data.course.prerequisites ?? [], outcomes: data.course.outcomes ?? [] });
  }
}

/** Loads the builder's courses before the rest of the app chooses a course. */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const a = useAuth();
  const [state, setState] = useState<{ version: number; drafts: string[] } | null>(DEMO ? { version: 0, drafts: [] } : null);
  const prof = a.isProfessor;
  useEffect(() => {
    if (DEMO || !a.ready) return;
    const q = prof ? query(collection(db, 'courses')) : query(collection(db, 'courses'), where('status', '==', 'published'));
    return onSnapshot(q, (s) => {
      const docs = s.docs.map((d) => ({ id: d.id, data: d.data() as CourseDoc }));
      install(docs);
      setState((v) => ({ version: (v?.version ?? 0) + 1, drafts: docs.filter((d) => d.data.status !== 'published').map((d) => d.id) }));
    }, () => setState((v) => v ?? { version: 1, drafts: [] })); // rules not published yet: built-in courses only
  }, [a.ready, prof]);
  if (!state) return null;
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

/** Changes each time the builder's courses change (pages that list courses re-read them). */
export const useCatalog = () => useContext(Ctx);
