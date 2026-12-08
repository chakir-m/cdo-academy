import type { ActivityStatus } from '../data/types';
import { modules } from '../data/courses';
import { activitiesOf } from '../data/activities';

export const DONE: ActivityStatus[] = ['submitted', 'under-evaluation', 'corrected', 'completed'];

/** only: the activities that count (the participant's enrolled courses); default every activity. */
export function moduleProgress(moduleId: string, st: Record<string, ActivityStatus>, only?: Set<string>): number {
  const acts = activitiesOf(moduleId).filter((a) => !only || only.has(a.id));
  if (!acts.length) return 0;
  const score = acts.reduce((s, a) => s + (DONE.includes(st[a.id]) ? 1 : st[a.id] === 'in-progress' ? 0.5 : 0), 0);
  return Math.round((score / acts.length) * 100);
}

export function overallProgress(st: Record<string, ActivityStatus>, only?: Set<string>): number {
  const ms = modules.filter((m) => activitiesOf(m.id).some((a) => !only || only.has(a.id)));
  return ms.length ? Math.round(ms.reduce((s, m) => s + moduleProgress(m.id, st, only), 0) / ms.length) : 0;
}
