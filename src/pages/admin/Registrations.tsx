import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where, type Timestamp } from 'firebase/firestore';
import { Archive, Check, KeyRound, Loader2, Pencil, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { courses, COURSE_SHORT, enrolledCourses } from '../../data/courses';
import { deleteForever, updateMember, useDeletions } from '../../lib/data';
import { auth, db, PROFESSOR_EMAIL } from '../../lib/firebase';
import { useI18n } from '../../lib/i18n';
import { authMessage, type AccountStatus } from '../../lib/auth';
import { DEMO } from '../../lib/session';
import { Button, Card, PageHeader, cx } from '../../components/ui';

// Real registrations from Firestore (users collection). Only the professor can read and change them (see firestore.rules).
interface Row { id: string; name: string; organisation: string; email: string; status: AccountStatus; createdAt?: Timestamp; decidedAt?: Timestamp; courses?: string[]; wanted?: string[] }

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

  const [pick2, setPick2] = useState<Record<string, string[]>>({});
  const [editing, setEditing] = useState('');
  const chosen = (r: Row) => pick2[r.id] ?? r.courses ?? (r.wanted?.length ? r.wanted.filter((x) => courses.some((c) => c.id === x)) : ['cdo-5day']);
  const decide = async (id: string, status: AccountStatus, withCourses?: string[]) => {
    setBusy(id);
    try {
      if (withCourses) await updateMember(id, { status, courses: withCourses, ...(rows?.find((r) => r.id === id)?.wanted ? { wanted: [] } : {}) }, `approved, courses ${withCourses.join(' + ')}`);
      else await updateDoc(doc(db, 'users', id), { status, decidedAt: serverTimestamp() });
    } catch (e) { setErr(authMessage((e as { code?: string }).code ?? String(e), lang)); }
    setBusy('');
  };
  const queued = useDeletions(!DEMO);
  const remove = async (r: Row) => {
    const typed = window.prompt(pick({ en: `Delete ${r.name} (${r.email}) permanently?\n\nTheir sign-in account and ALL their data (answers, grades, exams, certificates, messages, attendance) will be erased. This cannot be undone. Export first if you need a record.\n\nType DELETE to confirm.`, fr: `Supprimer définitivement ${r.name} (${r.email}) ?\n\nSon compte de connexion et TOUTES ses données (réponses, notes, examens, certificats, messages, présences) seront effacés. C’est irréversible. Exportez d’abord si vous avez besoin d’une trace.\n\nTapez DELETE pour confirmer.` }));
    if (typed?.trim().toUpperCase() !== 'DELETE') return;
    setBusy(r.id);
    try { await deleteForever(r.id); } catch (e) { setErr(authMessage((e as { code?: string }).code ?? String(e), lang)); }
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
      {queued > 0 && <p role="status" className="mb-4 max-w-read rounded-lg border border-line bg-raised/50 px-4 py-2 text-sm" data-deletions>{pick({ en: `${queued} account${queued > 1 ? 's are' : ' is'} being deleted: access has already ended; the sign-in account and the remaining data are erased by the server task within about 15 minutes.`, fr: `${queued} compte${queued > 1 ? 's sont' : ' est'} en cours de suppression : l’accès est déjà coupé ; le compte de connexion et les données restantes sont effacés par la tâche serveur sous 15 minutes environ.` })}</p>}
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
              {r.status === 'approved' && <div className="mt-1 flex flex-wrap gap-1">{enrolledCourses(r.courses).map((c) => c.id).map((c) => <span key={c} className="rounded-full bg-accent-soft px-2 text-xs font-semibold text-accent">{pick(COURSE_SHORT[c] ?? { en: c })}</span>)}</div>}
              {r.status === 'pending' && !!r.wanted?.length && <div className="mt-1 text-xs text-muted" data-asked>{pick({ en: 'Asked for:', fr: 'A demandé :' })} {r.wanted.map((c) => pick(COURSE_SHORT[c] ?? { en: c })).join(', ')}</div>}
              {r.status === 'pending' && <CoursePicker value={chosen(r)} onChange={(v) => setPick2({ ...pick2, [r.id]: v })} />}
            </div>
            {busy === r.id ? <Loader2 size={18} className="animate-spin text-muted" /> : <div className="flex flex-wrap gap-2">
              {r.status !== 'approved' && <Button className="py-1.5" disabled={chosen(r).length === 0} onClick={() => decide(r.id, 'approved', chosen(r))}><Check size={16} /> {pick({ en: 'Approve', fr: 'Valider' })}</Button>}
              {r.status === 'approved' && <Button variant="secondary" className="py-1.5" onClick={() => setEditing(editing === r.id ? '' : r.id)} aria-expanded={editing === r.id}><Pencil size={15} /> {pick({ en: 'Edit', fr: 'Modifier' })}</Button>}
              {r.status === 'approved' && <Button variant="secondary" className="py-1.5" data-to-past={r.id} onClick={() => { if (window.confirm(pick({ en: `Move ${r.name} to Past cohorts? They can no longer open the course, and keep their certificate and records. Approve them again to bring them back.`, fr: `Déplacer ${r.name} vers les anciens groupes ? Cette personne ne pourra plus ouvrir le cours et garde son certificat et ses données. Validez-la à nouveau pour la faire revenir.` }))) void decide(r.id, 'archived'); }}><Archive size={15} /> {pick({ en: 'Move to past cohorts', fr: 'Déplacer vers les anciens groupes' })}</Button>}
              {r.status !== 'rejected' && <Button variant="secondary" className="py-1.5" onClick={() => decide(r.id, 'rejected')}><X size={16} /> {r.status === 'approved' ? pick({ en: 'Remove access', fr: 'Retirer l’accès' }) : pick({ en: 'Reject', fr: 'Refuser' })}</Button>}
              {r.status !== 'pending' && <Button variant="ghost" className="py-1.5" onClick={() => decide(r.id, 'pending')}><RotateCcw size={15} /> {pick({ en: 'Back to waiting', fr: 'Remettre en attente' })}</Button>}
              <Button variant="ghost" className="py-1.5 text-red-600" onClick={() => void remove(r)} data-delete-forever><Trash2 size={15} /> {pick({ en: 'Delete permanently', fr: 'Supprimer définitivement' })}</Button>
            </div>}
            {editing === r.id && <div className="w-full"><MemberEditor m={r} onDone={() => setEditing('')} /></div>}
          </li>))}</ul></Card>
      )}
    </>
  );
}

/** Tick the course(s) a participant is enrolled in. */
export function CoursePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { pick } = useI18n();
  return (
    <fieldset className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <legend className="sr-only">{pick({ en: 'Enrolled in', fr: 'Inscrit à' })}</legend>
      <span className="text-xs font-semibold text-muted">{pick({ en: 'Enrol in:', fr: 'Inscrire à :' })}</span>
      {courses.map((c) => (
        <label key={c.id} className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" className="accent-[rgb(var(--accent))]" checked={value.includes(c.id)} onChange={(e) => onChange(e.target.checked ? [...value, c.id] : value.filter((x) => x !== c.id))} />
          {pick(COURSE_SHORT[c.id] ?? c.title)}
        </label>))}
      {value.length === 0 && <span className="text-xs text-red-600">{pick({ en: 'Choose at least one course.', fr: 'Choisissez au moins un cours.' })}</span>}
    </fieldset>);
}

/** Professor: correct a participant's name, organisation and courses, or send them a password reset link. */
export function MemberEditor({ m, onDone }: { m: { id: string; name: string; organisation: string; email: string; courses?: string[] }; onDone?: () => void }) {
  const { pick, lang } = useI18n();
  const [name, setName] = useState(m.name);
  const [org, setOrg] = useState(m.organisation ?? '');
  const [cs, setCs] = useState<string[]>(enrolledCourses(m.courses).map((c) => c.id));
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const err = (e: unknown) => setMsg({ ok: false, t: authMessage((e as { code?: string }).code ?? String(e), lang) });
  const save = async () => {
    if (name.trim().length < 2 || cs.length === 0) { setMsg({ ok: false, t: pick({ en: 'A name (2 characters or more) and at least one course are needed.', fr: 'Un nom (2 caractères au moins) et au moins un cours sont nécessaires.' }) }); return; }
    try { await updateMember(m.id, { name: name.trim(), organisation: org.trim(), courses: cs }, `profile edited (courses ${cs.join(' + ')})`, { courses: m.courses }); setMsg({ ok: true, t: pick({ en: 'Saved.', fr: 'Enregistré.' }) }); } catch (e) { err(e); }
  };
  const reset = async () => {
    if (!window.confirm(pick({ en: `Send a password reset link to ${m.email}?`, fr: `Envoyer un lien de réinitialisation du mot de passe à ${m.email} ?` }))) return;
    try { await sendPasswordResetEmail(auth, m.email); setMsg({ ok: true, t: pick({ en: `Link sent to ${m.email}. They choose the new password themselves.`, fr: `Lien envoyé à ${m.email}. La personne choisit elle-même le nouveau mot de passe.` }) }); } catch (e) { err(e); }
  };
  return (
    <div className="mt-3 rounded-xl border border-line bg-raised/40 p-4 text-sm" data-member-editor>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="font-medium">{pick({ en: 'Full name', fr: 'Nom complet' })}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 font-normal" /></label>
        <label className="font-medium">{pick({ en: 'Organisation', fr: 'Organisation' })}<input value={org} onChange={(e) => setOrg(e.target.value)} maxLength={120} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 font-normal" /></label>
      </div>
      <CoursePicker value={cs} onChange={setCs} />
      <p className="mt-2 text-xs text-muted">{pick({ en: `Sign-in email: ${m.email} (it cannot be changed here).`, fr: `E-mail de connexion : ${m.email} (il ne peut pas être modifié ici).` })}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button className="py-1.5" onClick={() => void save()}>{pick({ en: 'Save', fr: 'Enregistrer' })}</Button>
        <Button variant="secondary" className="py-1.5" onClick={() => void reset()}><KeyRound size={15} /> {pick({ en: 'Send a password reset link', fr: 'Envoyer un lien de nouveau mot de passe' })}</Button>
        {onDone && <Button variant="ghost" className="py-1.5" onClick={onDone}>{pick({ en: 'Close', fr: 'Fermer' })}</Button>}
      </div>
      <p className="mt-2 text-xs text-muted">{pick({ en: 'For security, nobody (not even you) can see or type a participant’s password. The link lets them choose a new one.', fr: 'Par sécurité, personne (pas même vous) ne peut voir ou saisir le mot de passe d’un participant. Le lien lui permet d’en choisir un nouveau.' })}</p>
      {msg && <p role="status" className={cx('mt-2', msg.ok ? 'text-ok' : 'text-red-600')}>{msg.t}</p>}
    </div>);
}
