// Data model shared by the course content and the Firestore collections.
// Every text a participant reads is bilingual: English is required, French is optional.

export type L10n = { en: string; fr?: string };

export type Role = 'participant' | 'professor';

export type ActivityKind = 'lab' | 'exercise' | 'usecase' | 'workshop' | 'reference';

/** How the activity is done online (see the blueprint inventory). */
export type ActivityMode = 'interactive' | 'guided-lab' | 'reading';

export type ActivityStatus =
  | 'locked'
  | 'available'
  | 'in-progress'
  | 'submitted'
  | 'under-evaluation'
  | 'corrected'
  | 'completed';

export interface Course {
  id: string;
  code: string;
  title: L10n;
  tagline: L10n;
  description: L10n;
  duration: L10n;
  audience: L10n;
  prerequisites: L10n[];
  outcomes: L10n[];
  moduleIds: string[];
  /** Day-by-day schedule: each day lists module ids and its hands-on activities. */
  schedule: { day: L10n; title: L10n; moduleIds: string[]; activityIds: string[] }[];
  exam: { questions: number; minutes: number; passMark: number };
  /** Number of days when the schedule is split in half-days. */
  days?: number;
}

export interface Module {
  id: string; // P1 … P7
  number: number;
  title: L10n;
  summary: L10n;
  objectives: L10n[];
  topics: L10n[];
  slides: number;
  activityIds: string[];
  /** Optional rich page content written from the deck. */
  content?: Block[];
  /** Course builder: the text the content was written in (see lib/markup.ts). */
  source?: string;
}

export interface Activity {
  id: string; // P5-2 …
  moduleId: string;
  kind: ActivityKind;
  mode: ActivityMode;
  title: L10n;
  summary: L10n;
  /** Time as stated in the handout, e.g. "45–60 min". */
  time: L10n;
  level?: L10n;
  tools: string[];
  files: { name: string; path: string; size: string }[];
  hasKey: boolean;
  content?: Block[];
  /** Interactive game lab (public/labs/<lab>/), played in the page. */
  lab?: string;
  /** Course builder: the text the content was written in (see lib/markup.ts). */
  source?: string;
}

/** Content blocks rendered by ContentRenderer. Answers are never part of these blocks. */
export type Block =
  | { type: 'h2' | 'h3'; text: L10n; id?: string }
  | { type: 'p'; text: L10n }
  | { type: 'list'; items: L10n[]; ordered?: boolean }
  | { type: 'code'; lang: string; title?: string; code: string; copy?: boolean }
  | { type: 'output'; code: string }
  | { type: 'callout'; tone: 'tip' | 'warning' | 'checkpoint' | 'instructor'; title?: L10n; text: L10n }
  | { type: 'table'; head: L10n[]; rows: (string | L10n)[][] }
  | { type: 'img'; src: string; alt: L10n; caption?: L10n }
  /** A message the participant reads as evidence: email, call report, chat log. */
  | { type: 'message'; label: L10n; meta?: L10n; lines: L10n[] }
  | { type: 'step'; n: string; title: L10n; blocks: Block[] }
  /** Practice question: the reader sees at once whether the choice is right. Nothing is saved or graded. */
  | { type: 'quiz'; prompt: L10n; options: L10n[]; answer: number; why?: L10n }
  | { type: 'question'; q: Question };

export type Question =
  | { id: string; kind: 'single'; prompt: L10n; options: L10n[] }
  | { id: string; kind: 'multi'; prompt: L10n; options: L10n[] }
  | { id: string; kind: 'short'; prompt: L10n; placeholder?: string }
  | { id: string; kind: 'long'; prompt: L10n; hint?: L10n }
  | { id: string; kind: 'evidence'; prompt: L10n }
  /** One drop-down list per item; an option chosen for one item disappears from the other lists. The answer maps item n to option id. */
  | { id: string; kind: 'match'; prompt: L10n; items: { n: string; text: L10n; hint?: L10n }[]; options: { id: string; label: L10n }[]; example?: { n: string; text: L10n; answer: L10n } }
  | { id: string; kind: 'table'; prompt: L10n; columns: L10n[]; rows: number; /** With rowLabels, columns[0] is the heading of the label column. */ rowLabels?: (string | L10n)[]; /** Cells already filled in the handout (row, column): shown as text, not as a field. */ given?: string[][] };

/** Exam question as a participant receives it: no answer field. */
export interface PaperQuestion { id: string; part: number; stem: L10n; options: L10n[] }

/** Released correction for one question (in production it comes from the `results` collection). */
export interface Correction { id: string; correct: number; why: L10n; ref: string }

export interface Participant {
  id: string;
  name: string;
  email: string;
  organisation: string;
  active: boolean;
  progress: Record<string, number>; // module id -> %
  statuses: Record<string, ActivityStatus>; // activity id -> status
  examScore?: number; // out of 20
}
