import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { collection, getDocs, limit, orderBy, query, type Timestamp } from 'firebase/firestore';
import { Download, FileUp, History, Loader2, RotateCcw, ShieldCheck } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { DEMO, useSession } from '../../lib/session';
import { db } from '../../lib/firebase';
import { courseLabel, courses } from '../../data/courses';
import { downloadJson, makeBackup, type Backup, type BackupScope } from '../../lib/backup';
import { buildPlan, coursesIn, readBackup, RestoreError, runRestore, scoped, type RestoreMode } from '../../lib/restore';
import { Button, Card, PageHeader, cx } from '../../components/ui';

type Bi = { en: string; fr: string };
type CohortRef = { id: string; name: string; course: string; people: number };
type Kind = BackupScope['type'];

const LABELS: Record<string, Bi> = {
  users: { en: 'Accounts (profiles and enrolments)', fr: 'Comptes (profils et inscriptions)' },
  courses: { en: 'Courses made in the course builder', fr: 'Cours créés dans l’outil de création' },
  cohorts: { en: 'Past cohorts', fr: 'Anciens groupes' },
  config: { en: 'Course settings', fr: 'Réglages des cours' },
  private: { en: 'Private document links', fr: 'Liens privés des documents' },
  bank: { en: 'Exam questions', fr: 'Questions d’examen' },
  keys: { en: 'Corrections', fr: 'Corrigés' },
  announcements: { en: 'Announcements', fr: 'Annonces' },
  events: { en: 'Calendar', fr: 'Calendrier' },
  attendance: { en: 'Attendance', fr: 'Présences' },
  access: { en: 'Access exceptions per participant', fr: 'Exceptions d’accès par participant' },
  papers: { en: 'Exam papers', fr: 'Sujets d’examen' },
  submissions: { en: 'Submissions', fr: 'Rendus' },
  grades: { en: 'Grades', fr: 'Notes' },
  allowance: { en: 'Extra attempts allowed', fr: 'Tentatives supplémentaires' },
  history: { en: 'Earlier attempts', fr: 'Tentatives précédentes' },
  attempts: { en: 'Exam answers', fr: 'Réponses aux examens' },
  results: { en: 'Exam results', fr: 'Résultats d’examen' },
  examHistory: { en: 'Earlier exam attempts', fr: 'Examens précédents' },
  certificates: { en: 'Certificates', fr: 'Certificats' },
  surveys: { en: 'Survey answers', fr: 'Réponses à l’enquête' },
  log: { en: 'Activity log', fr: 'Journal des actions' },
};
const total = (b: Backup) => Object.entries(b.counts).filter(([k]) => k !== 'chatMessages').reduce((s, [, n]) => s + n, 0);
const stamp = (at: string) => at.slice(0, 16).replace(/[T:]/g, '-');
/** The free Firebase plan accepts 20,000 writes a day. */
const MANY = 15000;

function fileName(b: Backup) {
  const s = b.scope;
  const part = !s || s.type === 'all' ? '' : s.type === 'courses' ? `-${s.courses.join('+')}` : `-cohort-${s.course}-${s.name.replace(/[^\w-]+/g, '_').slice(0, 40)}`;
  return `cdo-backup${part}-${stamp(b.at)}.json`;
}

const cohortsOf = (data: Backup['data']): CohortRef[] => Object.entries(data.cohorts ?? {}).map(([id, d]) => {
  const c = d as { name?: string; course?: string; members?: unknown[] };
  return { id, name: String(c.name ?? id), course: String(c.course ?? ''), people: c.members?.length ?? 0 };
});

function Choice({ name, checked, onChange, title, children }: { name: string; checked: boolean; onChange: () => void; title: string; children?: ReactNode }) {
  return (
    <label className={cx('flex cursor-pointer gap-3 rounded-lg border p-3 text-sm', checked ? 'border-accent bg-accent-soft' : 'border-line')}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-1 shrink-0" />
      <span className="min-w-0"><span className="font-medium">{title}</span>{children && <span className="mt-0.5 block text-muted">{children}</span>}</span>
    </label>
  );
}

/** Everything, chosen courses or one cohort. */
function ScopePicker({ name, kind, setKind, courseIds, picked, setPicked, cohorts, cohort, setCohort, allTitle, allText }: {
  name: string; kind: Kind; setKind: (k: Kind) => void; courseIds: string[]; picked: string[]; setPicked: (v: string[]) => void;
  cohorts: CohortRef[]; cohort: string; setCohort: (v: string) => void; allTitle: string; allText?: string;
}) {
  const { pick } = useI18n();
  return (
    <div className="grid gap-2">
      <Choice name={name} checked={kind === 'all'} onChange={() => setKind('all')} title={allTitle}>{allText}</Choice>
      <Choice name={name} checked={kind === 'courses'} onChange={() => setKind('courses')} title={pick({ en: 'One or more courses', fr: 'Un ou plusieurs cours' })}>{pick({ en: 'Their content, settings, participants and all the work done in them.', fr: 'Leur contenu, leurs réglages, leurs participants et tout le travail rendu.' })}</Choice>
      {kind === 'courses' && <div className="ml-7 grid gap-1.5">{courseIds.map((id) => (
        <label key={id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={picked.includes(id)} data-course-pick={id} onChange={(e) => setPicked(e.target.checked ? [...picked, id] : picked.filter((x) => x !== id))} /> {pick(courseLabel(id))}</label>))}</div>}
      <Choice name={name} checked={kind === 'cohort'} onChange={() => setKind('cohort')} title={pick({ en: 'One past cohort', fr: 'Un ancien groupe' })}>{pick({ en: 'Its participants and their work in its course. For the group you teach now, choose its course.', fr: 'Ses participants et leur travail dans son cours. Pour le groupe actuel, choisissez son cours.' })}</Choice>
      {kind === 'cohort' && (cohorts.length ? <select value={cohort} onChange={(e) => setCohort(e.target.value)} aria-label={pick({ en: 'Cohort', fr: 'Groupe' })} className="ml-7 min-w-0 rounded-lg border border-line bg-bg px-3 py-2 text-sm">
        <option value="">{pick({ en: 'Choose a cohort…', fr: 'Choisissez un groupe…' })}</option>
        {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name} · {pick(courseLabel(c.course))} · {c.people}</option>)}
      </select> : <p className="ml-7 text-sm text-muted">{pick({ en: 'There is no past cohort yet.', fr: 'Aucun ancien groupe pour le moment.' })}</p>)}
    </div>
  );
}

const scopeOf = (kind: Kind, picked: string[], cohort: string, list: CohortRef[]): BackupScope | null => {
  if (kind === 'all') return { type: 'all' };
  if (kind === 'courses') return picked.length ? { type: 'courses', courses: picked } : null;
  const c = list.find((x) => x.id === cohort);
  return c ? { type: 'cohort', id: c.id, name: c.name, course: c.course } : null;
};

function BackupPart() {
  const { pick } = useI18n();
  const { uid } = useSession();
  const [kind, setKind] = useState<Kind>('all');
  const [picked, setPicked] = useState<string[]>([]);
  const [cohort, setCohort] = useState('');
  const [cohorts, setCohorts] = useState<CohortRef[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  useEffect(() => { if (!DEMO) void getDocs(collection(db, 'cohorts')).then((s) => setCohorts(cohortsOf({ cohorts: Object.fromEntries(s.docs.map((d) => [d.id, d.data()])) }))).catch(() => undefined); }, []);
  const scope = scopeOf(kind, picked, cohort, cohorts);
  const go = async () => {
    if (!uid || !scope) return;
    setMsg(null); setBusy(true);
    try {
      const b = scoped(await makeBackup(uid), scope);
      downloadJson(fileName(b), b);
      const n = b.counts, bad = b.skipped.length > 0;
      setMsg({ ok: !bad, t: pick({ en: `Backup saved: ${total(b)} records (${n.users ?? 0} accounts, ${n.submissions ?? 0} submissions, ${n.grades ?? 0} grades, ${n.results ?? 0} exam results).${bad ? ` Not complete, could not read: ${b.skipped.join(', ')}. Try again.` : ''}`, fr: `Sauvegarde enregistrée : ${total(b)} enregistrements (${n.users ?? 0} comptes, ${n.submissions ?? 0} rendus, ${n.grades ?? 0} notes, ${n.results ?? 0} résultats d’examen).${bad ? ` Incomplète, lecture impossible : ${b.skipped.join(', ')}. Réessayez.` : ''}` }) });
    } catch (e) { setMsg({ ok: false, t: String((e as { code?: string }).code ?? e) }); }
    setBusy(false);
  };
  return (
    <Card className="p-5" data-backup-card>
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Download size={18} /> {pick({ en: 'Make a backup', fr: 'Faire une sauvegarde' })}</h2>
      <p className="mt-1 text-sm text-muted">{pick({ en: 'Downloads one file to this computer. Nothing changes on the platform. Keep the file in a safe place: it contains personal data and the answer keys. Passwords and private messages between participants are never in it.', fr: 'Télécharge un fichier sur cet ordinateur. Rien ne change sur la plateforme. Gardez-le en lieu sûr : il contient des données personnelles et les corrigés. Les mots de passe et les messages privés entre participants n’y sont jamais.' })}</p>
      <div className="mt-4"><ScopePicker name="bk" kind={kind} setKind={setKind} courseIds={courses.map((c) => c.id)} picked={picked} setPicked={setPicked} cohorts={cohorts} cohort={cohort} setCohort={setCohort}
        allTitle={pick({ en: 'Everything', fr: 'Tout' })} allText={pick({ en: 'All courses, accounts, settings, work, exams, certificates and your conversations.', fr: 'Tous les cours, comptes, réglages, travaux, examens, certificats et vos conversations.' })} /></div>
      <Button className="mt-4" onClick={() => void go()} disabled={busy || !scope || DEMO} data-backup-go>{busy ? <><Loader2 size={16} className="animate-spin" /> {pick({ en: 'Reading…', fr: 'Lecture…' })}</> : <><Download size={16} /> {pick({ en: 'Download the backup', fr: 'Télécharger la sauvegarde' })}</>}</Button>
      {msg && <p role="status" className={cx('mt-3 text-sm', msg.ok ? 'text-ok' : 'text-red-600')} data-backup-msg>{msg.t}</p>}
    </Card>
  );
}

function RestorePart({ onDone }: { onDone: () => void }) {
  const { pick, lang } = useI18n();
  const { uid } = useSession();
  const [file, setFile] = useState<{ name: string; b: Backup } | null>(null);
  const [kind, setKind] = useState<Kind>('all');
  const [picked, setPicked] = useState<string[]>([]);
  const [cohort, setCohort] = useState('');
  const [mode, setMode] = useState<RestoreMode>('missing');
  const [withMissing, setWithMissing] = useState(false);
  const [now, setNow] = useState<Backup | null>(null);
  const [pw, setPw] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const WORD = pick({ en: 'RESTORE', fr: 'RESTAURER' });
  const field = 'mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 font-normal';
  const date = (at: string) => { const d = new Date(at); return Number.isNaN(d.getTime()) ? '?' : d.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'long', timeStyle: 'short' }); };

  const load = async (f?: File) => {
    setFile(null); setNow(null); setMsg(null); setKind('all'); setPicked([]); setCohort(''); setMode('missing'); setWithMissing(false); setPw(''); setWord('');
    if (!f) return;
    try { setFile({ name: f.name, b: readBackup(await f.text()) }); }
    catch { setMsg({ ok: false, t: pick({ en: 'This is not a backup file of this platform. Choose a file downloaded here (cdo-backup-….json) or from Cohorts and reset (cohort-….json).', fr: 'Ce n’est pas un fichier de sauvegarde de cette plateforme. Choisissez un fichier téléchargé ici (cdo-backup-….json) ou depuis Promotions et réinitialisation (cohort-….json).' }) }); }
  };
  const cohorts = useMemo(() => (file ? cohortsOf(file.b.data) : []), [file]);
  const fileCourses = useMemo(() => { if (!file) return []; const s = coursesIn(file.b); return file.b.scope?.type === 'courses' ? s.filter((c) => (file.b.scope as { courses: string[] }).courses.includes(c)) : s; }, [file]);
  // "Everything in the file" keeps the limits of the file itself (a course file touches only its courses).
  const scope = file ? (kind === 'all' ? file.b.scope ?? { type: 'all' as const } : scopeOf(kind, picked, cohort, cohorts)) : null;
  const key = JSON.stringify(scope);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const plan = useMemo(() => (file && now && scope ? buildPlan(file.b, now, { mode, scope, withMissing }) : null), [file, now, key, mode, withMissing]);

  const preview = async () => {
    if (!uid) return;
    setBusy('preview'); setMsg(null);
    try {
      const n = await makeBackup(uid);
      if (n.skipped.length) throw new Error(n.skipped.join(', '));
      setNow(n);
    } catch (e) { setMsg({ ok: false, t: `${pick({ en: 'The platform could not be read, so nothing can be compared. Check the connection and try again.', fr: 'La plateforme n’a pas pu être lue, la comparaison est impossible. Vérifiez la connexion et réessayez.' })} (${String((e as { code?: string }).code ?? (e as Error).message)})` }); }
    setBusy('');
  };
  const run = async () => {
    if (!file || !scope || !plan) return;
    setMsg(null); setBusy(pick({ en: 'Checking the password…', fr: 'Vérification du mot de passe…' }));
    try {
      const r = await runRestore(file.b, file.name, { mode, scope, withMissing }, pw, (b) => downloadJson(`before-restore-${stamp(b.at)}.json`, b),
        (s) => setBusy(s.step === 'copy' ? pick({ en: 'Saving a copy of the platform as it is now…', fr: 'Copie de la plateforme dans son état actuel…' }) : pick({ en: `Restoring ${s.done} of ${s.total}…`, fr: `Restauration ${s.done} sur ${s.total}…` })));
      setMsg({ ok: true, t: r.written ? pick({ en: `Done: ${r.written} records restored. A copy of the platform before the restore was downloaded (before-restore-….json): keep it until you have checked the result. Reload the page to see everything.`, fr: `Terminé : ${r.written} enregistrements restaurés. Une copie de la plateforme avant la restauration a été téléchargée (before-restore-….json) : gardez-la jusqu’à ce que vous ayez vérifié le résultat. Rechargez la page pour tout voir.` }) : pick({ en: 'Nothing to restore: the platform already has everything.', fr: 'Rien à restaurer : la plateforme a déjà tout.' }) });
      setFile(null); setNow(null); onDone();
    } catch (e) {
      const x = e instanceof RestoreError ? e : new RestoreError('write', 0, 0, String(e));
      const why = x.code ? ` (${x.code})` : '';
      setMsg({ ok: false, t: x.step === 'password'
        ? (/too-many/.test(x.code) ? pick({ en: 'Too many attempts. Wait a few minutes. Nothing was changed.', fr: 'Trop d’essais. Attendez quelques minutes. Rien n’a été modifié.' }) : /network/.test(x.code) ? pick({ en: 'No connection. Nothing was changed.', fr: 'Pas de connexion. Rien n’a été modifié.' }) : pick({ en: 'Wrong password. Nothing was changed.', fr: 'Mot de passe incorrect. Rien n’a été modifié.' }))
        : x.step === 'copy' ? pick({ en: 'The copy of the platform could not be made, so the restore did not start. Nothing was changed.', fr: 'La copie de la plateforme n’a pas pu être faite, la restauration n’a donc pas commencé. Rien n’a été modifié.' }) + why
          : x.step === 'rules' ? pick({ en: 'The database refused the restore. Publish the latest firestore.rules in the Firebase console, then try again. Nothing was changed.', fr: 'La base a refusé la restauration. Publiez le dernier firestore.rules dans la console Firebase, puis réessayez. Rien n’a été modifié.' }) + why
            : pick({ en: `Stopped after ${x.written} of ${x.total} records. Run the same restore again: it continues with what is left. If the daily limit of the free plan is reached, continue tomorrow.`, fr: `Arrêté après ${x.written} enregistrements sur ${x.total}. Relancez la même restauration : elle continue avec ce qui reste. Si la limite quotidienne de l’offre gratuite est atteinte, continuez demain.` }) + why });
      if (x.step === 'write') { setNow(null); onDone(); }
    }
    setPw(''); setWord(''); setBusy('');
  };

  return (
    <Card className="p-5" data-restore-card>
      <h2 className="flex items-center gap-2 text-lg font-semibold"><RotateCcw size={18} /> {pick({ en: 'Restore a backup', fr: 'Restaurer une sauvegarde' })}</h2>
      <p className="mt-1 text-sm text-muted">{pick({ en: 'Choose a file: you first see what would change, and nothing is written until you confirm with your password. A restore never deletes anything: what was added after the backup stays.', fr: 'Choisissez un fichier : vous voyez d’abord ce qui changerait, et rien n’est écrit avant votre confirmation par mot de passe. Une restauration ne supprime jamais rien : ce qui a été ajouté après la sauvegarde reste.' })}</p>
      <label className={cx('mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-medium hover:border-accent', (!!busy || DEMO) && 'pointer-events-none opacity-60')}>
        <FileUp size={16} /> {pick({ en: 'Choose a backup file', fr: 'Choisir un fichier de sauvegarde' })}
        <input type="file" accept=".json,application/json" className="sr-only" data-restore-file disabled={!!busy || DEMO} onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} />
      </label>

      {file && <div className="mt-4 grid gap-5">
        <div className="rounded-lg bg-raised p-3 text-sm" data-restore-info>
          <div className="break-all font-medium">{file.name}</div>
          <div className="text-muted">{pick({ en: 'Made on', fr: 'Faite le' })} {date(file.b.at)} · {total(file.b)} {pick({ en: 'records', fr: 'enregistrements' })} · {file.b.scope?.type === 'courses' ? file.b.scope.courses.map((c) => pick(courseLabel(c))).join(', ') : file.b.scope?.type === 'cohort' ? `${file.b.scope.name} (${pick(courseLabel(file.b.scope.course))})` : pick({ en: 'everything', fr: 'tout' })}</div>
          {file.b.version === 1 && file.b.scope?.type === 'all' && <p className="mt-1 text-warn">{pick({ en: 'Older file: it does not contain the courses made in the course builder (for example Network Security), nor past cohorts. Their participants’ work is in it.', fr: 'Fichier ancien : il ne contient ni les cours créés dans l’outil de création (par exemple Network Security), ni les anciens groupes. Le travail des participants y est.' })}</p>}
        </div>
        {file.b.scope?.type !== 'cohort' && <div><h3 className="mb-2 font-semibold">1. {pick({ en: 'What to restore', fr: 'Que restaurer' })}</h3>
          <ScopePicker name="rs" kind={kind} setKind={setKind} courseIds={fileCourses} picked={picked} setPicked={setPicked} cohorts={cohorts} cohort={cohort} setCohort={setCohort} allTitle={pick({ en: 'Everything in the file', fr: 'Tout le fichier' })} /></div>}
        <div><h3 className="mb-2 font-semibold">2. {pick({ en: 'How', fr: 'Comment' })}</h3>
          <div className="grid gap-2">
            <Choice name="mode" checked={mode === 'missing'} onChange={() => setMode('missing')} title={pick({ en: 'Add only what is missing (safe)', fr: 'Ajouter seulement ce qui manque (sûr)' })}>{pick({ en: 'Puts back what was deleted. Everything that exists now stays exactly as it is.', fr: 'Remet ce qui a été supprimé. Tout ce qui existe reste exactement tel quel.' })}</Choice>
            <Choice name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} title={pick({ en: 'Replace with the backup', fr: 'Remplacer par la sauvegarde' })}>{pick({ en: 'Also takes back the older version of everything that changed since: answers, grades, settings, enrolments. Newer changes to those records are lost.', fr: 'Reprend aussi l’ancienne version de tout ce qui a changé depuis : réponses, notes, réglages, inscriptions. Les changements plus récents de ces éléments sont perdus.' })}</Choice>
          </div></div>
        {!now && <div><Button onClick={() => void preview()} disabled={!!busy || !scope} data-restore-preview>{busy === 'preview' ? <><Loader2 size={16} className="animate-spin" /> {pick({ en: 'Comparing…', fr: 'Comparaison…' })}</> : pick({ en: 'Show what would change', fr: 'Voir ce qui changerait' })}</Button></div>}
        {plan && <div data-restore-plan><h3 className="mb-2 font-semibold">3. {pick({ en: 'What would change', fr: 'Ce qui changerait' })}</h3>
          {plan.rows.length > 0 && <div className="overflow-x-auto rounded-lg border border-line"><table className="w-full text-sm">
            <thead className="bg-raised text-left"><tr><th className="px-3 py-2">{pick({ en: 'Records', fr: 'Éléments' })}</th><th className="px-2 py-2 text-right">{pick({ en: 'Added', fr: 'Ajoutés' })}</th><th className="px-2 py-2 text-right">{pick({ en: 'Replaced', fr: 'Remplacés' })}</th><th className="px-3 py-2 text-right">{pick({ en: 'Not touched', fr: 'Inchangés' })}</th></tr></thead>
            <tbody>{plan.rows.map((r) => <tr key={r.coll} className="border-t border-line" data-row={r.coll}><td className="px-3 py-1.5">{LABELS[r.coll] ? pick(LABELS[r.coll]) : r.coll}</td><td className={cx('px-2 py-1.5 text-right', r.add ? 'font-semibold text-ok' : 'text-muted')}>{r.add}</td><td className={cx('px-2 py-1.5 text-right', r.replace ? 'font-semibold text-warn' : 'text-muted')}>{r.replace}</td><td className="px-3 py-1.5 text-right text-muted">{r.same + r.kept}</td></tr>)}</tbody>
          </table></div>}
          {plan.moved.length > 0 && <p className="mt-3 text-sm" data-restore-moved>{pick({ en: 'Registered again since the backup, so their old work goes to their new account: ', fr: 'Réinscrits depuis la sauvegarde, leur ancien travail va sur leur nouveau compte : ' })}{plan.moved.map((m) => m.name).join(', ')}.</p>}
          {plan.missing.length > 0 && <div className="mt-3 rounded-lg border border-warn/40 p-3 text-sm" data-restore-missing>
            <div className="font-medium">{pick({ en: `${plan.missing.length} person(s) in the file no longer have an account here`, fr: `${plan.missing.length} personne(s) du fichier n’ont plus de compte ici` })}</div>
            <div className="mt-0.5 break-words text-muted">{plan.missing.slice(0, 12).map((m) => m.name).join(', ')}{plan.missing.length > 12 ? '…' : ''}</div>
            <label className="mt-2 flex gap-2"><input type="checkbox" className="mt-1 shrink-0" checked={withMissing} onChange={(e) => setWithMissing(e.target.checked)} data-restore-withmissing /><span>{pick({ en: 'Also put back their profile and their work. Leave this off for people deleted at their own request. Someone deleted permanently cannot sign in again with the old account: they register again with the same email, you approve them, and the next restore gives them their work.', fr: 'Remettre aussi leur profil et leur travail. Laissez décoché pour les personnes supprimées à leur demande. Une personne supprimée définitivement ne peut plus se connecter avec l’ancien compte : elle se réinscrit avec la même adresse, vous la validez, et la prochaine restauration lui rend son travail.' })}</span></label>
          </div>}
          <p className="mt-3 text-sm text-muted">{pick({ en: 'Never restored: conversations, notifications and your own account. A past cohort comes back to the list on Cohorts and reset, where Restore enrols its participants again.', fr: 'Jamais restaurés : les conversations, les notifications et votre propre compte. Un ancien groupe revient dans la liste de Promotions et réinitialisation, où Restaurer réinscrit ses participants.' })}</p>
          {plan.writes.length > MANY && <p className="mt-2 text-sm text-warn">{pick({ en: 'This is a very large restore. The free plan accepts 20,000 writes a day: if it stops, run it again tomorrow and it continues.', fr: 'Restauration très volumineuse. L’offre gratuite accepte 20 000 écritures par jour : si elle s’arrête, relancez-la demain, elle continuera.' })}</p>}
          {plan.writes.length === 0 ? <p className="mt-3 font-medium text-ok" data-restore-nothing>{pick({ en: 'Nothing to restore with these choices.', fr: 'Rien à restaurer avec ces choix.' })}</p> : (
            <form className="mt-5" onSubmit={(e) => { e.preventDefault(); void run(); }}>
              <h3 className="flex items-center gap-2 font-semibold"><ShieldCheck size={17} /> 4. {pick({ en: 'Confirm', fr: 'Confirmer' })}</h3>
              <p className="mt-1 text-sm text-muted">{pick({ en: 'A full copy of the platform as it is now is downloaded first, so you can go back.', fr: 'Une copie complète de la plateforme actuelle est d’abord téléchargée, pour pouvoir revenir en arrière.' })}</p>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <label className="font-medium">{pick({ en: 'Your password', fr: 'Votre mot de passe' })}<input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={field} data-restore-pw /></label>
                <label className="font-medium">{pick({ en: `Type ${WORD}`, fr: `Tapez ${WORD}` })}<input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" autoCapitalize="characters" className={field} data-restore-word /></label>
              </div>
              <Button type="submit" className="mt-4" disabled={!!busy || !pw || word.trim() !== WORD} data-restore-go>{busy ? <><Loader2 size={16} className="animate-spin" /> {busy}</> : <><RotateCcw size={16} /> {pick({ en: `Restore ${plan.writes.length} record${plan.writes.length > 1 ? 's' : ''}`, fr: `Restaurer ${plan.writes.length} enregistrement${plan.writes.length > 1 ? 's' : ''}` })}</>}</Button>
            </form>)}
        </div>}
      </div>}
      {msg && <p role="status" className={cx('mt-4 rounded-lg px-4 py-3 text-sm', msg.ok ? 'bg-ok-soft text-ok' : 'bg-red-500/10 text-red-700 dark:text-red-300')} data-restore-msg={msg.ok ? 'ok' : 'error'}>{msg.t}</p>}
    </Card>
  );
}

type Past = { id: string; at?: Timestamp; file: string; mode: RestoreMode; written: number; total: number; state: string };
function PastRestores({ tick }: { tick: number }) {
  const { pick, lang } = useI18n();
  const [list, setList] = useState<Past[]>([]);
  useEffect(() => { if (!DEMO) void getDocs(query(collection(db, 'restores'), orderBy('at', 'desc'), limit(10))).then((s) => setList(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Past, 'id'>) })))).catch(() => undefined); }, [tick]);
  if (!list.length) return null;
  return (
    <Card className="p-5" data-past-restores>
      <h2 className="flex items-center gap-2 text-lg font-semibold"><History size={18} /> {pick({ en: 'Last restores', fr: 'Dernières restaurations' })}</h2>
      <ul className="mt-2 divide-y divide-line text-sm">{list.map((r) => <li key={r.id} className="py-2"><div className="break-all font-medium">{r.file}</div><div className="text-muted">{r.at?.toDate().toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })} · {r.mode === 'replace' ? pick({ en: 'replace', fr: 'remplacer' }) : pick({ en: 'add what is missing', fr: 'ajouter ce qui manque' })} · {r.state === 'done' ? pick({ en: `${r.written} records`, fr: `${r.written} enregistrements` }) : pick({ en: `not finished (${r.written} of ${r.total})`, fr: `non terminée (${r.written} sur ${r.total})` })}</div></li>)}</ul>
    </Card>
  );
}

export function AdminBackup() {
  const { t } = useI18n();
  const [tick, setTick] = useState(0);
  return (
    <>
      <PageHeader title={t('navAdminBackup')} />
      <div className="grid max-w-read gap-5"><BackupPart /><RestorePart onDone={() => setTick((n) => n + 1)} /><PastRestores tick={tick} /></div>
    </>
  );
}
