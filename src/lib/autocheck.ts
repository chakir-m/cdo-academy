import type { Block, L10n, Question } from '../data/types';
import type { Answers } from '../components/Content';

/**
 * Automatic pre-grading, run in the professor's browser only.
 * The checks live next to each correction in keys/{activityId}.items[questionId].check (private import file),
 * so participants never see them before the professor releases the correction.
 */
export type Criterion = 'acc' | 'evid' | 'det';
export interface KeyPoint { label: L10n; any: string[]; c?: Criterion }
export type Check =
  | { type: 'match'; answer: Record<string, string>; accept?: Record<string, string[]> }
  | { type: 'choice'; answer: number | number[] }
  | { type: 'text'; accept: string[] }
  /** need: how many points make a full answer ("give 3 red flags" out of 5 listed); default all. */
  | { type: 'points'; points: KeyPoint[]; need?: number };
export type KeyItem = L10n & { check?: Check };

export interface Verdict {
  /** 1 correct, 0 wrong, in between partly; null when nothing can be checked. */
  score: number | null;
  answered: boolean;
  summary: L10n;
  found?: L10n[];
  missing?: L10n[];
  wrong?: string[];
  /** match: whether each item is right; choice: the expected option indexes. */
  itemOk?: Record<string, boolean>;
  expected?: Record<string, string> | number[];
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, "'").replace(/\s+/g, ' ');
const hit = (text: string, term: string) => {
  if (term.startsWith('re:')) { try { return new RegExp(term.slice(3), 'i').test(text); } catch { return false; } }
  return text.includes(norm(term));
};
const asText = (v: unknown): string => typeof v === 'string' ? v : Array.isArray(v) ? v.map(asText).join(' ') : v && typeof v === 'object' ? Object.values(v).map(asText).join(' ') : '';
const isAnswered = (v: unknown) => asText(v).trim() !== '' || typeof v === 'number';
const words = (v: unknown) => asText(v).trim().split(/\s+/).filter(Boolean).length;

/** All questions of an activity, in page order. */
export function questionsOf(blocks: Block[]): Question[] {
  const out: Question[] = [];
  const walk = (bs: Block[]) => { for (const b of bs) { if (b.type === 'question') out.push(b.q); else if (b.type === 'step') walk(b.blocks); } };
  walk(blocks);
  return out;
}

export function checkOne(q: Question, v: unknown, item?: KeyItem): Verdict {
  const answered = isAnswered(v);
  const ck = item?.check;
  if (q.kind === 'evidence') return { score: answered ? 1 : 0, answered, summary: answered ? { en: 'Evidence link provided: open it to check it.', fr: 'Lien de preuve fourni : ouvrez-le pour le vérifier.' } : { en: 'No evidence provided.', fr: 'Aucune preuve fournie.' } };
  if (!ck) return { score: null, answered, summary: answered ? { en: 'No automatic check for this question: compare with the model answer.', fr: 'Pas de vérification automatique pour cette question : comparez avec la réponse modèle.' } : { en: 'Not answered.', fr: 'Sans réponse.' } };
  if (!answered) return { score: 0, answered, summary: { en: 'Not answered.', fr: 'Sans réponse.' } };
  switch (ck.type) {
    case 'match': {
      const got = (v && typeof v === 'object' ? v : {}) as Record<string, string>;
      const keys = Object.keys(ck.answer);
      const wrong: string[] = [];
      const itemOk: Record<string, boolean> = {};
      let ok = 0;
      for (const n of keys) {
        const g = got[n];
        itemOk[n] = !!g && (g === ck.answer[n] || !!ck.accept?.[n]?.includes(g));
        if (itemOk[n]) ok++;
        else wrong.push(`${n}: ${g || '—'} → ${ck.answer[n]}`);
      }
      return { score: ok / keys.length, answered, wrong, itemOk, expected: ck.answer, summary: { en: `${ok} of ${keys.length} correct`, fr: `${ok} sur ${keys.length} correctes` } };
    }
    case 'choice': {
      const exp = Array.isArray(ck.answer) ? ck.answer : [ck.answer];
      const got = Array.isArray(v) ? (v as number[]) : [v as number];
      const good = got.filter((x) => exp.includes(x)).length, bad = got.length - good;
      const score = Math.max(0, (good - bad) / exp.length);
      return { score, answered, expected: exp, summary: score === 1 ? { en: 'Correct', fr: 'Correct' } : score === 0 ? { en: 'Not correct', fr: 'Incorrect' } : { en: `Partly correct (${good} of ${exp.length} right, ${bad} wrong)`, fr: `Partiellement correct (${good} sur ${exp.length} justes, ${bad} fausses)` } };
    }
    case 'text': {
      const t = norm(asText(v));
      const ok = ck.accept.some((a) => hit(t, a));
      return { score: ok ? 1 : 0, answered, summary: ok ? { en: 'Correct', fr: 'Correct' } : { en: 'Not correct', fr: 'Incorrect' } };
    }
    case 'points': {
      const t = norm(asText(v));
      const found: L10n[] = [], missing: L10n[] = [];
      for (const p of ck.points) (p.any.some((a) => hit(t, a)) ? found : missing).push(p.label);
      const n = ck.points.length, need = Math.min(ck.need ?? n, n);
      return { score: Math.min(1, found.length / need), answered, found, missing: found.length >= need ? [] : missing, summary: need < n
        ? { en: `${found.length} key points found (${need} expected, ${n} possible)`, fr: `${found.length} points clés trouvés (${need} attendus, ${n} possibles)` }
        : { en: `${found.length} of ${n} key points found`, fr: `${found.length} sur ${n} points clés trouvés` } };
    }
  }
}

export interface Proposal { marks: [number, number, number, number]; basis: [L10n, L10n, L10n, L10n]; comment: L10n }

/** Proposed rubric marks (0 to 5 each) from the checks. The professor confirms or changes them. */
export function propose(qs: Question[], answers: Answers, items: Record<string, KeyItem> | undefined, verdicts: Record<string, Verdict>): Proposal {
  const tot = { acc: [0, 0], evid: [0, 0], det: [0, 0] } as Record<Criterion, [number, number]>;
  const add = (c: Criterion, got: number, of: number) => { tot[c][0] += got; tot[c][1] += of; };
  const missing: string[] = [], missingFr: string[] = [];
  let answerable = 0, answered = 0, longWords = 0, longCount = 0;
  for (const q of qs) {
    const v = answers[q.id], vd = verdicts[q.id], ck = items?.[q.id]?.check;
    if (!vd?.answered && /optional|facultati/i.test(q.prompt.en + ' ' + (q.prompt.fr ?? ''))) continue; // an optional item left empty costs nothing
    answerable++; if (vd?.answered) answered++;
    if (q.kind === 'long' || q.kind === 'table') { if (vd?.answered) { longWords += words(v); longCount++; } }
    if (q.kind === 'evidence') { add('evid', vd?.answered ? 1 : 0, 1); continue; }
    if (!ck) continue;
    if (ck.type === 'points' && ck.need && ck.need < ck.points.length) {
      const t = norm(asText(v));
      const got = vd?.answered ? ck.points.filter((p) => p.any.some((a) => hit(t, a))).length : 0;
      add(ck.points[0].c ?? 'acc', Math.min(got, ck.need), ck.need);
      if (got < ck.need) { missing.push(`${short(q.prompt.en)}: ${got} of ${ck.need} expected`); missingFr.push(`${short(q.prompt.fr ?? q.prompt.en)} : ${got} sur ${ck.need} attendus`); }
    } else if (ck.type === 'points') {
      const t = norm(asText(v));
      for (const p of ck.points) {
        const ok = !!vd?.answered && p.any.some((a) => hit(t, a));
        add(p.c ?? 'acc', ok ? 1 : 0, 1);
        if (!ok) { missing.push(p.label.en); missingFr.push(p.label.fr ?? p.label.en); }
      }
    } else {
      const s = vd?.score ?? 0;
      const w = ck.type === 'match' ? Object.keys(ck.answer).length / 3 : 1; // a 15-item matching weighs like 5 key points
      add('acc', s * w, w);
      if (s < 1) { missing.push(`${short(q.prompt.en)}: ${vd?.summary.en ?? ''}`); missingFr.push(`${short(q.prompt.fr ?? q.prompt.en)} : ${vd?.summary.fr ?? ''}`); }
    }
  }
  const five = (c: Criterion) => (tot[c][1] ? Math.round((5 * tot[c][0]) / tot[c][1]) : null);
  const acc = five('acc') ?? 0;
  const pct = (c: Criterion): L10n => tot[c][1] ? { en: `${fmt(tot[c][0])} of ${fmt(tot[c][1])} expected points found`, fr: `${fmt(tot[c][0])} sur ${fmt(tot[c][1])} points attendus trouvés` } : { en: 'No specific points in the key: same as accuracy', fr: 'Pas de points spécifiques dans le corrigé : comme l’exactitude' };
  const avg = longCount ? longWords / longCount : 0;
  const clarity = answerable ? Math.round(5 * (answered / answerable) * (longCount === 0 || avg >= 15 ? 1 : avg >= 6 ? 0.8 : 0.5)) : 0;
  const comment: L10n = missing.length
    ? { en: 'To improve:\n• ' + missing.slice(0, 8).join('\n• '), fr: 'À améliorer :\n• ' + missingFr.slice(0, 8).join('\n• ') }
    : { en: 'All the expected points are there. Well done.', fr: 'Tous les points attendus sont présents. Bravo.' };
  return {
    marks: [acc, five('evid') ?? acc, five('det') ?? acc, clarity],
    basis: [pct('acc'), pct('evid'), pct('det'), { en: `Estimate: ${answered} of ${answerable} questions answered${longCount ? `, about ${Math.round(avg)} words per written answer` : ''}. Read to confirm.`, fr: `Estimation : ${answered} sur ${answerable} questions répondues${longCount ? `, environ ${Math.round(avg)} mots par réponse écrite` : ''}. À confirmer à la lecture.` }],
    comment,
  };
}
const short = (s: string) => { const t = s.replace(/\*\*|`/g, ''); return t.length > 60 ? t.slice(0, 57).trimEnd() + '…' : t; };
const fmt = (x: number) => String(Math.round(x * 10) / 10);
