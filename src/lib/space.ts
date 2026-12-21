import { cdoActivities, activities } from '../data/activities';
import { cdoModules, modules, spaceOf } from '../data/courses';
import type { Activity, Module } from '../data/types';
import { fundActivities, fundModules } from '../data/fund';

// Course spaces. A space holds one course's activities, settings and records. The CDO 5-day course is the space
// 'cdo'; every other course is its own space (space id = course id). The 3-day executive certificate ('cdo-exec')
// reuses the CDO content (same Parts and activities, ids 'cdo-exec.P1-1') and the CDO question bank, but keeps its
// own participants' records, grades, exams and settings.
// Records of the 'cdo' space keep the names they always had (config/activities, exam ids 'final' and
// 'diagnostic', activity ids 'P1-1'), so nothing already in the database changes. Other spaces use
// config/<name>.<space>, exam ids '<space>.final' and activity ids '<space>.<id>'; the security rules read
// the space from that prefix.

export const DEFAULT_SPACE = 'cdo';
let current = DEFAULT_SPACE;

const EXEC = 'cdo-exec';
const execActivities: Activity[] = cdoActivities.map((a) => ({ ...a, id: `${EXEC}.${a.id}` }));
const execModules: Module[] = cdoModules.map((m) => ({ ...m, activityIds: m.activityIds.map((x) => `${EXEC}.${x}`) }));
const content: Record<string, { activities: Activity[]; modules: Module[] }> = {
  cdo: { activities: cdoActivities, modules: cdoModules },
  [EXEC]: { activities: execActivities, modules: execModules },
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
/** The space in use has the CDO content (Parts P1-P7, diagnostic test, final exam exercises): CDO 5-day or 3-day. */
const cdoContent = () => legacy() || current === EXEC;
/** Space whose question bank the space in use draws from (the 3-day course uses the CDO bank). */
export const bankSpace = () => (current === EXEC ? DEFAULT_SPACE : current);
/** A bank record (question or exercise) belongs to the bank of the space in use. */
export const inBank = (id: string) => spaceOfId(id) === bankSpace();
/** Activity id of the content source: 'cdo-exec.P1-1' → 'P1-1' (the CDO record it copies), others unchanged. */
export const sourceId = (id: string) => (id.startsWith(`${EXEC}.`) ? id.slice(EXEC.length + 1) : id);
/** Settings document id in config/ (and private/) for the space in use. */
export const cfgId = (name: string) => (legacy() ? name : `${name}.${current}`);
export const cfgPath = (name: string) => `config/${cfgId(name)}`;

/** Exam id of the space in use: 'final' or 'diagnostic' in CDO, '<space>.final' elsewhere. */
export const xid = (e: 'final' | 'diagnostic') => (legacy() ? e : `${current}.${e}`);
/** The exams of the space in use (diagnostic first). The diagnostic test exists in the CDO courses only. */
export const examsOf = () => (cdoContent() ? [xid('diagnostic'), xid('final')] : [xid('final')]);
/** Short label of a Part or module number: P1 (CDO Parts) or M1 (modules of other courses). */
export const partTag = (n: number) => `${cdoContent() ? 'P' : 'M'}${n}`;
/** The default course of the space in use, for exam settings saved before a course was chosen. */
export const defCourse = () => (legacy() ? 'cdo-5day' : current);
/** The space in use has the CDO content (5-day or 3-day). */
export const isCdoSpace = () => cdoContent();
/** The space in use is the 3-day executive course. */
export const isExecSpace = () => current === EXEC;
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
/** An activity of any course space, by its id (notifications across courses). */
export const activityIn = (id: string): Activity | undefined => content[spaceOfId(id)]?.activities.find((a) => a.id === id);
