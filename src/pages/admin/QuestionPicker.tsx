import { useMemo, useState } from 'react';
import { useI18n } from '../../lib/i18n';
import { Button, cx } from '../../components/ui';
import { MAX_PICK, poolsOf, type BankQ, type ExamPick, type ExamSettings, type ExBank } from '../../lib/exam';

/** The professor picks the questions (and, for a final exam with exercises, one exercise per pool) of a paper.
 *  Used for everyone (bank/zz-pick) or for one participant (their paper only). */
export function QuestionPicker({ bank, exs, st, withEx, initial, title, onSave, onCancel, extra }: {
  bank: BankQ[]; exs: ExBank[]; st?: ExamSettings; withEx: boolean; initial?: ExamPick; title: string;
  onSave: (p: ExamPick) => Promise<void> | void; onCancel: () => void; extra?: React.ReactNode;
}) {
  const { pick, lang } = useI18n();
  const fr = lang === 'fr';
  const [q, setQ] = useState<string[]>(initial?.q ?? []);
  const [x, setX] = useState<string[]>(initial?.x ?? []);
  const [part, setPart] = useState(0);
  const [find, setFind] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const shown = useMemo(() => bank.filter((b) => (!part || b.part === part) && (!find.trim() || `${b.id} ${b.stem} ${b.fr?.stem ?? ''}`.toLowerCase().includes(find.trim().toLowerCase())))
    .sort((a, b) => a.part - b.part || a.id.localeCompare(b.id)), [bank, part, find]);
  const perPart = [1, 2, 3, 4, 5, 6, 7].map((p) => q.filter((id) => bank.find((b) => b.id === id)?.part === p).length);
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
        <span className="text-muted" data-picked-count>{pick({ en: `${q.length} question(s) chosen`, fr: `${q.length} question(s) choisie(s)` })}{q.length ? ` · ${perPart.map((n, i) => (n ? `P${i + 1}: ${n}` : '')).filter(Boolean).join(' · ')}` : ''} · {pick({ en: `max ${MAX_PICK}`, fr: `max ${MAX_PICK}` })}</span></div>
      <div className="flex flex-wrap items-center gap-1.5">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((p) => <button key={p} type="button" onClick={() => setPart(p)} className={cx('rounded-full border px-2.5 py-0.5 text-xs', part === p ? 'border-accent bg-accent text-white' : 'border-line hover:bg-raised')}>{p ? `P${p}` : pick({ en: 'All', fr: 'Toutes' })}</button>)}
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
            <span className="min-w-0"><span className="font-mono text-xs text-muted">{b.id}{b.tag === 'deep' ? ' · deep' : ''}</span> {fr && b.fr ? b.fr.stem : b.stem}</span></label></li>))}
      </ul>
      {pools.length > 0 && <div className="flex flex-wrap gap-3" data-picker-ex>
        {pools.map((p) => { const cur = x.find((id) => exs.find((e) => e.id === id)?.pool === p) ?? ''; return (
          <label key={p} className="flex min-w-0 flex-col text-xs text-muted">{p === 'A' ? pick({ en: 'Exercise A (P1, P4, P5)', fr: 'Exercice A (P1, P4, P5)' }) : p === 'W' ? pick({ en: 'Written exercise (P6)', fr: 'Exercice rédigé (P6)' }) : pick({ en: 'Exercise B (P6)', fr: 'Exercice B (P6)' })}
            <select aria-label={`exercise ${p}`} value={cur} onChange={(e) => setX((xs) => [...xs.filter((id) => exs.find((y) => y.id === id)?.pool !== p), ...(e.target.value ? [e.target.value] : [])])} className="mt-0.5 max-w-[20rem] rounded border border-line bg-bg px-2 py-1 text-sm text-ink">
              <option value="">{pick({ en: 'Random', fr: 'Au hasard' })}</option>
              {exs.filter((e) => e.pool === p).map((e) => <option key={e.id} value={e.id}>{e.id} · {fr && e.fr ? e.fr.title : e.title}</option>)}
            </select></label>); })}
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
