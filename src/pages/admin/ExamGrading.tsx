import { bare, examKind, isFinal, xid, partTag } from '../../lib/space';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, FileText, RotateCcw, Scale, XCircle } from 'lucide-react';
import { useSession } from '../../lib/session';
import { activities } from '../../data/activities';
import { useI18n } from '../../lib/i18n';
import { Button, Card, cx } from '../../components/ui';
import { compensate, finalMark, type Result, computeResult, deadlineOf, markAll, paperOf, passMarkOf, releaseResults, useBank, useExercises, writtenKey, type Attempt, type ExamId } from '../../lib/exam';
import type { L10n } from '../../data/types';
import { ReviewCard, useExamData } from './Exams';
import { PersonName } from './PersonPanel';

const NAMES: Record<ExamId, L10n> = { diagnostic: { en: 'Diagnostic test', fr: 'Test diagnostique' }, final: { en: 'Final exam', fr: 'Examen final' } };
const L = (k: number) => (k >= 0 ? String.fromCharCode(65 + k) : '—');

/** Exam grading: every finished exam paper, like Grading for activities. The platform proposes a mark from the private key;
 *  the professor saves it, reviews the written answer, and releases it to that participant when they want (optional). */
export function ExamMarking() {
  const { pick, lang } = useI18n();
  const fr = lang === 'fr';
  const bank = useBank(true);
  const exs = useExercises(true);
  const d = useExamData();
  const [tab, setTab] = useState<'todo' | 'done'>('todo');
  const [sel, setSel] = useState('');
  const [msg, setMsg] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(id); }, []);
  const name = (uid: string) => d.members.find((m) => m.id === uid)?.name ?? uid;
  const resOf = (a: Attempt) => d.results.find((r) => r.id === a.id && (r.n ?? 1) === (a.n ?? 1));
  // Finished papers of current participants: submitted, or time up.
  const finished = useMemo(() => d.attempts.filter((a) => d.members.some((m) => m.id === a.uid)).filter((a) => {
    const p = paperOf(d.papers, a.id, a.n ?? 1);
    return a.status === 'submitted' || (!d.cfg?.[a.examId]?.paused && !!p && !p.pausedAt && !!a.startedAt && now > deadlineOf(a, p));
  }).sort((x, y) => (y.submittedAt?.toMillis() ?? 0) - (x.submittedAt?.toMillis() ?? 0)), [d.attempts, d.papers, d.members, now]);
  const todo = finished.filter((a) => { const r = resOf(a); return !r || r.pending; });
  const done = finished.filter((a) => { const r = resOf(a); return r && !r.pending; });
  const list = tab === 'todo' ? todo : done;
  const bulk = [xid('final'), xid('diagnostic')].map((e) => ({ e,
    toMark: finished.filter((x) => x.examId === e && !resOf(x)),
    toRelease: d.results.filter((y) => y.examId === e && !y.released && !y.pending && d.members.some((m) => m.id === y.uid)).map((y) => y.id) }))
    .filter((x) => finished.some((y) => y.examId === x.e));
  // ?a=attemptId (from a notification): open that paper, in whichever tab it is.
  const [sp] = useSearchParams();
  const wanted = sp.get('a') ?? '';
  const found = !!finished.find((a) => a.id === wanted);
  useEffect(() => {
    if (!wanted || !found) return;
    setSel(wanted); const a = finished.find((x) => x.id === wanted)!; const r = resOf(a); setTab(!r || r.pending ? 'todo' : 'done');
    if (window.innerWidth < 1024) setTimeout(() => document.getElementById('exam-detail')?.scrollIntoView({ block: 'start' }), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, found]);
  const a = list.find((x) => x.id === sel) ?? list[0];
  // Keyboard: J / K go to the next / previous paper.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable))) return;
      const dir = e.key.toLowerCase() === 'j' ? 1 : e.key.toLowerCase() === 'k' ? -1 : 0;
      if (!dir || !list.length) return;
      e.preventDefault();
      const i = Math.max(0, list.findIndex((x) => x.id === a?.id));
      const nx = list[Math.min(list.length - 1, Math.max(0, i + dir))];
      setSel(nx.id); setMsg('');
      document.querySelector(`[data-exam-item="${nx.id}"]`)?.scrollIntoView({ block: 'nearest' });
    };
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on);
  });
  const p = a ? paperOf(d.papers, a.id, a.n ?? 1) : undefined;
  const r = a ? resOf(a) : undefined;
  const pass = passMarkOf(d.course, a ? d.cfg?.[a.examId] : undefined);
  const prop = useMemo(() => (a && p && bank.length ? computeResult(bank, exs, p, a, pass, d.results) : null), [a, p, bank, exs, pass, d.results]);
  const run = async (f: () => Promise<unknown>, ok: string) => { setMsg('…'); try { await f(); setMsg(ok); } catch (e) { setMsg(String((e as { code?: string }).code ?? e)); } };
  const save = () => a && run(() => markAll(bank, [a], d.papers, a.examId, d.course, d.cfg?.[a.examId], false, Date.now(), exs, d.results), pick({ en: `${name(a.uid)}: mark saved (not released)`, fr: `${name(a.uid)} : note enregistrée (non publiée)` }));
  const release = (on: boolean) => r && a && run(() => releaseResults(a.examId, [r.id], on), on ? pick({ en: `${name(a.uid)}: mark and correction released`, fr: `${name(a.uid)} : note et correction publiées` }) : pick({ en: `${name(a.uid)}: withdrawn`, fr: `${name(a.uid)} : retirée` }));
  const used = a?.startedAt ? Math.max(1, Math.round(((a.submittedAt?.toMillis() ?? Math.min(now, deadlineOf(a, p))) - a.startedAt.toMillis()) / 60000)) : null;
  const sameAsSaved = !!r && !!prop && Math.abs(r.score - prop.score) < 0.001;
  const status = (x: Attempt) => { const y = resOf(x); return !y ? pick({ en: 'To mark', fr: 'À corriger' }) : y.pending ? pick({ en: 'Written part to review', fr: 'Partie rédigée à relire' }) : y.released ? pick({ en: `${finalMark(y)}/20${y.comp ? ' (comp.)' : ''} · released`, fr: `${finalMark(y)}/20${y.comp ? ' (comp.)' : ''} · publiée` }) : pick({ en: `${finalMark(y)}/20${y.comp ? ' (comp.)' : ''} · not released`, fr: `${finalMark(y)}/20${y.comp ? ' (comp.)' : ''} · non publiée` }); };
  return (
    <>
      <p className="mb-4 max-w-read text-sm text-muted">{pick({ en: 'Each finished paper, with a mark proposed from the private key. Save the mark, review the written answer, then release it to the participant if you want. Participants see nothing until you release.', fr: 'Chaque copie terminée, avec une note proposée à partir du corrigé privé. Enregistrez la note, relisez la réponse rédigée, puis publiez-la au participant si vous le souhaitez. Les participants ne voient rien avant la publication.' })}</p>
      {bulk.length > 0 && <div className="mb-4 flex flex-wrap items-center gap-2" data-exam-bulk>
        {bulk.map(({ e, toMark, toRelease }) => <Fragment key={e}>
          <span className="text-sm font-semibold">{pick(NAMES[examKind(e)])}:</span>
          <Button variant="secondary" className="py-1.5 text-xs" disabled={!bank.length || !toMark.length} data-mark-all={e} onClick={() => void run(() => markAll(bank, toMark, d.papers, e, d.course, d.cfg?.[e], false, Date.now(), exs, d.results), pick({ en: `${toMark.length} paper(s) marked (not released)`, fr: `${toMark.length} copie(s) corrigée(s) (non publiées)` }))}>{pick({ en: 'Save all proposed marks', fr: 'Enregistrer toutes les notes proposées' })} ({toMark.length})</Button>
          <Button className="py-1.5 text-xs" disabled={!toRelease.length} data-release-all={e} onClick={() => { if (window.confirm(pick({ en: `Release the mark and correction to ${toRelease.length} participant(s)?`, fr: `Publier la note et la correction à ${toRelease.length} participant(s) ?` }))) void run(() => releaseResults(e, toRelease, true), pick({ en: `${toRelease.length} released`, fr: `${toRelease.length} publiée(s)` })); }}>{pick({ en: 'Release all marked', fr: 'Publier toutes les notes' })} ({toRelease.length})</Button>
        </Fragment>)}
        {msg && !a && <span className="text-sm text-muted" role="status">{msg}</span>}
      </div>}
      {bank.length === 0 && <Card className="mb-4 max-w-read border-warn/40 p-5 text-sm">{pick({ en: 'The question bank is not imported yet (Settings).', fr: 'La banque de questions n’est pas encore importée (Paramètres).' })}</Card>}
      <div className="mb-4 flex gap-1.5 text-sm" role="tablist">
        {(['todo', 'done'] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} data-exam-tab={k} onClick={() => setTab(k)} className={cx('rounded-full border px-3 py-1', tab === k ? 'border-accent bg-accent text-white' : 'border-line hover:bg-raised')}>
          {k === 'todo' ? pick({ en: 'To mark', fr: 'À corriger' }) : pick({ en: 'Marked', fr: 'Corrigées' })} ({(k === 'todo' ? todo : done).length})</button>)}
      </div>
      {list.length === 0 ? <Card className="max-w-read p-6 text-sm text-muted">{tab === 'todo' ? pick({ en: 'No exam paper to mark.', fr: 'Aucune copie d’examen à corriger.' }) : pick({ en: 'No marked exam paper yet.', fr: 'Aucune copie d’examen corrigée pour le moment.' })}</Card> : (
        <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <Card className="h-fit overflow-hidden"><ul className="divide-y divide-line" data-exam-list>
            {list.map((x, i) => { const head = i === 0 || list[i - 1].examId !== x.examId; return (
              <li key={x.id}>
                {head && <div className="bg-raised px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-muted">{pick(NAMES[examKind(x.examId)])}</div>}
                <button onClick={() => { setSel(x.id); setMsg(''); if (window.innerWidth < 1024) setTimeout(() => document.getElementById('exam-detail')?.scrollIntoView({ block: 'start' }), 100); }} data-exam-item={x.id} className={cx('block w-full px-4 py-3 text-left text-sm hover:bg-raised', a?.id === x.id && 'bg-accent/10')}>
                  <div className="font-semibold">{name(x.uid)}{(x.n ?? 1) > 1 && <span className="font-normal text-muted"> · {pick({ en: `attempt ${x.n}`, fr: `tentative ${x.n}` })}</span>}</div>
                  <div className="text-xs text-muted">{status(x)}</div>
                </button></li>); })}
          </ul></Card>
          {a && <div id="exam-detail" className="min-w-0 space-y-4" data-exam-detail={a.id}>
            <Card className="p-5">
              <div className="flex flex-wrap items-baseline gap-2"><h2 className="text-lg font-semibold"><PersonName uid={a.uid} name={name(a.uid)} /></h2><span className="text-sm text-muted">· {pick(NAMES[examKind(a.examId)])}{used !== null ? ` · ${pick({ en: `${used} of ${p?.minutes ?? '?'} min used`, fr: `${used} sur ${p?.minutes ?? '?'} min utilisées` })}` : ''}{p?.extra ? ` (${p.extra > 0 ? '+' : ''}${p.extra} min)` : ''}</span></div>
              {!p ? <p className="mt-2 text-sm text-bad">{pick({ en: 'Paper not found.', fr: 'Copie introuvable.' })}</p> : (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-line p-3" data-exam-proposed>
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted">{pick({ en: 'Proposed mark', fr: 'Note proposée' })}</div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">{prop ? `${prop.score}/20` : '—'}</div>
                    {prop?.parts && <div className="mt-1 text-xs text-muted">{prop.parts.map((x) => `${x.id === 'qcm' ? 'QCM' : x.id} ${x.score}/${x.points}${x.written && x.pending ? '*' : ''}`).join(' · ')}</div>}
                    {!prop?.parts && prop && <div className="mt-1 text-xs text-muted">{pick({ en: `${prop.correct}/${prop.total} correct`, fr: `${prop.correct}/${prop.total} justes` })}</div>}
                    {prop?.parts?.some((x) => x.written && x.pending) && <div className="mt-1 text-xs text-muted">{pick({ en: '* written part proposed from key words: review it below', fr: '* partie rédigée proposée par mots-clés : relisez-la ci-dessous' })}</div>}
                  </div>
                  <div className="rounded-lg border border-line p-3" data-exam-saved>
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted">{pick({ en: 'Saved mark', fr: 'Note enregistrée' })}</div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">{r ? `${r.score}/20` : '—'}</div>
                    {r?.comp && <div className="text-xs font-semibold text-ok">{pick({ en: `Final mark after compensation: ${finalMark(r)}/20`, fr: `Note finale après compensation : ${finalMark(r)}/20` })}</div>}
                    <div className="mt-1 text-xs text-muted">{!r ? pick({ en: 'Not saved yet', fr: 'Pas encore enregistrée' }) : r.pending ? pick({ en: 'Written part to review', fr: 'Partie rédigée à relire' }) : r.released ? pick({ en: 'Released to the participant', fr: 'Publiée au participant' }) : pick({ en: 'Not released', fr: 'Non publiée' })}</div>
                  </div>
                </div>)}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {!r ? <Button disabled={!bank.length || !p} data-exam-save onClick={() => void save()}><CheckCircle2 size={15} /> {pick({ en: 'Save this mark', fr: 'Enregistrer cette note' })}</Button>
                  : <Button variant="secondary" disabled={!bank.length || !p} data-exam-remark onClick={() => void save()}><RotateCcw size={15} /> {pick({ en: 'Mark again with the current key', fr: 'Corriger à nouveau avec le corrigé actuel' })}{!sameAsSaved && prop ? ` (${prop.score}/20)` : ''}</Button>}
                {r && !r.released && <Button disabled={r.pending} data-exam-release onClick={() => void release(true)}><Eye size={15} /> {pick({ en: 'Release to this participant', fr: 'Publier à ce participant' })}</Button>}
                {r?.released && <Button variant="ghost" data-exam-withdraw onClick={() => void release(false)}><EyeOff size={15} /> {pick({ en: 'Withdraw', fr: 'Retirer' })}</Button>}
                {r && <Link to={`/report/${a.examId}/${a.uid}`} className="inline-flex items-center gap-1 text-sm font-semibold text-accent"><FileText size={15} /> {pick({ en: 'Report (PDF)', fr: 'Rapport (PDF)' })}</Link>}
                {msg && <span className="text-sm text-muted" role="status">{msg}</span>}
              </div>
              <p className="mt-2 text-xs text-muted">{pick({ en: 'Releasing is optional: it shows this participant their mark and the correction. You can review or mark again at any time, even after release; the participant then sees the new mark and is notified.', fr: 'La publication est facultative : elle montre à ce participant sa note et la correction. Vous pouvez relire ou corriger à nouveau à tout moment, même après publication ; le participant voit alors la nouvelle note et est prévenu.' })}{r?.pending ? ` ${pick({ en: 'Confirm the written mark first.', fr: 'Confirmez d’abord la note rédigée.' })}` : ''}</p>
            </Card>
            {r && !r.pending && isFinal(a.examId) && <CompCard key={`${r.id}-${r.comp?.score ?? ''}`} r={r} name={name(a.uid)} pass={pass} onDone={setMsg} />}
            {r && (r.parts ?? []).filter((x) => x.written).map((x) => <ReviewCard key={`${r.id}-${x.id}-${(x.marks ?? []).join('')}-${x.pending}`} r={r} part={x} name={name(a.uid)} title={exs.find((e) => e.id === x.id)?.title ?? x.id} onDone={setMsg} />)}
            {!r && p?.exercises?.filter((x) => x.pool === 'W').map((x) => (
              <Card key={x.id} className="p-4 text-sm"><b>{x.id} · {fr && x.fr ? x.fr.title : x.title}</b>
                <div className="mt-2 whitespace-pre-wrap rounded-lg border border-line bg-bg p-3">{String(a.answers?.[writtenKey(x.id)] ?? '') || <i className="text-muted">{pick({ en: 'No answer', fr: 'Pas de réponse' })}</i>}</div>
                <p className="mt-2 text-xs text-muted">{pick({ en: 'Save the mark to review this answer criterion by criterion.', fr: 'Enregistrez la note pour relire cette réponse critère par critère.' })}</p></Card>))}
            {p && prop && <Card className="p-5" data-exam-correction>
              <h3 className="mb-3 font-semibold">{pick({ en: 'Correction', fr: 'Correction' })} <span className="text-sm font-normal text-muted">· {pick({ en: `${prop.details.filter((x) => !x.ex && x.mine === x.correct).length}/${p.questions.length} questions correct`, fr: `${prop.details.filter((x) => !x.ex && x.mine === x.correct).length}/${p.questions.length} questions justes` })}</span></h3>
              <ol className="space-y-3 text-sm">{p.questions.map((q, k) => { const dd = prop.details.find((x) => x.id === q.id); const ok = !!dd && dd.mine === dd.correct; const op = fr && q.fr ? q.fr.options : q.options; return (
                <li key={q.id} className="flex gap-3">{ok ? <CheckCircle2 size={18} className="shrink-0 text-ok" /> : <XCircle size={18} className="shrink-0 text-bad" />}
                  <div className="min-w-0"><div className="font-medium">{k + 1}. {fr && q.fr ? q.fr.stem : q.stem} <span className="font-mono text-xs text-muted">{partTag(q.part)}</span></div>
                    <div><span className="text-muted">{pick({ en: 'Answer', fr: 'Réponse' })}: </span>{dd && dd.mine >= 0 ? `${L(dd.mine)}. ${op[dd.mine] ?? ''}` : '—'}</div>
                    {!ok && dd && <div><span className="text-muted">{pick({ en: 'Key', fr: 'Corrigé' })}: </span><b>{L(dd.correct)}. {op[dd.correct] ?? ''}</b></div>}</div></li>); })}</ol>
              {(p.exercises ?? []).filter((x) => x.pool !== 'W').map((x) => { const ch = fr && x.fr ? x.fr.choices : x.choices; const ds = prop.details.filter((y) => y.ex === x.id); return (
                <div key={x.id} className="mt-5">
                  <div className="font-semibold">{x.id} · {fr && x.fr ? x.fr.title : x.title} <span className="font-normal text-muted">· {ds.filter((y) => y.mine === y.correct).length}/{ds.length}</span></div>
                  <ol className="mt-2 space-y-2 text-sm">{ds.map((y, k) => { const ok = y.mine === y.correct; return (
                    <li key={y.id} className="flex gap-3">{ok ? <CheckCircle2 size={18} className="shrink-0 text-ok" /> : <XCircle size={18} className="shrink-0 text-bad" />}
                      <div className="min-w-0"><div>{k + 1}. {(fr && x.fr ? x.fr.items[k] : x.items[k]) ?? ''}</div>
                        <div><span className="text-muted">{pick({ en: 'Answer', fr: 'Réponse' })}: </span>{y.mine >= 0 ? ch[y.mine] : '—'}</div>
                        {!ok && <div><span className="text-muted">{pick({ en: 'Key', fr: 'Corrigé' })}: </span><b>{ch[y.correct]}</b></div>}</div></li>); })}</ol>
                </div>); })}
            </Card>}
          </div>}
        </div>)}
    </>
  );
}

/** Activity marks of one participant (current graded attempt of each activity still in the course). */
export function useActivityMarks() {
  const { grades, removed } = useSession();
  return (uid: string) => {
    const rows = activities.filter((x) => !removed.has(x.id)).map((x) => ({ a: x, g: grades.find((g) => g.uid === uid && g.activityId === x.id) }));
    const marks = rows.filter((y) => y.g).map((y) => y.g!.grade);
    return { rows, n: marks.length, avg: marks.length ? Math.round((marks.reduce((s, v) => s + v, 0) / marks.length) * 100) / 100 : null };
  };
}

/** Optional: the professor compensates a final exam mark with the participant's activities. The exam answers and mark stay as they are. */
function CompCard({ r, name, pass, onDone }: { r: Result; name: string; pass: number; onDone: (m: string) => void }) {
  const { pick } = useI18n();
  const marksOf = useActivityMarks();
  const { rows, n, avg } = marksOf(r.uid);
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState(String(r.comp?.score ?? ''));
  const [note, setNote] = useState(r.comp?.note ?? '');
  const [busy, setBusy] = useState(false);
  const round = (v: number) => Math.round(Math.min(20, Math.max(r.score, v)) * 100) / 100;
  const ideas = avg === null ? [] : [
    { k: 'avg', l: pick({ en: 'Average of exam and activities', fr: 'Moyenne examen et activités' }), v: round((r.score + avg) / 2) },
    { k: '6040', l: pick({ en: '60% exam + 40% activities', fr: '60 % examen + 40 % activités' }), v: round(r.score * 0.6 + avg * 0.4) },
    { k: '7030', l: pick({ en: '70% exam + 30% activities', fr: '70 % examen + 30 % activités' }), v: round(r.score * 0.7 + avg * 0.3) },
  ].filter((x) => x.v > r.score);
  const num = Number(val.replace(',', '.'));
  const ok = val.trim() !== '' && Number.isFinite(num) && num >= r.score && num <= 20;
  const go = async (score: number | null) => {
    setBusy(true);
    try { await compensate(r, score, pass, avg, note); onDone(score === null ? pick({ en: `${name}: compensation removed, ${r.score}/20`, fr: `${name} : compensation retirée, ${r.score}/20` }) : pick({ en: `${name}: final mark ${round(score)}/20 (compensated)`, fr: `${name} : note finale ${round(score)}/20 (compensée)` })); if (score === null) { setVal(''); setNote(''); } setOpen(false); }
    catch (e) { onDone(String((e as { code?: string }).code ?? e)); } finally { setBusy(false); }
  };
  return (
    <Card className="p-5" data-comp-card>
      <div className="flex flex-wrap items-center gap-2">
        <Scale size={17} className="text-accent" /><h3 className="font-semibold">{pick({ en: 'Compensate with activities', fr: 'Compenser avec les activités' })}</h3><span className="text-xs text-muted">({pick({ en: 'optional', fr: 'facultatif' })})</span>
        {r.comp && <span className="rounded-full bg-ok/15 px-2 py-0.5 text-xs font-semibold text-ok" data-comp-done>{pick({ en: `Final mark ${finalMark(r)}/20 · exam ${r.score}/20`, fr: `Note finale ${finalMark(r)}/20 · examen ${r.score}/20` })}</span>}
        <Button variant={open ? 'ghost' : 'secondary'} className="ml-auto py-1 text-xs" data-comp-open onClick={() => setOpen(!open)}>{open ? pick({ en: 'Close', fr: 'Fermer' }) : r.comp ? pick({ en: 'Change', fr: 'Modifier' }) : pick({ en: 'Check activities', fr: 'Voir les activités' })}</Button>
      </div>
      {!open && !r.comp && <p className="mt-1 text-xs text-muted">{pick({ en: `Exam ${r.score}/20 · activities average ${avg ?? '—'}/20 (${n} graded). Use it only if you want to give a better final mark to this participant.`, fr: `Examen ${r.score}/20 · moyenne des activités ${avg ?? '—'}/20 (${n} notées). À utiliser seulement si vous voulez donner une meilleure note finale à ce participant.` })}</p>}
      {r.comp?.note && !open && <p className="mt-1 text-xs text-muted">{r.comp.note}</p>}
      {open && <div className="mt-3 space-y-3 text-sm">
        <div className="flex flex-wrap gap-1.5" data-comp-acts>{rows.map(({ a, g }) => (
          <Link key={a.id} to={`/admin/grading?s=${encodeURIComponent(`${r.uid}__${a.id}`)}`} title={a.title.en} className={cx('rounded-lg border px-2 py-1 text-xs tabular-nums hover:bg-raised', !g ? 'border-line text-muted' : g.grade >= 10 ? 'border-ok/40 text-ok' : 'border-bad/40 text-bad')}>
            <b>{bare(a.id)}</b> {g ? `${g.grade}/20` : pick({ en: 'no mark', fr: 'pas de note' })}</Link>))}</div>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-line p-2"><div className="text-xs text-muted">{pick({ en: 'Exam mark', fr: 'Note d’examen' })}</div><div className="text-lg font-bold tabular-nums">{r.score}/20</div></div>
          <div className="rounded-lg border border-line p-2"><div className="text-xs text-muted">{pick({ en: `Activities average (${n})`, fr: `Moyenne des activités (${n})` })}</div><div className="text-lg font-bold tabular-nums" data-comp-avg>{avg ?? '—'}/20</div></div>
          <div className="rounded-lg border border-line p-2"><div className="text-xs text-muted">{pick({ en: 'Pass mark', fr: 'Seuil de réussite' })}</div><div className="text-lg font-bold tabular-nums">{pass}/20</div></div>
        </div>
        {ideas.length > 0 && <div className="flex flex-wrap items-center gap-1.5"><span className="text-xs text-muted">{pick({ en: 'Suggestions:', fr: 'Suggestions :' })}</span>
          {ideas.map((x) => <button key={x.k} type="button" data-comp-idea={x.k} onClick={() => setVal(String(x.v))} className="rounded-full border border-accent/40 px-2.5 py-0.5 text-xs text-accent hover:bg-accent/10">{x.l}: <b>{x.v}</b></button>)}
          {pass > r.score && <button type="button" data-comp-idea="pass" onClick={() => setVal(String(pass))} className="rounded-full border border-accent/40 px-2.5 py-0.5 text-xs text-accent hover:bg-accent/10">{pick({ en: 'Pass mark', fr: 'Seuil' })}: <b>{pass}</b></button>}</div>}
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-muted">{pick({ en: 'Final mark /20', fr: 'Note finale /20' })}<input data-comp-score inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} className="mt-1 block w-24 rounded-lg border border-line bg-bg px-2 py-1.5 text-sm tabular-nums" /></label>
          <label className="min-w-[12rem] flex-1 text-xs text-muted">{pick({ en: 'Note (optional, shown in reports)', fr: 'Remarque (facultative, dans les rapports)' })}<input data-comp-note value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={pick({ en: 'e.g. Compensated with the activities (good lab work)', fr: 'ex. Compensé par les activités (bon travail en lab)' })} className="mt-1 block w-full rounded-lg border border-line bg-bg px-2 py-1.5 text-sm" /></label>
        </div>
        {val.trim() !== '' && !ok && <p className="text-xs text-bad">{pick({ en: `Enter a mark between ${r.score} (the exam mark) and 20.`, fr: `Saisissez une note entre ${r.score} (la note d’examen) et 20.` })}</p>}
        <div className="flex flex-wrap gap-2">
          <Button disabled={!ok || busy} data-comp-save onClick={() => void go(num)}><Scale size={15} /> {pick({ en: 'Save the final mark', fr: 'Enregistrer la note finale' })}</Button>
          {r.comp && <Button variant="ghost" disabled={busy} data-comp-remove onClick={() => void go(null)}>{pick({ en: 'Remove the compensation', fr: 'Retirer la compensation' })}</Button>}
        </div>
        <p className="text-xs text-muted">{pick({ en: 'The exam answers and the exam mark are kept as they are; reports and exports show both. If the result is released, the participant sees the final mark and is notified.', fr: 'Les réponses et la note d’examen restent telles quelles ; les rapports et exports montrent les deux. Si le résultat est publié, le participant voit la note finale et est prévenu.' })}</p>
      </div>}
    </Card>
  );
}
