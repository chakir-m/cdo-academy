import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Course } from '../data/types';
import { courses, enrolledCourses } from '../data/courses';
import { useAuth } from './auth';
import { setCourse } from './space';
import { DEMO } from './session';
import { useCatalog } from './catalog';

// The course in use. The professor can switch to any course; a participant to the courses they are enrolled in.
// Everything below (session, pages) is rebuilt for the chosen course, so each course has its own activities,
// settings, exams, grades, announcements and calendar. The choice is a display preference kept in this browser.

const KEY = 'cdo-course';
interface CourseCtx { course: string; available: Course[]; choose: (id: string) => void }
const Ctx = createContext<CourseCtx>({ course: 'cdo-5day', available: [], choose: () => undefined });

export function CourseProvider({ children }: { children: (course: string) => ReactNode }) {
  const auth = useAuth();
  const { version } = useCatalog();
  // A participant approved before enrolment existed (no list) has the CDO 5-day course only in the switch.
  const available = useMemo(() => (DEMO || auth.isProfessor ? courses : auth.profile?.courses?.length ? enrolledCourses(auth.profile.courses) : courses.slice(0, 1)),
    [auth.isProfessor, JSON.stringify(auth.profile?.courses), version]); // eslint-disable-line react-hooks/exhaustive-deps
  const [saved, setSaved] = useState(() => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } });
  const course = available.find((c) => c.id === saved)?.id ?? available[0]?.id ?? 'cdo-5day';
  setCourse(course); // before anything below renders, so every page reads this course's records
  const choose = (id: string) => { try { localStorage.setItem(KEY, id); } catch { /* private mode */ } setSaved(id); };
  const value = useMemo(() => ({ course, available, choose }), [course, available, version]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Ctx.Provider value={value}>{children(course)}</Ctx.Provider>;
}

export const useCourse = () => useContext(Ctx);
