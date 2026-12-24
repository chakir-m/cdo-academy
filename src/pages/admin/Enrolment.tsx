import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Loader2, Search, UserMinus, UserPlus, X } from 'lucide-react';
import { courseLabel, courseById, courses, enrolledCourses, spaceOf } from '../../data/courses';
import { setJoinable, updateMember, useDoc, useMembers, type Member } from '../../lib/data';
import { useCatalog } from '../../lib/catalog';
import { useCourse } from '../../lib/course';
import { useI18n } from '../../lib/i18n';
import { DEMO } from '../../lib/session';
import { Button, Card, Chip, PageHeader, cx } from '../../components/ui';

// Enrolment of the course chosen in the Course list: who follows it, requests to join it, and adding or removing
// approved participants. Enrolment is users/{uid}.courses; requests are users/{uid}.wanted (asked by the participant).
// No course list on an account = the CDO courses (accounts approved before enrolment existed): the first change
// writes the list explicitly.

const ids = (m: Member) => enrolledCourses(m.courses).map((c) => c.id);
const label = courseLabel;

/** Shown while the chosen course is a draft: enrolled participants cannot see it before it is published. */
export function DraftNotice() {
  const { pick } = useI18n();
  const { course } = useCourse();
  const { drafts } = useCatalog();
  if (!drafts.includes(course)) return null;
  return (
    <Card className="mb-4 p-4" data-draft-notice>
      <div className="font-semibold text-warn">{pick({ en: 'This course is still a draft', fr: 'Ce cours est encore un brouillon' })}</div>
      <p className="mt-1 max-w-read text-sm">{pick({ en: 'Participants can’t see it yet, even if they are enrolled and its activities are open. To give them access: Courses and modules → open the course → Publish → Save and publish.', fr: 'Les participants ne le voient pas encore, même s’ils sont inscrits et que ses activités sont ouvertes. Pour leur donner accès : Cours et modules → ouvrez le cours → Publication → Enregistrer et publier.' })}</p>
      <Link to="/admin/courses" className="mt-2 inline-block text-sm font-semibold text-accent">{pick({ en: 'Go to Courses and modules', fr: 'Aller à Cours et modules' })} →</Link>
    </Card>);
}

export function AdminEnrolment() {
  const { pick } = useI18n();
  const { course } = useCourse();
  const c = courseById(course);
  const draft = useCatalog().drafts.includes(course);
  const members = useMembers(!DEMO);
  const [q, setQ] = useState('');
  const [addQ, setAddQ] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const catalog = useDoc<{ joinable?: Record<string, boolean> }>('config/catalog', !DEMO);
  if (!c) return null;
  const joinable = !!catalog?.joinable?.[course];

  const enrolled = members.filter((m) => ids(m).includes(course));
  const others = members.filter((m) => !ids(m).includes(course));
  const requests = others.filter((m) => m.wanted?.includes(course));
  const match = (m: Member, s: string) => (m.name + ' ' + m.email + ' ' + (m.organisation ?? '')).toLowerCase().includes(s.toLowerCase());
  const shown = enrolled.filter((m) => match(m, q)).sort((a, b) => a.name.localeCompare(b.name));
  const candidates = others.filter((m) => match(m, addQ)).sort((a, b) => a.name.localeCompare(b.name));
  const fail = (e: unknown) => setMsg({ ok: false, t: pick({ en: `Not saved: ${(e as { code?: string }).code ?? String(e)}. If this says permission-denied, publish the latest security rules (Help → Admin guide → Security rules).`, fr: `Non enregistré : ${(e as { code?: string }).code ?? String(e)}. Si le message est permission-denied, publiez les dernières règles de sécurité (Aide → Guide admin → Règles de sécurité).` }) });

  /** Add the course to these participants (and drop it from their requests). */
  const enrol = async (list: Member[]) => {
    setBusy('add'); setMsg(null);
    try {
      await Promise.all(list.map((m) => updateMember(m.id, { courses: [...ids(m), course], ...(m.wanted ? { wanted: m.wanted.filter((x) => x !== course) } : {}) }, `enrolled in ${course}`, { courses: m.courses })));
      setSel([]);
      setMsg({ ok: true, t: pick({ en: `${list.length} participant(s) enrolled. ${draft ? 'They will see the course when you publish it.' : 'They see the course at once in their Course list.'}`, fr: `${list.length} participant(s) inscrit(s). ${draft ? 'Le cours apparaîtra quand vous le publierez.' : 'Le cours apparaît aussitôt dans leur liste Cours.'}` }) });
    } catch (e) { fail(e); }
    setBusy('');
  };
  const remove = async (m: Member) => {
    if (ids(m).length === 1) return;
    if (!window.confirm(pick({ en: `Remove ${m.name} from ${pick(label(course))}? They stop seeing this course. Their work and grades in it are kept, and come back if you enrol them again.`, fr: `Retirer ${m.name} de ${pick(label(course))} ? Cette personne ne voit plus ce cours. Ses travaux et notes y sont conservés et reviennent si vous l’inscrivez à nouveau.` }))) return;
    setBusy(m.id); setMsg(null);
    try { await updateMember(m.id, { courses: ids(m).filter((x) => x !== course) }, `removed from ${course}`, { courses: m.courses }); } catch (e) { fail(e); }
    setBusy('');
  };
  const decline = async (m: Member) => {
    setBusy(m.id); setMsg(null);
    try { await updateMember(m.id, { wanted: (m.wanted ?? []).filter((x) => x !== course) }, `request to join ${course} declined`); } catch (e) { fail(e); }
    setBusy('');
  };
  const copyFrom = (from: string) => setSel([...new Set([...sel, ...others.filter((m) => ids(m).includes(from)).map((m) => m.id)])]);
  const Courses = ({ m }: { m: Member }) => <span className="flex flex-wrap gap-1">{ids(m).filter((x) => x !== course).map((x) => <span key={x} className="whitespace-nowrap rounded-full bg-raised px-2 text-xs text-muted">{pick(label(x))}</span>)}</span>;
  const shared = courses.filter((x) => x.id !== course && spaceOf(x.id) === spaceOf(course));

  return (
    <>
      <PageHeader title={pick({ en: 'Course enrolment', fr: 'Inscriptions aux cours' })}>
        {pick({ en: `Who follows ${pick(c.title)}. Choose another course in the Course list at the top of the menu to manage its enrolment. A participant sees only the courses they are enrolled in.`, fr: `Qui suit ${pick(c.title)}. Choisissez un autre cours dans la liste Cours en haut du menu pour gérer ses inscriptions. Un participant ne voit que les cours auxquels il est inscrit.` })}
      </PageHeader>
      <DraftNotice />
      {shared.length > 0 && <p className="-mt-2 mb-4 max-w-read text-sm text-muted">{pick({ en: `This course shares its activities, exams and grades with ${shared.map((x) => pick(label(x.id))).join(', ')}.`, fr: `Ce cours partage ses activités, examens et notes avec ${shared.map((x) => pick(label(x.id))).join(', ')}.` })}</p>}
      <label className="mb-4 flex max-w-read cursor-pointer items-start gap-2 text-sm" data-joinable>
        <input type="checkbox" className="mt-1 accent-[rgb(var(--accent))]" checked={joinable} onChange={(e) => { setMsg(null); setJoinable(course, e.target.checked).catch(fail); }} />
        <span><span className="font-medium">{pick({ en: 'Participants of other courses can ask to join this course', fr: 'Les participants des autres cours peuvent demander à rejoindre ce cours' })}</span>
          <span className="block text-muted">{pick({ en: 'Off: this course stays invisible to people who do not follow it. On: it appears under Other courses on their My courses page, with an Ask to join button.', fr: 'Désactivé : ce cours reste invisible pour ceux qui ne le suivent pas. Activé : il apparaît dans Autres cours sur leur page Mes cours, avec un bouton Demander à rejoindre.' })}</span></span>
      </label>
      {msg && <p role="status" className={cx('mb-4 rounded-lg px-4 py-2 text-sm', msg.ok ? 'bg-ok-soft text-ok' : 'bg-red-500/10 text-red-700 dark:text-red-300')}>{msg.t}</p>}

      {requests.length > 0 && (
        <section className="mb-6" data-requests>
          <h2 className="mb-2 text-lg font-semibold">{pick({ en: 'Requests to join', fr: 'Demandes pour rejoindre' })} <Chip className="ml-1 text-warn">{requests.length}</Chip></h2>
          <Card className="overflow-hidden"><ul className="divide-y divide-line">{requests.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-[12rem] flex-1"><div className="font-semibold">{m.name}{m.organisation && <span className="font-normal text-muted"> · {m.organisation}</span>}</div><div className="break-all text-sm text-muted">{m.email}</div><Courses m={m} /></div>
              {busy === m.id || busy === 'add' ? <Loader2 size={18} className="animate-spin text-muted" /> : <div className="flex flex-wrap gap-2">
                <Button className="py-1.5" onClick={() => void enrol([m])} data-accept={m.id}><Check size={16} /> {pick({ en: 'Accept', fr: 'Accepter' })}</Button>
                <Button variant="secondary" className="py-1.5" onClick={() => void decline(m)} data-decline={m.id}><X size={16} /> {pick({ en: 'Decline', fr: 'Refuser' })}</Button>
              </div>}
            </li>))}</ul></Card>
        </section>)}

      <section className="mb-6" data-enrolled>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{pick({ en: 'Enrolled', fr: 'Inscrits' })} <Chip className="ml-1">{enrolled.length}</Chip></h2>
          <label className="relative ml-auto w-full max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick({ en: 'Search name, email, organisation', fr: 'Chercher nom, e-mail, organisation' })} className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-sm" /></label>
        </div>
        {shown.length === 0 ? <Card className="p-6 text-center text-muted">{pick({ en: 'Nobody yet. Add participants below.', fr: 'Personne pour le moment. Ajoutez des participants ci-dessous.' })}</Card> : (
          <Card className="overflow-hidden"><ul className="divide-y divide-line">{shown.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
              <div className="min-w-[12rem] flex-1"><div className="font-medium">{m.name}{m.organisation && <span className="font-normal text-muted"> · {m.organisation}</span>}</div><div className="break-all text-sm text-muted">{m.email}</div><Courses m={m} /></div>
              {busy === m.id ? <Loader2 size={18} className="animate-spin text-muted" />
                : ids(m).length === 1 ? <span className="max-w-[14rem] text-xs text-muted">{pick({ en: 'Only course: to end their access, use Move to past cohorts on Registrations.', fr: 'Seul cours : pour couper l’accès, utilisez Déplacer vers les anciens groupes dans Inscriptions.' })}</span>
                : <Button variant="ghost" className="py-1.5" onClick={() => void remove(m)} data-remove={m.id}><UserMinus size={15} /> {pick({ en: 'Remove from this course', fr: 'Retirer de ce cours' })}</Button>}
            </li>))}</ul></Card>)}
      </section>

      <section data-add>
        <h2 className="mb-1 text-lg font-semibold">{pick({ en: 'Add participants', fr: 'Ajouter des participants' })}</h2>
        <p className="mb-3 max-w-read text-sm text-muted">{pick({ en: 'Approved participants who do not follow this course yet. Tick them, or take everyone from another course, then click Enrol. New accounts are approved on Registrations, where you also choose their course.', fr: 'Participants validés qui ne suivent pas encore ce cours. Cochez-les, ou prenez tous ceux d’un autre cours, puis cliquez sur Inscrire. Les nouveaux comptes se valident dans Inscriptions, où vous choisissez aussi leur cours.' })}</p>
        {others.length === 0 ? <Card className="p-6 text-center text-muted">{pick({ en: 'Every approved participant already follows this course.', fr: 'Tous les participants validés suivent déjà ce cours.' })}</Card> : (<>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label className="relative w-full max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input value={addQ} onChange={(e) => setAddQ(e.target.value)} placeholder={pick({ en: 'Search', fr: 'Chercher' })} className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-sm" /></label>
            <select value="" onChange={(e) => e.target.value && copyFrom(e.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm" aria-label={pick({ en: 'Select everyone from a course', fr: 'Sélectionner tous les inscrits d’un cours' })} data-copy-from>
              <option value="">{pick({ en: 'Select everyone from…', fr: 'Sélectionner tous les inscrits de…' })}</option>
              {courses.filter((x) => x.id !== course).map((x) => <option key={x.id} value={x.id}>{pick(label(x.id))}</option>)}
            </select>
            <Button className="py-1.5" disabled={!sel.length || busy === 'add'} onClick={() => void enrol(others.filter((m) => sel.includes(m.id)))} data-enrol>
              {busy === 'add' ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />} {pick({ en: `Enrol ${sel.length || ''} in this course`, fr: `Inscrire ${sel.length || ''} à ce cours` })}</Button>
            {sel.length > 0 && <Button variant="ghost" className="py-1.5" onClick={() => setSel([])}>{pick({ en: 'Clear', fr: 'Effacer' })}</Button>}
          </div>
          <Card className="overflow-hidden"><ul className="divide-y divide-line">{candidates.map((m) => (
            <li key={m.id}><label className="flex cursor-pointer flex-wrap items-center gap-3 px-4 py-2.5 hover:bg-raised/50">
              <input type="checkbox" className="accent-[rgb(var(--accent))]" checked={sel.includes(m.id)} onChange={(e) => setSel(e.target.checked ? [...sel, m.id] : sel.filter((x) => x !== m.id))} data-pick={m.id} />
              <span className="min-w-[10rem] flex-1"><span className="font-medium">{m.name}</span> <span className="break-all text-sm text-muted">{m.email}</span></span>
              <Courses m={m} />
            </label></li>))}</ul></Card>
        </>)}
      </section>
    </>
  );
}
