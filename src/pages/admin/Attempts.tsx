import { ownSpace } from '../../lib/space';
import { useState } from 'react';
import { History, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { activityById } from '../../data/activities';
import { attemptOf, audit, parseAnswers, profAction, setAllowance, useCol, type Allowance, type Grade, type HistoryEntry, type LogEntry, type Submission } from '../../lib/data';
import { ContentRenderer } from '../../components/Content';
import { Button, Card, PageHeader, cx } from '../../components/ui';
import { downloadCsv } from './Admin';

const ACTION: Record<string, { en: string; fr: string }> = {
  'new-attempt': { en: 'New attempt started', fr: 'Nouvelle tentative' }, reopen: { en: 'Reopened', fr: 'Rouvert' },
  reset: { en: 'Reset', fr: 'Réinitialisé' }, invalidate: { en: 'Invalidated', fr: 'Invalidé' },
};
const fmt = (ms?: number) => ms ? new Date(ms).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '';

/** Attempts of one participant on one activity: allowance, professor actions and the history of earlier attempts. */
export function AttemptsPanel({ uid, activityId, sub, grade, onDone }: { uid: string; activityId: string; sub?: Submission; grade?: Grade; onDone?: (m: string) => void }) {
  const { pick } = useI18n();
  const { userName } = useSession();
  const allow = useCol<Allowance>('allowance', true).find((x) => x.uid === uid && x.activityId === activityId);
  const hist = useCol<HistoryEntry>('history', true, uid).filter((h) => h.activityId === activityId).sort((a, b) => (b.at?.toMillis() ?? 0) - (a.at?.toMillis() ?? 0));
  const [err, setErr] = useState('');
  const [view, setView] = useState<string | null>(null);
  const a = activityById(activityId);
  const cur = sub ? attemptOf(sub) : 0;
  const run = async (p: Promise<unknown>, m: string) => { setErr(''); try { await p; onDone?.(m); } catch (e) { setErr(String((e as { code?: string }).code ?? e)); } };
  const setMax = (v: string) => {
    const max = v === 'default' ? null : Number(v);
    void run(setAllowance(uid, activityId, max).then(() => audit(userName, 'attempts', { uid, activityId, details: max === null ? 'back to 1 attempt' : max === 0 ? 'unlimited attempts' : `${max} attempts in total` })), pick({ en: 'Attempts updated.', fr: 'Tentatives mises à jour.' }));
  };
  const act = (k: 'reopen' | 'reset' | 'invalidate') => {
    if (!sub) return;
    const q = { reopen: { en: 'Reopen this submission? The participant can edit and submit it again. A copy is kept in the history.', fr: 'Rouvrir ce rendu ? Le participant pourra le modifier et le soumettre à nouveau. Une copie est conservée dans l’historique.' },
      reset: { en: 'Reset this activity? The answers and the grade are removed and the participant starts from blank. A copy is kept in the history.', fr: 'Réinitialiser cette activité ? Les réponses et la note sont retirées et le participant repart de zéro. Une copie est conservée dans l’historique.' },
      invalidate: { en: 'Invalidate this submission? It no longer counts, and the grade is removed. A copy is kept in the history.', fr: 'Invalider ce rendu ? Il ne compte plus et la note est retirée. Une copie est conservée dans l’historique.' } }[k];
    if (!window.confirm(pick(q))) return;
    void run(profAction(sub, k, userName, grade), pick(ACTION[k]));
  };
  const opts: [string, { en: string; fr: string }][] = [['default', { en: '1 attempt (default)', fr: '1 tentative (par défaut)' }], ...[2, 3, 4, 5].map((n) => [String(n), { en: `${n} attempts in total`, fr: `${n} tentatives au total` }] as [string, { en: string; fr: string }]), ['0', { en: 'Unlimited', fr: 'Illimitées' }]];
  return (
    <div className="mt-6 rounded-xl border border-line p-4">
      <div className="mb-3 flex items-center gap-2 font-semibold"><History size={16} /> {pick({ en: 'Attempts and history', fr: 'Tentatives et historique' })}</div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span>{sub ? pick({ en: `Current: version ${hist.length + 1}${cur > 1 ? `, attempt ${cur}` : ''} (${sub.status === 'submitted' ? 'submitted' : 'draft'})`, fr: `Actuelle : version ${hist.length + 1}${cur > 1 ? `, tentative ${cur}` : ''} (${sub.status === 'submitted' ? 'rendue' : 'brouillon'})` }) : pick({ en: 'No current submission', fr: 'Aucun rendu en cours' })}</span>
        <label className="flex items-center gap-2"><span className="text-muted">{pick({ en: 'Allowed', fr: 'Autorisées' })}</span>
          <select value={allow ? String(allow.max) : 'default'} onChange={(e) => setMax(e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-1 text-sm">{opts.map(([v, l]) => <option key={v} value={v}>{pick(l)}</option>)}</select></label>
      </div>
      <p className="mt-1 text-xs text-muted">{pick({ en: 'Each reopen or new attempt keeps the earlier version below, numbered in order. ', fr: 'Chaque réouverture ou nouvelle tentative conserve la version précédente ci-dessous, numérotée dans l’ordre. ' })}{pick({ en: 'With more than one attempt, the participant sees “Start attempt 2” after submitting. Choosing 1 again revokes the extra attempts not yet started.', fr: 'Avec plus d’une tentative, le participant voit « Commencer la tentative 2 » après avoir rendu. Revenir à 1 retire les tentatives pas encore commencées.' })}</p>
      {sub && <div className="mt-3 flex flex-wrap gap-2">
        {sub.status === 'submitted' && <Button variant="secondary" className="py-1.5 text-sm" onClick={() => act('reopen')}><Undo2 size={15} /> {pick({ en: 'Reopen', fr: 'Rouvrir' })}</Button>}
        <Button variant="secondary" className="py-1.5 text-sm" onClick={() => act('reset')}><RotateCcw size={15} /> {pick({ en: 'Reset', fr: 'Réinitialiser' })}</Button>
        <Button variant="ghost" className="py-1.5 text-sm text-red-600" onClick={() => act('invalidate')}><Trash2 size={15} /> {pick({ en: 'Invalidate', fr: 'Invalider' })}</Button>
      </div>}
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
      {hist.length > 0 && <ul className="mt-4 divide-y divide-line rounded-lg border border-line text-sm">{hist.map((h, i) => (
        <li key={h.id} className="px-3 py-2">
          <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{pick({ en: `Version ${hist.length - i}`, fr: `Version ${hist.length - i}` })}{h.attempt > 1 && <span className="font-normal text-muted">{pick({ en: ` · attempt ${h.attempt}`, fr: ` · tentative ${h.attempt}` })}</span>}</span><span className="rounded-full bg-raised px-2 text-xs">{pick(ACTION[h.action] ?? { en: h.action, fr: h.action })}</span>
            <span className="text-xs text-muted">{fmt(h.at?.toMillis())} · {h.by}{h.submittedAt ? ` · ${pick({ en: 'submitted', fr: 'rendu' })} ${fmt(h.submittedAt.toMillis())}` : ''}{h.grade !== undefined ? ` · ${h.grade}/20` : ''}</span>
            <button onClick={() => setView(view === h.id ? null : h.id)} className="ml-auto text-xs text-accent underline">{view === h.id ? pick({ en: 'Hide', fr: 'Masquer' }) : pick({ en: 'View answers', fr: 'Voir les réponses' })}</button></div>
          {view === h.id && a?.content && <div className="mt-2 rounded-lg bg-raised/40 p-3"><ContentRenderer blocks={a.content} answers={parseAnswers({ answersJson: h.answersJson } as Submission)} readOnly /></div>}
        </li>))}</ul>}
    </div>
  );
}

/** The professor's audit log. */
export function AdminLog() {
  const { pick } = useI18n();
  const { members, role } = useSession();
  const log = useCol<LogEntry & { space?: string }>('log', role === 'professor').filter(ownSpace).sort((a, b) => (b.at?.toMillis() ?? 0) - (a.at?.toMillis() ?? 0));
  const [q, setQ] = useState('');
  const name = (u?: string) => (u ? members.find((m) => m.id === u)?.name ?? u : '');
  const rows = log.filter((l) => `${l.action} ${l.activityId ?? ''} ${name(l.uid)} ${l.details ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title={pick({ en: 'Activity log', fr: 'Journal des actions' })}>{pick({ en: 'Every administrative change, newest first: openings and dates, access exceptions, attempts, reopen and reset, grades and releases, cohorts. Entries cannot be edited or deleted.', fr: 'Chaque changement administratif, du plus récent au plus ancien : ouvertures et dates, exceptions d’accès, tentatives, réouvertures et réinitialisations, notes et publications, cohortes. Les entrées ne peuvent être ni modifiées ni supprimées.' })}</PageHeader>
      <div className="mb-4 flex flex-wrap gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick({ en: 'Search', fr: 'Rechercher' })} className="w-full max-w-xs rounded-lg border border-line bg-surface px-3 py-2 text-sm" />
        <Button variant="secondary" disabled={!log.length} onClick={() => downloadCsv('cdo-activity-log.csv', [['Date', 'By', 'Action', 'Participant', 'Activity', 'Details'], ...log.map((l) => [fmt(l.at?.toMillis()), l.by, l.action, name(l.uid), l.activityId ?? '', l.details ?? ''])])}>{pick({ en: 'Export (CSV)', fr: 'Exporter (CSV)' })}</Button>
      </div>
      {rows.length === 0 ? <Card className="p-8 text-center text-muted">{pick({ en: 'Nothing recorded yet.', fr: 'Rien d’enregistré pour le moment.' })}</Card> : (
        <Card className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
          <thead className="bg-raised text-left"><tr>{['Date', pick({ en: 'Action', fr: 'Action' }), pick({ en: 'Participant', fr: 'Participant' }), pick({ en: 'Activity', fr: 'Activité' }), pick({ en: 'Details', fr: 'Détails' })].map((h) => <th key={h} className="px-4 py-2">{h}</th>)}</tr></thead>
          <tbody>{rows.slice(0, 500).map((l) => (
            <tr key={l.id} className="border-t border-line"><td className="whitespace-nowrap px-4 py-2 text-muted">{fmt(l.at?.toMillis())}</td><td className={cx('px-4 py-2 font-medium')}>{l.action}</td><td className="px-4 py-2">{name(l.uid)}</td><td className="px-4 py-2 font-mono text-xs">{l.activityId}</td><td className="px-4 py-2 text-muted">{l.details}</td></tr>))}</tbody>
        </table></Card>)}
    </>
  );
}
