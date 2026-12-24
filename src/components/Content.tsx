import { useState } from 'react';
import type { Block, L10n, Question } from '../data/types';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { CheckCircle2, CircleDashed, Lightbulb, XCircle } from 'lucide-react';
import type { Verdict } from '../lib/autocheck';
import { Callout, RichText, cx } from './ui';
import { CodeBlock, OutputBlock } from './CodeBlock';

export type Answers = Record<string, unknown>;
/** Released corrections, by question id (from keys/{activityId}.items). */
export type Corrections = Record<string, L10n>;
type Extra = { answers?: Answers; onAnswer?: (id: string, v: unknown) => void; readOnly?: boolean; corrections?: Corrections; verdicts?: Record<string, Verdict> };

export function ContentRenderer({ blocks, ...x }: { blocks: Block[] } & Extra) {
  return <div className="prose-cdo max-w-read">{blocks.map((b, i) => <BlockView key={i} b={b} {...x} />)}</div>;
}

function BlockView({ b, ...x }: { b: Block } & Extra) {
  const { answers, onAnswer, readOnly, corrections, verdicts } = x;
  const { pick, pickS } = useI18n();
  switch (b.type) {
    case 'h2': return <h2 id={b.id} className="mt-10 mb-3 scroll-mt-24 text-[22px] font-semibold tracking-tight">{pick(b.text)}</h2>;
    case 'h3': return <h3 id={b.id} className="mt-6 mb-2 text-lg font-semibold">{pick(b.text)}</h3>;
    case 'p': return <p className="my-3"><RichText text={pick(b.text)} /></p>;
    case 'list': {
      const L = b.ordered ? 'ol' : 'ul';
      return <L className={cx('my-3 space-y-1.5 pl-6', b.ordered ? 'list-decimal' : 'list-disc')}>{b.items.map((it, i) => <li key={i}><RichText text={pick(it)} /></li>)}</L>;
    }
    case 'code': return <CodeBlock code={b.code} lang={b.lang} title={b.title} copy={b.copy} />;
    case 'output': return <OutputBlock code={b.code} />;
    case 'callout': return <Callout tone={b.tone} title={b.title && pick(b.title)}><RichText text={pick(b.text)} /></Callout>;
    case 'table': return (
      <div className="my-4 overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-left text-sm sm:text-[15px]">
          <thead className="bg-raised"><tr>{b.head.map((h, i) => <th key={i} className="px-2 py-2 font-semibold sm:px-3">{pick(h)}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className="px-2 py-2 align-top sm:px-3"><RichText text={typeof c === 'string' ? pickS(c) : pick(c)} /></td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    case 'img': return (
      <figure className="my-5">
        <img src={b.src} alt={pick(b.alt)} className="w-full rounded-xl border border-line bg-white" loading="lazy" />
        {b.caption && <figcaption className="mt-2 text-sm text-muted">{pick(b.caption)}</figcaption>}
      </figure>
    );
    case 'message': return (
      <figure className="my-4 overflow-hidden rounded-xl border border-line bg-raised/60">
        <figcaption className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line bg-raised px-4 py-2 text-xs">
          <span className="font-semibold uppercase tracking-wide text-accent">{pick(b.label)}</span>
          {b.meta && <span className="text-muted">{pick(b.meta)}</span>}
        </figcaption>
        <div className="space-y-2 border-l-4 border-accent/60 px-4 py-3 text-[15px]">{b.lines.map((l, i) => <p key={i} className="whitespace-pre-wrap">{pick(l)}</p>)}</div>
      </figure>
    );
    case 'step': return (
      <section className="relative my-6 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="mb-2 flex items-baseline gap-3">
          <span className="rounded-md bg-accent px-2 py-0.5 font-mono text-xs font-semibold text-accent-ink">{b.n}</span>
          <h3 className="text-[17px] font-semibold leading-snug">{pick(b.title)}</h3>
        </div>
        {b.blocks.map((y, i) => <BlockView key={i} b={y} {...x} />)}
      </section>
    );
    case 'quiz': return <QuizBlock b={b} />;
    case 'question': return <QuestionBlock q={b.q} value={answers?.[b.q.id]} onChange={(v) => onAnswer?.(b.q.id, v)} readOnly={readOnly} correction={corrections?.[b.q.id]} verdict={verdicts?.[b.q.id]} />;
  }
}

/** Practice question of a module page: the answer shows at once, nothing is saved. */
function QuizBlock({ b }: { b: Extract<Block, { type: 'quiz' }> }) {
  const { pick } = useI18n();
  const [got, setGot] = useState<number | null>(null);
  const done = got !== null;
  return (
    <div className="my-4 rounded-xl border border-line bg-surface p-4" data-quiz={done ? (got === b.answer ? 'ok' : 'bad') : 'open'}>
      <div className="mb-2 font-medium"><RichText text={pick(b.prompt)} /></div>
      <div className="space-y-2">{b.options.map((o, i) => (
        <button key={i} type="button" disabled={done} onClick={() => setGot(i)} data-quiz-option={i}
          className={cx('flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left', !done ? 'border-line bg-bg hover:border-accent' : i === b.answer ? 'border-ok bg-ok-soft/60' : i === got ? 'border-red-500/60 bg-red-500/10' : 'border-line opacity-70')}>
          <span className="flex-1"><RichText text={pick(o)} /></span>
          {done && i === b.answer && <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-ok" aria-label={pick({ en: 'right answer', fr: 'bonne réponse' })} />}
          {done && i === got && i !== b.answer && <XCircle size={18} className="mt-0.5 shrink-0 text-red-600" aria-label={pick({ en: 'wrong', fr: 'faux' })} />}
        </button>))}</div>
      {done && <div role="status" className="mt-3 text-[15px]">
        <span className={cx('font-semibold', got === b.answer ? 'text-ok' : 'text-red-600')}>{got === b.answer ? pick({ en: 'Correct.', fr: 'Correct.' }) : pick({ en: 'Not correct.', fr: 'Incorrect.' })}</span>{b.why && <> <RichText text={pick(b.why)} /></>}
        <button type="button" onClick={() => setGot(null)} className="ml-2 text-sm font-semibold text-accent">{pick({ en: 'Try again', fr: 'Réessayer' })}</button>
      </div>}
    </div>);
}

const field = 'w-full rounded-lg border border-line bg-bg px-3 py-2 text-[15px] text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none disabled:opacity-70';

export function QuestionBlock({ q, value, onChange, readOnly, correction, verdict }: { q: Question; value: unknown; onChange: (v: unknown) => void; readOnly?: boolean; correction?: L10n; verdict?: Verdict }) {
  const { pick, t } = useI18n();
  const label = <div className="mb-2 font-medium"><RichText text={pick(q.prompt)} /></div>;
  const fix = correction && pick(correction) ? (
    <div className="mt-3 rounded-lg border border-ok/40 bg-ok-soft/60 px-3 py-2 text-[15px]" data-correction={q.id}>
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-ok">{pick({ en: 'Correction', fr: 'Correction' })}</div>
      <div className="whitespace-pre-line break-words">{pick(correction)}</div>
    </div>) : null;
  const wrap = (c: React.ReactNode) => <div className="my-4 rounded-xl border border-accent/30 bg-accent-soft/50 p-4">{label}{c}{verdict && <VerdictBox v={verdict} />}{fix}</div>;
  switch (q.kind) {
    case 'single':
    case 'multi': {
      const sel = (q.kind === 'single' ? (value === undefined ? [] : [value]) : ((value as number[]) ?? [])) as number[];
      const exp = Array.isArray(verdict?.expected) ? verdict.expected : undefined;
      return wrap(<div className="space-y-2">{q.options.map((o, i) => (
        <label key={i} className={cx('flex cursor-pointer items-start gap-3 rounded-lg border bg-surface px-3 py-2', sel.includes(i) ? 'border-accent' : 'border-line')}>
          <input type={q.kind === 'single' ? 'radio' : 'checkbox'} disabled={readOnly} name={q.id} checked={sel.includes(i)} className="mt-1 accent-[rgb(var(--accent))]"
            onChange={() => onChange(q.kind === 'single' ? i : sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i])} />
          <span className="flex-1">{pick(o)}</span>
          {exp && (exp.includes(i) ? <span className={cx('flex shrink-0 items-center gap-1 text-xs font-semibold', sel.includes(i) ? 'text-ok' : 'text-amber-600')} data-mark={sel.includes(i) ? 'ok' : 'missed'}><CheckCircle2 size={16} aria-hidden />{sel.includes(i) ? '' : pick({ en: 'expected', fr: 'attendue' })}</span>
            : sel.includes(i) ? <span className="flex shrink-0 items-center text-red-600" data-mark="bad"><XCircle size={16} aria-label={pick({ en: 'wrong', fr: 'faux' })} /></span> : null)}
        </label>))}</div>);
    }
    case 'short': return wrap(<input className={field} disabled={readOnly} placeholder={q.placeholder} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} aria-label={pick(q.prompt)} />);
    case 'long': return wrap(<>
      {q.hint && <div className="mb-2 text-sm text-muted">{pick(q.hint)}</div>}
      <textarea className={cx(field, 'min-h-[120px]')} disabled={readOnly} placeholder={t('yourAnswer')} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} aria-label={pick(q.prompt)} />
    </>);
    case 'evidence': return wrap(<>
      <label className="mb-1 block text-sm">{t('evidenceLabel')}</label>
      <input type="url" className={field} disabled={readOnly} placeholder="https://" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
      <div className="mt-1 text-xs text-muted">{t('evidenceHelp')}</div>
    </>);
    case 'match': {
      const v = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, string>;
      const used = new Set(Object.values(v).filter(Boolean));
      const done = q.items.filter((it) => v[it.n]).length;
      const set = (n: string, id: string) => { const next = { ...v }; if (id) next[n] = id; else delete next[n]; onChange(next); };
      const row = (n: string, text: L10n, control: React.ReactNode, hint?: L10n) => (
        <li key={n} className="rounded-lg border border-line bg-surface p-3">
          <div className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">{n}</span>
            <div className="min-w-0 flex-1 text-[15px] [overflow-wrap:anywhere]"><RichText text={pick(text)} />
              {hint && <div className="mt-1.5 flex gap-1.5 text-sm text-muted"><Lightbulb size={15} className="mt-0.5 shrink-0 text-amber-500" aria-hidden /><span><span className="font-semibold">{pick({ en: 'Hint: ', fr: 'Indice : ' })}</span><RichText text={pick(hint)} /></span></div>}</div></div>
          <div className="mt-2 sm:pl-10">{control}</div>
        </li>);
      return wrap(<>
        <div className="mb-2 text-sm text-muted">{pick({ en: `${done} of ${q.items.length} chosen. A technique you choose disappears from the other lists.`, fr: `${done} sur ${q.items.length} choisies. Une technique choisie disparaît des autres listes.` })}</div>
        <ol className="space-y-2">
          {q.example && row(q.example.n, q.example.text, <div className="rounded-lg border border-ok/40 bg-ok-soft/60 px-3 py-2 text-sm"><span className="font-semibold text-ok">{pick({ en: 'Example: ', fr: 'Exemple : ' })}</span>{pick(q.example.answer)}</div>)}
          {q.items.map((it) => row(it.n, it.text, <>
            <select className={cx(field, 'text-sm', !v[it.n] && 'text-muted')} disabled={readOnly} value={v[it.n] ?? ''} onChange={(e) => set(it.n, e.target.value)} aria-label={`${pick({ en: 'Observation', fr: 'Observation' })} ${it.n}`}>
              <option value="">{pick({ en: 'Choose the technique…', fr: 'Choisissez la technique…' })}</option>
              {q.options.filter((o) => o.id === v[it.n] || !used.has(o.id)).map((o) => <option key={o.id} value={o.id}>{pick(o.label)}</option>)}
            </select>
            {v[it.n] && <div className="mt-1 text-xs text-muted sm:hidden">{pick(q.options.find((o) => o.id === v[it.n])?.label ?? { en: '' })}</div>}
            {verdict?.itemOk && (verdict.itemOk[it.n]
              ? <div className="mt-1 flex items-center gap-1 text-sm font-semibold text-ok" data-mark="ok"><CheckCircle2 size={16} aria-hidden /> {pick({ en: 'Correct', fr: 'Correct' })}</div>
              : <div className="mt-1 flex items-start gap-1 text-sm text-red-600" data-mark="bad"><XCircle size={16} className="mt-0.5 shrink-0" aria-hidden /><span><span className="font-semibold">{pick({ en: 'Not correct.', fr: 'Incorrect.' })}</span> {pick({ en: 'Expected: ', fr: 'Attendu : ' })}{(() => { const e = (verdict.expected as Record<string, string> | undefined)?.[it.n]; const o = q.options.find((x) => x.id === e); return o ? pick(o.label) : e; })()}</span></div>)}</>, it.hint))}
        </ol>
      </>);
    }
    case 'table': {
      const grid = (value as string[][]) ?? [];
      const set = (r: number, c: number, v: string) => {
        const g = Array.from({ length: q.rows }, (_, i) => [...(grid[i] ?? Array(q.columns.length).fill(''))]);
        g[r][c] = v; onChange(g);
      };
      return wrap(
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-raised"><tr>{q.columns.map((c, i) => <th key={i} className="px-2 py-2 text-left font-semibold">{pick(c)}</th>)}</tr></thead>
            <tbody>{Array.from({ length: q.rows }, (_, r) => (
              <tr key={r} className="border-t border-line">{q.rowLabels && <td className="sticky left-0 z-10 min-w-[7rem] max-w-[10rem] bg-surface px-3 py-1.5 text-sm font-semibold text-muted sm:static sm:max-w-none">{(() => { const l = q.rowLabels[r]; return typeof l === 'string' ? l : pick(l); })()}</td>}{q.columns.map((c, ci) => (q.rowLabels && ci === 0) ? null : (
                q.given?.[r]?.[ci] ? <td key={ci} className="border-l border-line px-3 py-1.5 align-top text-muted first:border-l-0"><RichText text={q.given[r][ci]} /></td> :
                <td key={ci} className="min-w-[7rem] border-l border-line p-1 align-top first:border-l-0"><input className="w-full rounded-md bg-transparent px-2 py-1.5 focus:bg-bg focus:outline-none focus:ring-1 focus:ring-accent" disabled={readOnly}
                  aria-label={`${pick(c)} ${r + 1}`} value={grid[r]?.[ci] ?? ''} onChange={(e) => set(r, ci, e.target.value)} /></td>))}</tr>))}
            </tbody>
          </table>
        </div>);
    }
  }
}

/** Headings of a page, for the "On this page" list. */
type Heading = Extract<Block, { type: 'h2' | 'h3' }>;
export const tocOf = (blocks: Block[]) => blocks.filter((b): b is Heading => b.type === 'h2' && !!b.id);

/** Automatic check result, shown to the professor on the grading screen, between the answer and the model answer. */
function VerdictBox({ v: v0 }: { v: Verdict }) {
  const { pick } = useI18n();
  const me = useSession().role === 'participant';
  // A participant reads the same check, worded for them.
  const v: Verdict = !me ? v0 : {
    ...v0,
    summary: v0.score === null ? (v0.answered ? { en: 'Compare your answer with the expected answer below.', fr: 'Comparez votre réponse avec la réponse attendue ci-dessous.' } : v0.summary)
      : v0.summary.en.startsWith('Evidence link') ? { en: 'Evidence link provided.', fr: 'Lien de preuve fourni.' }
      : v0.score >= 1 ? { en: 'Correct.', fr: 'Correct.' } : v0.score <= 0 && v0.answered && !v0.found?.length ? { en: 'Not correct: see the expected answer below.', fr: 'Incorrect : voyez la réponse attendue ci-dessous.' } : v0.summary,
  };
  const tone = v.score === null ? 'none' : v.score >= 1 ? 'ok' : v.score <= 0 ? 'bad' : 'part';
  const Icon = tone === 'ok' ? CheckCircle2 : tone === 'bad' ? XCircle : CircleDashed;
  return (
    <div data-verdict={tone} className={cx('mt-3 rounded-lg border px-3 py-2 text-sm', tone === 'ok' ? 'border-ok/40 bg-ok-soft/60' : tone === 'bad' ? 'border-red-500/40 bg-red-500/10' : tone === 'part' ? 'border-amber-500/40 bg-amber-500/10' : 'border-line bg-surface')}>
      <div className={cx('flex flex-wrap items-center gap-x-1.5 font-semibold', tone === 'ok' ? 'text-ok' : tone === 'bad' ? 'text-red-600' : tone === 'part' ? 'text-amber-600' : 'text-muted')}>
        <Icon size={16} aria-hidden /> <span className="text-xs uppercase tracking-wide">{me ? pick({ en: 'Your answer', fr: 'Votre réponse' }) : pick({ en: 'Automatic check', fr: 'Vérification automatique' })}:</span> {pick(v.summary)}
      </div>
      {(v.found?.length || v.missing?.length) ? <ul className="mt-1.5 space-y-0.5">
        {v.found?.map((f, i) => <li key={'f' + i} className="flex gap-1.5"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-ok" aria-label={pick({ en: 'found', fr: 'trouvé' })} />{pick(f)}</li>)}
        {v.missing?.map((f, i) => <li key={'m' + i} className="flex gap-1.5 text-muted"><XCircle size={14} className="mt-0.5 shrink-0 text-red-500" aria-label={pick({ en: 'missing', fr: 'manquant' })} />{pick(f)}</li>)}
      </ul> : null}
      {v.wrong?.length ? <div className="mt-1.5"><div className="text-xs text-muted">{pick({ en: 'To review (number: chosen → expected):', fr: 'À revoir (numéro : choisi → attendu) :' })}</div><ul className="mt-0.5 font-mono text-xs [overflow-wrap:anywhere]">{v.wrong.map((w) => <li key={w}>{w}</li>)}</ul></div> : null}
      {v.score !== null && tone !== 'ok' && v.found && <div className="mt-1.5 text-xs text-muted">{me ? pick({ en: 'Checked by key words: your answer may say it in other words. Your grade from the professor is what counts.', fr: 'Vérifié par mots-clés : votre réponse peut le dire autrement. C’est la note du professeur qui compte.' }) : pick({ en: 'Word matching only: read the answer, it may say the same thing in other words.', fr: 'Simple recherche de mots : lisez la réponse, elle peut dire la même chose autrement.' })}</div>}
    </div>);
}
