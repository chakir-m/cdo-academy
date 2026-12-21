import { useMemo, useState } from 'react';
import { Lock, RefreshCw, Sparkles, Unlock, X } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { Button, cx } from '../../components/ui';
import { bare, partTag } from '../../lib/space';
import { MAX_PICK, partsOf, poolsOf, type BankQ, type ExamPick, type ExamSettings, type ExBank } from '../../lib/exam';

/** The professor picks the questions (and, for a final exam with exercises, one exercise per pool) of a paper.
 *  Used for everyone (bank/zz-pick) or for one participant (their paper only). */
/** Past success per question id (from marked exams): ok answers out of n. */
export type QStats = Record<string, { ok: number; n: number }>;
type Level = 'standard' | 'beginner';
const rnd = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

/** Suggestion: per Part, the number of questions in the settings. Beginner-friendly prefers Core questions that past
 *  participants answered best (unknown = neutral), with some randomness so two suggestions differ. */
function rank(cands: BankQ[], level: Level, stats: QStats) {
  if (level === 'standard') return [...cands].sort(() => Math.random() - 0.5);
  const core = cands.filter((b) => b.tag === 'core');
  const base = core.length ? core : cands;
  const rate = (b: BankQ) => { const x = stats[b.id]; return x && x.n >= 3 ? x.ok / x.n : 0.6; };
  return base.map((b) => ({ b, k: rate(b) + Math.random() * 0.25 })).sort((a, c) => c.k - a.k).map((x) => x.b);
}

export function QuestionPicker({ bank, exs, st, withEx, initial, title, onSave, onCancel, extra, counts = [], stats = {} }: {
  bank: BankQ[]; exs: ExBank[]; st?: ExamSettings; withEx: boolean; initial?: ExamPick; title: string;
  onSave: (p: ExamPick) => Promise<void> | void; onCancel: () => void; extra?: React.ReactNode;
  /** Questions per Part (P1…P7) for a suggestion. */ counts?: number[];
  stats?: QStats;
}) {
  const { pick, lang } = useI18n();
  const fr = lang === 'fr';
  const [q, setQ] = useState<string[]>(initial?.q ?? []);
  const [x, setX] = useState<string[]>(initial?.x ?? []);
  const [part, setPart] = useState(0);
  const [find, setFind] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [level, setLevel] = useState<Level>('standard');
  const [kept, setKept] = useState<string[]>([]);
  const [showBank, setShowBank] = useState(!initial?.q.length);
  const byId = useMemo(() => new Map(bank.map((b) => [b.id, b])), [bank]);
  // Suggest a whole paper: kept questions stay, the rest is drawn again per Part.
  const suggest = () => {
    const keep = q.filter((id) => kept.includes(id));
    const out = [...keep];
    counts.forEach((n, i) => {
      const have = keep.filter((id) => byId.get(id)?.part === i + 1).length;
      out.push(...rank(bank.filter((b) => b.part === i + 1 && !out.includes(b.id)), level, stats).slice(0, Math.max(0, n - have)).map((b) => b.id));
    });
    setQ(out.slice(0, MAX_PICK));
    if (pools.length) setX((cur) => pools.map((p) => { const k = cur.find((id) => exs.find((e) => e.id === id)?.pool === p && kept.includes(id)); return k ?? rnd(exs.filter((e) => e.pool === p))?.id; }).filter((v): v is string => !!v));
    setErr('');
  };
  // Change one question: another one of the same Part, not on the paper yet, following the level.
  const change = (id: string) => {
    const b = byId.get(id); if (!b) return;
    const next = rank(bank.filter((c) => c.part === b.part && !q.includes(c.id)), level, stats).slice(0, 3);
    const n = rnd(next); if (!n) return setErr(pick({ en: `No other question left in ${partTag(b.part)}.`, fr: `Plus d’autre question en ${partTag(b.part)}.` }));
    setQ((cur) => cur.map((y) => (y === id ? n.id : y)));
  };
  const changeEx = (p: string) => setX((cur) => { const now = cur.find((id) => exs.find((e) => e.id === id)?.pool === p); const n = rnd(exs.filter((e) => e.pool === p && e.id !== now)); return n ? [...cur.filter((id) => id !== now), n.id] : cur; });
  const changeAll = () => {
    const used = new Set(q);
    const out = q.map((id) => {
      const b = byId.get(id); if (!b || kept.includes(id)) return id;
      const n = rnd(rank(bank.filter((c) => c.part === b.part && !used.has(c.id)), level, stats).slice(0, 3));
      if (!n) return id; used.add(n.id); return n.id;
    });
    setQ(out);
  };
  const keepToggle = (id: string) => setKept((k) => (k.includes(id) ? k.filter((y) => y !== id) : [...k, id]));
  const rateText = (id: string) => { const x = stats[id]; return x && x.n >= 3 ? pick({ en: `${Math.round((x.ok / x.n) * 100)}% right before`, fr: `${Math.round((x.ok / x.n) * 100)} % de réussite` }) : ''; };
  const paper = [...q].map((id) => byId.get(id)).filter((b): b is BankQ => !!b).sort((a, c) => a.part - c.part || a.id.localeCompare(c.id));
  const shown = useMemo(() => bank.filter((b) => (!part || b.part === part) && (!find.trim() || `${b.id} ${b.stem} ${b.fr?.stem ?? ''}`.toLowerCase().includes(find.trim().toLowerCase())))
    .sort((a, b) => a.part - b.part || a.id.localeCompare(b.id)), [bank, part, find]);
  const perPart = Array.from({ length: partsOf() }, (_, i) => i + 1).map((p) => q.filter((id) => bank.find((b) => b.id === id)?.part === p).length);
  const toggle = (id: string) => setQ((cur) => (cur.includes(id) ? cur.filter((y) => y !== id) : cur.length >= MAX_PICK ? cur : [...cur, id]));
  const pools = withEx ? poolsOf(st) : [];
  const save = async () => {
    if (!q.length) return setErr(pick({ en: 'Choose at least one question.', fr: 'Choisissez au moins une question.' }));
    setBusy(true); setErr('');
    try { await onSave({ q, x: x.filter((id) => pools.some((p) => exs.find((e) => e.id === id)?.pool === p)) }); } catch (e) { setErr(String((e as { code?: string }).code ?? e)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-3 rounded-lg border border-accent/30 bg-surface p-3 text-sm" data-question-picker>
      <div className="flex flex-wrap items-baseline gap-2"><b>{title}</b>
        <span className="text-muted" data-picked-count>{pick({ en: `${q.length} question(s) chosen`, fr: `${q.length} question(s) choisie(s)` })}{q.length ? ` · ${perPart.map((n, i) => (n ? `${partTag(i + 1)}: ${n}` : '')).filter(Boolean).join(' · ')}` : ''} · {pick({ en: `max ${MAX_PICK}`, fr: `max ${MAX_PICK}` })}</span></div>
      {counts.some((n) => n > 0) && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-accent/5 p-2" data-suggest-bar>
        <Button variant="secondary" className="py-1 text-xs" data-suggest onClick={suggest}><Sparkles size={14} /> {pick({ en: 'Suggest a paper', fr: 'Proposer une copie' })}</Button>
        <label className="flex items-center gap-1 text-xs">{pick({ en: 'Level', fr: 'Niveau' })}
          <select aria-label="level" value={level} onChange={(e) => setLevel(e.target.value as Level)} className="rounded border border-line bg-bg px-1.5 py-0.5 text-xs" data-level>
            <option value="standard">{pick({ en: 'Standard (all questions)', fr: 'Standard (toutes les questions)' })}</option>
            <option value="beginner">{pick({ en: 'Beginner-friendly (Core, best answered before)', fr: 'Débutants (Core, les mieux réussies)' })}</option>
          </select></label>
        <span className="text-xs text-muted">{pick({ en: `${counts.reduce((a, b) => a + b, 0)} questions, as in Settings (${counts.map((n, i) => (n ? `${partTag(i + 1)}: ${n}` : '')).filter(Boolean).join(' · ')})`, fr: `${counts.reduce((a, b) => a + b, 0)} questions, comme dans Paramètres (${counts.map((n, i) => (n ? `${partTag(i + 1)} : ${n}` : '')).filter(Boolean).join(' · ')})` })}</span>
      </div>}
      {paper.length > 0 && <div data-paper-list>
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{pick({ en: 'The paper', fr: 'La copie' })} · {pick({ en: 'lock what you keep, change the rest', fr: 'verrouillez ce que vous gardez, changez le reste' })}</div>
        <ul className="max-h-96 divide-y divide-line overflow-y-auto rounded border border-line">
          {paper.map((b) => { const k = kept.includes(b.id); return (
            <li key={b.id} className={cx('flex items-start gap-2 px-2 py-1.5', k && 'bg-ok/5')} data-paper-q={b.id}>
              <span className="min-w-0 flex-1"><span className="font-mono text-xs text-muted">{bare(b.id)} · {b.tag === 'deep' ? 'Deep-dive' : 'Core'}{rateText(b.id) ? ` · ${rateText(b.id)}` : ''}</span> {fr && b.fr ? b.fr.stem : b.stem}</span>
              <button type="button" title={k ? pick({ en: 'Kept (click to unlock)', fr: 'Gardée (cliquez pour déverrouiller)' }) : pick({ en: 'Keep', fr: 'Garder' })} aria-label={k ? 'unlock' : 'keep'} data-keep={b.id} onClick={() => keepToggle(b.id)} className={cx('rounded p-1', k ? 'text-ok' : 'text-muted hover:bg-raised')}>{k ? <Lock size={15} /> : <Unlock size={15} />}</button>
              <button type="button" title={pick({ en: 'Change for another question of the same Part', fr: 'Changer pour une autre question de la même Partie' })} aria-label="change" data-change={b.id} disabled={k} onClick={() => change(b.id)} className="rounded p-1 text-accent hover:bg-raised disabled:opacity-30"><RefreshCw size={15} /></button>
              <button type="button" title={pick({ en: 'Remove', fr: 'Retirer' })} aria-label="remove" disabled={k} onClick={() => setQ((cur) => cur.filter((y) => y !== b.id))} className="rounded p-1 text-muted hover:bg-raised disabled:opacity-30"><X size={15} /></button>
            </li>); })}
        </ul>
        <div className="mt-1 flex flex-wrap gap-3 text-xs">
          <button type="button" className="font-semibold text-accent" data-change-rest onClick={changeAll}>{pick({ en: 'Change all not locked', fr: 'Changer tout ce qui n’est pas verrouillé' })}</button>
          <button type="button" className="font-semibold text-accent" onClick={() => setKept([...q])}>{pick({ en: 'Lock all', fr: 'Tout verrouiller' })}</button>
          <button type="button" className="font-semibold text-muted" onClick={() => setShowBank(!showBank)}>{showBank ? pick({ en: 'Hide the question bank', fr: 'Masquer la banque de questions' }) : pick({ en: 'Add questions from the bank', fr: 'Ajouter des questions de la banque' })}</button>
        </div>
      </div>}
      {(showBank || !paper.length) && <>
      <div className="flex flex-wrap items-center gap-1.5">
        {Array.from({ length: partsOf() + 1 }, (_, i) => i).map((p) => <button key={p} type="button" onClick={() => setPart(p)} className={cx('rounded-full border px-2.5 py-0.5 text-xs', part === p ? 'border-accent bg-accent text-white' : 'border-line hover:bg-raised')}>{p ? partTag(p) : pick({ en: 'All', fr: 'Toutes' })}</button>)}
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder={pick({ en: 'Search', fr: 'Rechercher' })} aria-label="search questions" className="ml-auto w-40 rounded border border-line bg-bg px-2 py-1 text-xs" />
      </div>
      <div className="flex flex-wrap gap-3 text-xs">
        <button type="button" className="font-semibold text-accent" onClick={() => setQ((cur) => [...new Set([...cur, ...shown.map((b) => b.id)])].slice(0, MAX_PICK))}>{pick({ en: 'Tick all shown', fr: 'Cocher tout ce qui est affiché' })}</button>
        <button type="button" className="font-semibold text-accent" onClick={() => setQ((cur) => cur.filter((id) => !shown.some((b) => b.id === id)))}>{pick({ en: 'Untick all shown', fr: 'Décocher tout ce qui est affiché' })}</button>
        <button type="button" className="font-semibold text-muted" onClick={() => setQ([])}>{pick({ en: 'Clear', fr: 'Tout effacer' })}</button>
      </div>
      <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded border border-line" data-picker-list>
        {shown.map((b) => (
          <li key={b.id}><label className="flex cursor-pointer gap-2 px-2 py-1.5 hover:bg-raised">
            <input type="checkbox" checked={q.includes(b.id)} onChange={() => toggle(b.id)} data-pick={b.id} className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--accent))]" />
            <span className="min-w-0"><span className="font-mono text-xs text-muted">{bare(b.id)}{b.tag === 'deep' ? ' · deep' : ''}</span> {fr && b.fr ? b.fr.stem : b.stem}</span></label></li>))}
      </ul>
      </>}
      {pools.length > 0 && <div className="flex flex-wrap gap-3" data-picker-ex>
        {pools.map((p) => { const cur = x.find((id) => exs.find((e) => e.id === id)?.pool === p) ?? ''; return (
          <label key={p} className="flex min-w-0 flex-col text-xs text-muted">{p === 'A' ? pick({ en: 'Exercise A (P1, P4, P5)', fr: 'Exercice A (P1, P4, P5)' }) : p === 'W' ? pick({ en: 'Written exercise (P6)', fr: 'Exercice rédigé (P6)' }) : pick({ en: 'Exercise B (P6)', fr: 'Exercice B (P6)' })}
            <select aria-label={`exercise ${p}`} value={cur} onChange={(e) => setX((xs) => [...xs.filter((id) => exs.find((y) => y.id === id)?.pool !== p), ...(e.target.value ? [e.target.value] : [])])} className="mt-0.5 max-w-[20rem] rounded border border-line bg-bg px-2 py-1 text-sm text-ink">
              <option value="">{pick({ en: 'Random', fr: 'Au hasard' })}</option>
              {exs.filter((e) => e.pool === p).map((e) => <option key={e.id} value={e.id}>{e.id} · {fr && e.fr ? e.fr.title : e.title}</option>)}
            </select>
            <button type="button" className="mt-0.5 self-start text-xs font-semibold text-accent" data-change-ex={p} onClick={() => changeEx(p)}><RefreshCw size={12} className="mr-1 inline" />{pick({ en: 'Change', fr: 'Changer' })}</button></label>); })}
      </div>}
      <div className="flex flex-wrap items-center gap-2">
        <Button className="py-1.5" disabled={busy} data-picker-save onClick={() => void save()}>{pick({ en: 'Save the choice', fr: 'Enregistrer le choix' })}</Button>
        <Button variant="ghost" className="py-1.5" onClick={onCancel}>{pick({ en: 'Cancel', fr: 'Annuler' })}</Button>
        {extra}
        {err && <span role="alert" className="text-red-600">{err}</span>}
      </div>
    </div>
  );
}
