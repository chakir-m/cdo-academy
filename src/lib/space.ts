import { cdoActivities, activities } from '../data/activities';
import { cdoModules, modules, spaceOf } from '../data/courses';
import type { Activity, Module } from '../data/types';
import { fundActivities, fundModules } from '../data/fund';

// Course spaces. A space holds one course's activities, settings and records; the CDO 5-day and 3-day courses
// share the space 'cdo', every other course is its own space (space id = course id).
// Records of the 'cdo' space keep the names they always had (config/activities, exam ids 'final' and
// 'diagnostic', activity ids 'P1-1'), so nothing already in the database changes. Other spaces use
// config/<name>.<space>, exam ids '<space>.final' and activity ids '<space>.<id>'; the security rules read
// the space from that prefix.

export const DEFAULT_SPACE = 'cdo';
let current = DEFAULT_SPACE;

const content: Record<string, { activities: Activity[]; modules: Module[] }> = {
  cdo: { activities: cdoActivities, modules: cdoModules },
  fund: { activities: fundActivities, modules: fundModules },
};
export const registerSpace = (id: string, c: { activities: Activity[]; modules: Module[] }) => { content[id] = c; };

let course = 'cdo-5day';
/** Switch the whole app to a course and its space: the shared activity and module lists are refilled in place. */
export function setCourse(courseId: string) {
  course = courseId;
  const id = spaceOf(courseId);
  current = content[id] ? id : DEFAULT_SPACE;
  const c = content[current];
  activities.splice(0, activities.length, ...c.activities);
  modules.splice(0, modules.length, ...c.modules);
}
export const space = () => current;
/** The course in use (its id appears in the page addresses: /course/<id>/...). */
export const courseNow = () => course;
const legacy = () => current === DEFAULT_SPACE;
/** Settings document id in config/ (and private/) for the space in use. */
export const cfgId = (name: string) => (legacy() ? name : `${name}.${current}`);
export const cfgPath = (name: string) => `config/${cfgId(name)}`;

/** Exam id of the space in use: 'final' or 'diagnostic' in CDO, '<space>.final' elsewhere. */
export const xid = (e: 'final' | 'diagnostic') => (legacy() ? e : `${current}.${e}`);
/** The exams of the space in use (diagnostic first). The diagnostic test exists in the CDO space only. */
export const examsOf = () => (legacy() ? [xid('diagnostic'), xid('final')] : [xid('final')]);
/** Short label of a Part or module number: P1 (CDO Parts) or M1 (modules of other courses). */
export const partTag = (n: number) => `${legacy() ? 'P' : 'M'}${n}`;
/** The default course of the space in use, for exam settings saved before a course was chosen. */
export const defCourse = () => (legacy() ? 'cdo-5day' : current);
/** The space in use is the original CDO one. */
export const isCdoSpace = () => legacy();
/** Professor-only documents in bank/ (blocked list, chosen questions) for the space in use. */
export const bankDoc = (name: string) => (legacy() ? name : `${name}.${current}`);
/** A record (bank question, exam id, activity id) belongs to the space in use. */
export const inSpace = (id: string) => spaceOfId(id) === current;
/** 'final' or 'diagnostic', whatever the space. */
export const examKind = (id: string): 'final' | 'diagnostic' => (id.endsWith('diagnostic') ? 'diagnostic' : 'final');
export const isFinal = (id: string) => examKind(id) === 'final';
/** Space of a record id (exam id, activity id): '<space>.<id>' or the CDO space. */
export const spaceOfId = (id: string) => (id.includes('.') ? id.split('.')[0] : DEFAULT_SPACE);
/** Record id for the space in use: the id itself in CDO, '<space>.<id>' elsewhere (attendance sessions, surveys). */
export const rid = (id: string) => (legacy() ? id : `${current}.${id}`);
/** Field added to course-tagged documents (announcements, events, notices, log, chats) outside CDO. */
export const tag = (): { space?: string } => (legacy() ? {} : { space: current });
/** A course-tagged document belongs to the space in use (no tag = CDO). */
export const ownSpace = (x: { space?: string }) => (x.space ?? DEFAULT_SPACE) === current;
/** The id without its space prefix (inverse of rid). */
export const bare = (id: string) => (id.includes('.') && spaceOfId(id) === current && !legacy() ? id.slice(current.length + 1) : id);
