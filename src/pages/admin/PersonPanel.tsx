import { bare, isFinal, xid } from '../../lib/space';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CalendarCheck, ClipboardCheck, FileText, GraduationCap, Scale, Timer, X } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { StatusChip, cx } from '../../components/ui';
import { finalMark, passMarkOf, finalOf } from '../../lib/exam';
import { useCohort } from './Admin';
import { useExamData } from './Exams';
import { useAttendance } from './Attendance';

// Participant panel: click a name (PersonName) anywhere in the console and everything about that person opens on
// the side: activities and marks, exams, attendance, certificate, with links to act. Read only.
const EVT = 'cdo-open-person';
export const openPerson = (uid: string) => window.dispatchEvent(new CustomEvent(EVT, { detail: uid }));

/** A participant's name that opens their panel. */
export function PersonName({ uid, name, className }: { uid: string; name: string; className?: string }) {
  return <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); openPerson(uid); }} data-person={uid} className={cx('text-left font-semibold underline decoration-dotted decoration-muted/60 underline-offset-2 hover:text-accent', className)}>{name}</button>;
}

/** Mounted once in the layout for the professor; loads the data only while open. */
export function PersonPanelHost() {
  const [uid, setUid] = useState<string | null>(null);
  useEffect(() => {
    const on = (e: Event) => setUid((e as CustomEvent<string>).detail);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setUid(null); };
    window.addEventListener(EVT, on); window.addEventListener('keydown', key);
    return () => { window.removeEventListener(EVT, on); window.removeEventListener('keydown', key); };
  }, []);
  return uid ? <PersonPanel uid={uid} onClose={() => setUid(null)} /> : null;
}

function PersonPanel({ uid, onClose }: { uid: string; onClose: () => void }) {
  const { pick } = useI18n();
  const c = useCohort();
  const { grades } = useSession();
  const d = useExamData();
  const sessions = useAttendance(true);
  const m = c.members.find((x) => x.id === uid);
  const pass = passMarkOf(d.course, finalOf(d.cfg));
  const acts = c.kept.map((a) => ({ a, st: m ? c.st(m, a.id) : 'locked' as const, g: grades.find((g) => g.uid === uid && g.activityId === a.id), s: c.submissions.find((x) => x.id === `${uid}__${a.id}`) }));
  const marks = acts.filter((x) => x.g).map((x) => x.g!.grade);
  const avg = marks.length ? Math.round((marks.reduce((s, v) => s + v, 0) / marks.length) * 100) / 100 : null;
  const toGrade = acts.filter((x) => x.s?.status === 'submitted' && !x.g);
  const held = sessions.filter((s) => s.marks?.[uid]);
  const att = held.length ? Math.round((held.filter((s) => ['present', 'late'].includes(s.marks[uid])).length / held.length) * 100) : null;
  const ex = [xid('final'), xid('diagnostic')].map((e) => ({ e, r: d.results.find((r) => r.id === `${uid}__${e}`), a: d.attempts.find((a) => a.id === `${uid}__${e}`) })).filter((x) => x.a || x.r);
  const cert = d.certs.find((x) => x.uid === uid);
  const tone = (v?: number | null) => v === undefined || v === null ? 'text-muted' : v >= pass ? 'text-ok' : 'text-bad';
  const Stat = ({ k, v, cls }: { k: string; v: string; cls?: string }) => <div className="rounded-xl border border-line p-2.5"><div className="text-[11px] text-muted">{k}</div><div className={cx('text-lg font-bold tabular-nums', cls)}>{v}</div></div>;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={m?.name ?? ''} data-person-panel={uid}>
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-surface shadow-xl">
        <div className="flex items-start gap-3 border-b border-line p-4">
          <div className="min-w-0 flex-1"><div className="truncate text-lg font-semibold">{m?.name ?? '…'}</div><div className="truncate text-sm text-muted">{[m?.organisation, m?.email].filter(Boolean).join(' · ')}</div></div>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-raised" aria-label={pick({ en: 'Close', fr: 'Fermer' })}><X size={18} /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm">
          <div className="grid grid-cols-3 gap-2">
            <Stat k={pick({ en: `Activities (${marks.length})`, fr: `Activités (${marks.length})` })} v={avg === null ? '—' : `${avg}`} cls={tone(avg)} />
            <Stat k={pick({ en: 'Final exam', fr: 'Examen final' })} v={finalMark(ex.find((x) => isFinal(x.e))?.r)?.toString() ?? '—'} cls={tone(finalMark(ex.find((x) => isFinal(x.e))?.r))} />
            <Stat k={pick({ en: 'Attendance', fr: 'Présence' })} v={att === null ? '—' : `${att}%`} />
          </div>
          <div className="flex flex-wrap gap-2">
            {toGrade.length > 0 && <Link onClick={onClose} to={`/admin/grading?s=${encodeURIComponent(toGrade[0].s!.id)}`} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white"><GraduationCap size={14} /> {pick({ en: `Grade (${toGrade.length})`, fr: `Noter (${toGrade.length})` })}</Link>}
            {ex.some((x) => isFinal(x.e)) && <Link onClick={onClose} to={`/admin/exams?tab=mark&a=${encodeURIComponent(`${uid}__${xid('final')}`)}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-raised"><ClipboardCheck size={14} /> {pick({ en: 'Exam marking', fr: 'Correction examen' })}</Link>}
            <Link onClick={onClose} to={`/record/${uid}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-raised"><FileText size={14} /> {pick({ en: 'Full record (PDF)', fr: 'Dossier complet (PDF)' })}</Link>
            <Link onClick={onClose} to="/admin/participants" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-raised"><CalendarCheck size={14} /> {pick({ en: 'Access to activities', fr: 'Accès aux activités' })}</Link>
          </div>
          <section><h3 className="mb-1.5 font-semibold">{pick({ en: 'Activities', fr: 'Activités' })}</h3>
            <ul className="divide-y divide-line rounded-xl border border-line" data-person-acts>{acts.map(({ a, st, g, s }) => (
              <li key={a.id} className="flex items-center gap-2 px-3 py-1.5">
                <span className="w-11 shrink-0 font-mono text-xs font-semibold">{bare(a.id)}</span>
                <span className="min-w-0 flex-1 truncate text-xs" title={pick(a.title)}>{pick(a.title)}</span>
                <StatusChip status={g?.released ? 'corrected' : st} />
                {s?.status === 'submitted' || g ? <Link onClick={onClose} to={`/admin/grading?s=${encodeURIComponent(`${uid}__${a.id}`)}`} className={cx('w-12 text-right text-xs font-bold tabular-nums hover:underline', g ? tone(g.grade) : 'text-warn')}>{g ? `${g.grade}/20` : pick({ en: 'grade', fr: 'noter' })}</Link> : <span className="w-12 text-right text-xs text-muted">—</span>}
              </li>))}</ul></section>
          {ex.length > 0 && <section><h3 className="mb-1.5 font-semibold">{pick({ en: 'Exams', fr: 'Examens' })}</h3>
            <ul className="space-y-1.5">{ex.map(({ e, r, a }) => (
              <li key={e} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2"><Timer size={15} className="text-orange-500" />
                <span className="flex-1">{isFinal(e) ? pick({ en: 'Final exam', fr: 'Examen final' }) : pick({ en: 'Diagnostic test', fr: 'Test diagnostique' })}</span>
                <span className="text-xs text-muted">{!r ? (a?.status === 'submitted' ? pick({ en: 'to mark', fr: 'à corriger' }) : pick({ en: 'started', fr: 'commencé' })) : r.released ? pick({ en: 'released', fr: 'publié' }) : pick({ en: 'not released', fr: 'non publié' })}</span>
                {r && <b className={cx('tabular-nums', tone(finalMark(r)))}>{finalMark(r)}/20{r.comp && <Scale size={11} className="ml-0.5 inline text-accent" />}</b>}
              </li>))}</ul></section>}
          <section className="flex items-center gap-2 rounded-xl border border-line px-3 py-2"><Award size={15} className="text-amber-500" /><span className="flex-1">{pick({ en: 'Certificate', fr: 'Certificat' })}</span><span className="text-xs">{cert ? <span className="font-mono">{cert.id}</span> : <span className="text-muted">{pick({ en: 'not issued', fr: 'non délivré' })}</span>}</span></section>
        </div>
      </aside>
    </div>
  );
}
