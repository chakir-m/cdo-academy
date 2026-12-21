import { bare, inSpace, rid } from '../../lib/space';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { collection, deleteField, doc, onSnapshot, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { CheckCheck, Download, Printer } from 'lucide-react';
import { db } from '../../lib/firebase';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { Button, Card, PageHeader, Stat, cx } from '../../components/ui';
import { downloadCsv, useCohortName } from './Admin';

// Attendance (professor only, rules in firestore.rules):
// - attendance/{YYYY-MM-DD}_{am|pm}  { date, slot, marks: { uid: present | late | absent | excused }, notes: { uid: text }, updatedAt }
// One document per half-day session. The sign-in sheet (#/sheet/:date/:slot) prints on its own page for the administration.

export type Mark = 'present' | 'late' | 'absent' | 'excused';
export type Slot = 'am' | 'pm';
export interface Session { id: string; date: string; slot: Slot; marks: Record<string, Mark>; notes?: Record<string, string>; updatedAt?: Timestamp }

const MARKS: Mark[] = ['present', 'late', 'absent', 'excused'];
const LABEL: Record<Mark, { en: string; fr: string }> = {
  present: { en: 'Present', fr: 'Présent' }, late: { en: 'Late', fr: 'En retard' },
  absent: { en: 'Absent', fr: 'Absent' }, excused: { en: 'Excused', fr: 'Excusé' },
};
const TONE: Record<Mark, string> = {
  present: 'border-ok bg-ok text-white', late: 'border-amber-500 bg-amber-500 text-white',
  absent: 'border-red-600 bg-red-600 text-white', excused: 'border-sky-600 bg-sky-600 text-white',
};
const SLOT: Record<Slot, { en: string; fr: string }> = { am: { en: 'Morning', fr: 'Matin' }, pm: { en: 'Afternoon', fr: 'Après-midi' } };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });
const nowSlot = (): Slot => Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Africa/Casablanca' })) < 13 ? 'am' : 'pm';
const longDate = (d: string, lang: string) => new Date(d + 'T12:00:00').toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export function useAttendance(enabled: boolean): Session[] {
  const [v, setV] = useState<Session[]>([]);
  useEffect(() => {
    if (!enabled) { setV([]); return; }
    return onSnapshot(collection(db, 'attendance'), (s) => setV(s.docs.filter((d) => inSpace(d.id)).map((d) => ({ id: bare(d.id), ...(d.data() as Omit<Session, 'id'>) })).sort((a, b) => a.id.localeCompare(b.id))), () => setV([]));
  }, [enabled]);
  return v;
}

const saveMarks = (date: string, slot: Slot, marks: Record<string, Mark | null>) =>
  setDoc(doc(db, 'attendance', rid(`${date}_${slot}`)), { date, slot, marks: Object.fromEntries(Object.entries(marks).map(([k, v]) => [k, v ?? deleteField()])), updatedAt: serverTimestamp() }, { merge: true });
const saveNote = (date: string, slot: Slot, uid: string, note: string) =>
  setDoc(doc(db, 'attendance', rid(`${date}_${slot}`)), { date, slot, notes: { [uid]: note.slice(0, 200) }, updatedAt: serverTimestamp() }, { merge: true });

export function AdminAttendance() {
  const { pick, lang } = useI18n();
  const { members, role } = useSession();
  const sessions = useAttendance(role === 'professor');
  const [date, setDate] = useState(today);
  const [slot, setSlot] = useState<Slot>(nowSlot);
  const [err, setErr] = useState('');
  const cur = sessions.find((s) => s.id === `${date}_${slot}`);
  const marks = cur?.marks ?? {};
  const run = (p: Promise<unknown>) => { setErr(''); p.catch((e) => setErr(String(e.code ?? e))); };
  const count = (m: Mark) => members.filter((x) => marks[x.id] === m).length;
  const summary = useMemo(() => members.map((m) => {
    const c = Object.fromEntries(MARKS.map((k) => [k, sessions.filter((s) => s.marks?.[m.id] === k).length])) as Record<Mark, number>;
    const held = sessions.filter((s) => s.marks?.[m.id]).length;
    return { m, c, held, rate: held ? Math.round(((c.present + c.late) / held) * 100) : 0 };
  }).sort((a, b) => a.m.name.localeCompare(b.m.name)), [members, sessions]);
  const exportCsv = () => downloadCsv(`cdo-attendance-${today()}.csv`, [
    ['Name', 'Organisation', 'Email', ...sessions.map((s) => `${s.date} ${s.slot === 'am' ? 'AM' : 'PM'}`), 'Present', 'Late', 'Absent', 'Excused', 'Attendance %'],
    ...summary.map(({ m, c, rate }) => [m.name, m.organisation, m.email, ...sessions.map((s) => s.marks?.[m.id] ?? ''), c.present, c.late, c.absent, c.excused, rate]),
  ]);
  return (
    <>
      <PageHeader title={pick({ en: 'Attendance', fr: 'Présences' })}>{pick({ en: 'Mark attendance for each half-day session. Print the sign-in sheet for the administration, or export the whole record.', fr: 'Notez les présences de chaque demi-journée. Imprimez la feuille d’émargement pour l’administration, ou exportez tout le registre.' })}</PageHeader>
      <Card className="mb-4 flex flex-wrap items-center gap-3 p-4">
        <label className="flex items-center gap-2 text-sm"><span className="text-muted">{pick({ en: 'Date', fr: 'Date' })}</span><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-1.5 text-sm" /></label>
        <div className="flex rounded-lg border border-line p-0.5 text-sm" role="group">{(['am', 'pm'] as Slot[]).map((s) => (
          <button key={s} onClick={() => setSlot(s)} aria-pressed={slot === s} className={cx('rounded-md px-3 py-1', slot === s ? 'bg-brand font-semibold text-white' : 'text-muted hover:text-ink')}>{pick(SLOT[s])}</button>))}</div>
        <span className="text-sm text-muted">{longDate(date, lang)}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="secondary" disabled={!members.length} onClick={() => run(saveMarks(date, slot, Object.fromEntries(members.filter((m) => !marks[m.id]).map((m) => [m.id, 'present' as Mark]))))}><CheckCheck size={16} /> {pick({ en: 'Others present', fr: 'Les autres présents' })}</Button>
          <Link to={`/sheet/${date}/${slot}`} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:bg-raised"><Printer size={16} /> {pick({ en: 'Sign-in sheet', fr: 'Feuille d’émargement' })}</Link>
        </div>
      </Card>
      {err && <Card className="mb-4 p-4 text-sm text-red-600"><span role="alert">{err}</span></Card>}
      {members.length === 0 ? <Card className="p-8 text-center text-muted">{pick({ en: 'No approved participant yet.', fr: 'Aucun participant validé pour le moment.' })}</Card> : <>
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {MARKS.map((m) => <Stat key={m} label={pick(LABEL[m])} value={String(count(m))} />)}
          <Stat label={pick({ en: 'Not marked', fr: 'Non noté' })} value={String(members.filter((x) => !marks[x.id]).length)} />
        </div>
        <Card className="mb-6 divide-y divide-line">{[...members].sort((a, b) => a.name.localeCompare(b.name)).map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
            <div className="min-w-[12rem] flex-1"><div className="font-medium">{m.name}</div><div className="text-xs text-muted">{m.organisation || m.email}</div></div>
            <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={m.name}>{MARKS.map((k) => (
              <button key={k} role="radio" aria-checked={marks[m.id] === k} onClick={() => run(saveMarks(date, slot, { [m.id]: marks[m.id] === k ? null : k }))}
                className={cx('rounded-lg border px-2.5 py-1 text-xs font-semibold', marks[m.id] === k ? TONE[k] : 'border-line text-muted hover:bg-raised hover:text-ink')}>{pick(LABEL[k])}</button>))}</div>
            <NoteInput value={cur?.notes?.[m.id] ?? ''} save={(v) => run(saveNote(date, slot, m.id, v))} label={pick({ en: 'Note', fr: 'Note' })} />
          </div>))}</Card>
      </>}
      <div className="mb-2 flex items-center gap-3"><h2 className="flex-1 text-lg font-semibold">{pick({ en: 'Attendance record', fr: 'Registre des présences' })} <span className="text-sm font-normal text-muted">· {sessions.length} {pick({ en: 'sessions', fr: 'séances' })}</span></h2>
        <Button variant="secondary" disabled={!sessions.length} onClick={exportCsv}><Download size={16} /> {pick({ en: 'Export (CSV for Excel)', fr: 'Exporter (CSV pour Excel)' })}</Button></div>
      <Card className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
        <thead className="bg-raised text-left"><tr><th className="px-4 py-2">{pick({ en: 'Participant', fr: 'Participant' })}</th>{MARKS.map((k) => <th key={k} className="px-3 py-2 text-right">{pick(LABEL[k])}</th>)}<th className="px-4 py-2 text-right">{pick({ en: 'Attendance', fr: 'Assiduité' })}</th></tr></thead>
        <tbody>{summary.map(({ m, c, held, rate }) => (
          <tr key={m.id} className="border-t border-line"><td className="px-4 py-2 font-medium">{m.name}</td>{MARKS.map((k) => <td key={k} className="px-3 py-2 text-right tabular-nums">{c[k]}</td>)}
            <td className={cx('px-4 py-2 text-right font-semibold tabular-nums', held && rate < 80 ? 'text-red-600' : '')}>{held ? `${rate}%` : '—'}</td></tr>))}</tbody>
      </table></Card>
      <p className="mt-2 text-xs text-muted">{pick({ en: 'Attendance = (present + late) / sessions marked for that person. Below 80% shows in red.', fr: 'Assiduité = (présent + en retard) / séances notées pour la personne. En dessous de 80 %, en rouge.' })}</p>
    </>
  );
}

function NoteInput({ value, save, label }: { value: string; save: (v: string) => void; label: string }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return <input value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && save(v)} placeholder={label} aria-label={label} maxLength={200} className="w-full rounded-lg border border-line bg-surface px-2 py-1 text-sm sm:w-48" />;
}

/** Printable sign-in sheet for one session (A4, for the administration). */
export function AttendanceSheet() {
  const { date = today(), slot = 'am' } = useParams();
  const { members, role } = useSession();
  const sessions = useAttendance(role === 'professor');
  const cohort = useCohortName();
  const s = sessions.find((x) => x.id === `${date}_${slot}`);
  const rows = [...members].sort((a, b) => a.name.localeCompare(b.name));
  const en = (k?: Mark) => (k ? LABEL[k].en : '');
  return (
    <div className="min-h-screen bg-stone-200 py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] items-center gap-3 px-2 text-sm text-stone-800">
        <Link to="/admin/attendance" className="mr-auto underline">← Attendance</Link>
        <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 font-semibold text-white"><Printer size={16} /> Print / Save as PDF</button>
      </div>
      <article className="exam-report mx-auto max-w-[210mm] bg-white px-[16mm] py-[14mm] text-[10.5pt] text-stone-900 shadow-lg print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-stone-900 pb-3">
          <div><div className="text-[9pt] font-semibold uppercase tracking-[0.18em] text-stone-600">UM6P · CDO</div><div className="mt-1 text-[13pt] font-semibold">{cohort}</div></div>
          <div className="text-right text-[9pt] text-stone-600"><div>Trainer</div><div className="text-[10pt] text-stone-900">Chakir El Mostapha</div></div>
        </header>
        <h1 className="mt-5 text-center text-[16pt] font-semibold tracking-wide">ATTENDANCE SHEET</h1>
        <p className="text-center text-[10pt] text-stone-700">{longDate(date, 'en')} · {SLOT[slot as Slot]?.en ?? slot} session</p>
        <table className="mt-5 w-full border-collapse text-[10pt]">
          <thead><tr className="bg-stone-100">{['#', 'Participant', 'Organisation', 'Status', 'Signature'].map((h) => <th key={h} className="border border-stone-400 px-2 py-1.5 text-left font-semibold">{h}</th>)}</tr></thead>
          <tbody>{rows.map((m, i) => (
            <tr key={m.id} className="break-inside-avoid"><td className="border border-stone-300 px-2 py-3">{i + 1}</td><td className="border border-stone-300 px-2 py-3 font-medium">{m.name}</td><td className="border border-stone-300 px-2 py-3">{m.organisation}</td><td className="border border-stone-300 px-2 py-3">{en(s?.marks?.[m.id])}{s?.notes?.[m.id] ? ` · ${s.notes[m.id]}` : ''}</td><td className="w-[45mm] border border-stone-300 px-2 py-3" /></tr>))}</tbody>
        </table>
        <p className="mt-3 text-[9pt] text-stone-600">Participants: {rows.length} · Present: {rows.filter((m) => s?.marks?.[m.id] === 'present').length} · Late: {rows.filter((m) => s?.marks?.[m.id] === 'late').length} · Absent: {rows.filter((m) => s?.marks?.[m.id] === 'absent').length} · Excused: {rows.filter((m) => s?.marks?.[m.id] === 'excused').length}</p>
        <section className="mt-8 grid grid-cols-2 gap-10 break-inside-avoid text-[10pt]">
          <div><div className="font-semibold">Trainer</div><div>Chakir El Mostapha</div><div className="mt-10 border-t border-stone-500 pt-1 text-[9pt] text-stone-600">Signature</div></div>
          <div><div className="font-semibold">Program administration</div><div className="text-stone-600">Received and recorded</div><div className="mt-[2.4rem] border-t border-stone-500 pt-1 text-[9pt] text-stone-600">Stamp, signature and date</div></div>
        </section>
      </article>
    </div>
  );
}
