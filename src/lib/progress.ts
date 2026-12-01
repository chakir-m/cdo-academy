import type { ActivityStatus } from '../data/types';
import { modules } from '../data/courses';
import { activitiesOf } from '../data/activities';

export const DONE: ActivityStatus[] = ['submitted', 'under-evaluation', 'corrected', 'completed'];

export function moduleProgress(moduleId: string, st: Record<string, ActivityStatus>): number {
  const acts = activitiesOf(moduleId);
  if (!acts.length) return 0;
  const score = acts.reduce((s, a) => s + (DONE.includes(st[a.id]) ? 1 : st[a.id] === 'in-progress' ? 0.5 : 0), 0);
  return Math.round((score / acts.length) * 100);
}

export function overallProgress(st: Record<string, ActivityStatus>): number {
  return Math.round(modules.reduce((s, m) => s + moduleProgress(m.id, st), 0) / modules.length);
}
