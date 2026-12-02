import type { ActivityStatus } from './types';

// Demo data for local preview builds only (VITE_DEMO=1). No question or answer of the exams is here:
// the question bank and the corrections live in Firestore and reach participants only once released.

export const demoStatuses: Record<string, ActivityStatus> = {
  'P1-1': 'in-progress',
  'P2-1': 'available',
  'P3-1': 'available',
  'P4-1': 'available',
  'P4-2': 'available',
  'P5-1': 'corrected',
  'P5-2': 'available',
  'P6-1': 'available',
  'P6-2': 'available',
  'P6-3': 'available',
  'P7-1': 'available',
  'P7-2': 'available',
  'P7-3': 'available',
  'P7-4': 'available',
  'P7-5': 'available',
};

/** Question bank summary per Part (counts only; the bank itself stays private). */
export const bankSummary = [
  { part: 1, total: 24, core: 19, deep: 5 },
  { part: 2, total: 20, core: 17, deep: 3 },
  { part: 3, total: 22, core: 17, deep: 5 },
  { part: 4, total: 20, core: 16, deep: 4 },
  { part: 5, total: 22, core: 16, deep: 6 },
  { part: 6, total: 30, core: 25, deep: 5 },
  { part: 7, total: 21, core: 15, deep: 6 },
];

