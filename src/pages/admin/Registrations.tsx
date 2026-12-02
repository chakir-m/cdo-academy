import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where, type Timestamp } from 'firebase/firestore';
import { Check, Loader2, RotateCcw, Search, X } from 'lucide-react';
import { db, PROFESSOR_EMAIL } from '../../lib/firebase';
import { useI18n } from '../../lib/i18n';
import { authMessage, type AccountStatus } from '../../lib/auth';
import { DEMO } from '../../lib/session';
import { Button, Card, PageHeader, cx } from '../../components/ui';

// Real registrations from Firestore (users collection). Only the professor can read and change them (see firestore.rules).
interface Row { id: string; name: string; organisation: string; email: string; status: AccountStatus; createdAt?: Timestamp; decidedAt?: Timestamp }

/** Number of registrations waiting for approval, for the menu badge. */
export function usePendingCount(enabled: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled || DEMO) return;
    return onSnapshot(query(collection(db, 'users'), where('status', '==', 'pending')), (s) => setN(s.docs.filter((d) => String(d.get('email')).toLowerCase() !== PROFESSOR_EMAIL).length), () => setN(0));
  }, [enabled]);
  return n;
}

const TABS: { id: AccountStatus; en: string; fr: string }[] = [
  { id: 'pending', en: 'Waiting for approval', fr: 'En attente de validation' },
  { id: 'approved', en: 'Approved', fr: 'Validés' },
  { id: 'rejected', en: 'Rejected', fr: 'Refusés' },
  { id: 'archived', en: 'Past cohorts', fr: 'Anciens groupes' },
];

export function AdminRegistrations() {
  const { pick, lang } = useI18n();
  const [rows, setRows] = useState<Row[] | null>(DEMO ? [] : null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<AccountStatus>('pending');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    if (DEMO) return;
    return onSnapshot(query(collection(db, 'users'), orderBy('createdAt', 'desc')),
      (s) => { setRows(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Row, 'id'>) }))); setErr(''); },
      (e) => setErr(authMessage(e.code, lang)));
  }, [lang]);

  const decide = async (id: string, status: AccountStatus) => {
    setBusy(id);
    try { await updateDoc(doc(db, 'users', id), { status, decidedAt: serverTimestamp() }); } catch (e) { setErr(authMessage((e as { code?: string }).code ?? String(e), lang)); }
    setBusy('');
  };
  const fmt = (t?: Timestamp) => (t ? t.toDate().toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '');
  const all = (rows ?? []).filter((r) => r.email?.toLowerCase() !== PROFESSOR_EMAIL); // your own account is not a participant
  const shown = all.filter((r) => r.status === tab && (r.name + ' ' + r.email + ' ' + r.organisation).toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title={pick({ en: 'Registrations', fr: 'Inscriptions' })}>
        {pick({ en: 'Every new account waits here until you approve it. Approved participants get access at once; rejected ones see a message with your contact details.', fr: 'Chaque nouveau compte attend ici jusqu’à votre validation. Les participants validés ont accès immédiatement ; les refusés voient un message avec vos coordonnées.' })}
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap rounded-lg border border-line bg-surface p-0.5 text-sm" role="tablist">
          {TABS.map((x) => {
            const n = all.filter((r) => r.status === x.id).length;
            return (
              <button key={x.id} role="tab" aria-selected={tab === x.id} onClick={() => setTab(x.id)} className={cx('flex items-center gap-2 rounded-md px-3 py-1.5', tab === x.id ? 'bg-brand font-semibold text-white' : 'text-muted hover:text-ink')}>
                {pick(x)} <span className={cx('rounded-full px-1.5 text-xs tabular-nums', tab === x.id ? 'bg-white/25' : 'bg-raised')}>{n}</span>
              </button>);
          })}
        </div>
        <label className="relative ml-auto w-full max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick({ en: 'Search name, email, organisation', fr: 'Chercher nom, e-mail, organisation' })} className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-sm" /></label>
      </div>
      {err && <Card className="mb-4 p-4 text-sm text-red-700 dark:text-red-300" ><span role="alert">{err}</span></Card>}
      {rows === null && !err && <Card className="grid place-items-center p-8 text-muted"><Loader2 className="animate-spin" aria-label="Loading" /></Card>}
      {rows !== null && shown.length === 0 && <Card className="p-8 text-center text-muted">{pick({ en: 'Nothing here.', fr: 'Rien ici.' })}</Card>}
      {shown.length > 0 && (
        <Card className="overflow-hidden"><ul className="divide-y divide-line">{shown.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-pink-500 text-xs font-bold text-white">{r.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>
            <div className="min-w-[12rem] flex-1">
              <div className="font-semibold">{r.name}{r.organisation && <span className="font-normal text-muted"> · {r.organisation}</span>}</div>
              <div className="text-sm text-muted">{r.email} · {pick({ en: 'registered', fr: 'inscrit le' })} {fmt(r.createdAt)}</div>
            </div>
            {busy === r.id ? <Loader2 size={18} className="animate-spin text-muted" /> : <div className="flex flex-wrap gap-2">
              {r.status !== 'approved' && <Button className="py-1.5" onClick={() => decide(r.id, 'approved')}><Check size={16} /> {pick({ en: 'Approve', fr: 'Valider' })}</Button>}
              {r.status !== 'rejected' && <Button variant="secondary" className="py-1.5" onClick={() => decide(r.id, 'rejected')}><X size={16} /> {r.status === 'approved' ? pick({ en: 'Remove access', fr: 'Retirer l’accès' }) : pick({ en: 'Reject', fr: 'Refuser' })}</Button>}
              {r.status !== 'pending' && <Button variant="ghost" className="py-1.5" onClick={() => decide(r.id, 'pending')}><RotateCcw size={15} /> {pick({ en: 'Back to waiting', fr: 'Remettre en attente' })}</Button>}
            </div>}
          </li>))}</ul></Card>
      )}
    </>
  );
}
