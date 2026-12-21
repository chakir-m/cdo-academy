import { bare, isFinal, xid, partTag } from '../../lib/space';
import { Link, useParams } from 'react-router-dom';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { activities } from '../../data/activities';
import { courseById, modules } from '../../data/courses';
import { attemptOf, type Grade, type Member } from '../../lib/data';
import { finalMark, paperOf, passMarkOf, useBank, type ExamId, type Paper, type Result } from '../../lib/exam';
import { downloadXlsx, type Cell } from '../../lib/xlsx';
import { Button, Card, PageHeader, ProgressBar, Stat, cx } from '../../components/ui';
import { downloadCsv, useCohort, useCohortName } from './Admin';
import { useExamData } from './Exams';
import { useAttendance, type Session } from './Attendance';

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : null);
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const L = 'ABCD';
const day = (ms?: number) => (ms ? new Date(ms).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Casablanca' }) : '');

/** Everything about the cohort in one place, shared by the analytics, the exports and the participant records. */
function useRecords() {
  const c = useCohort();
  const { grades } = useSession();
  const d = useExamData();
  const sessions = useAttendance(true);
  const mine = (uid: string) => grades.filter((g) => g.uid === uid);
  const gradeOf = (uid: string, aid: string) => grades.find((g) => g.uid === uid && g.activityId === aid);
  const subOf = (uid: string, aid: string) => c.submissions.find((s) => s.id === `${uid}__${aid}`);
  const result = (uid: string, e: ExamId) => d.results.find((r) => r.id === `${uid}__${e}`);
  const tries = (uid: string, e: ExamId) => d.history.filter((h) => h.id.startsWith(`${uid}__${e}__`)).length + (d.attempts.some((a) => a.id === `${uid}__${e}`) ? 1 : 0);
  const attendance = (uid: string) => {
    const held = sessions.filter((s) => s.marks?.[uid]);
    const count = (k: string) => held.filter((s) => s.marks[uid] === k).length;
    return { held: held.length, present: count('present'), late: count('late'), absent: count('absent'), excused: count('excused'), rate: held.length ? pct(count('present') + count('late'), held.length) : null };
  };
  return { c, d, grades, sessions, mine, gradeOf, subOf, result, tries, attendance, cert: (uid: string) => d.certs.find((x) => x.uid === uid) };
}

export function AdminAnalytics() {
  const { t, pick } = useI18n();
  const x = useRecords();
  const bank = useBank(true);
  const { c, d } = x;
  const ids = new Set(c.members.map((m) => m.id));
  const gs = x.grades.filter((g) => ids.has(g.uid));
  const finals = d.results.filter((r) => isFinal(r.examId) && ids.has(r.uid));
  const rates = c.members.map((m) => x.attendance(m.id).rate).filter((v): v is number => v !== null);

  // Hardest activities: lowest average grade first, with the share below 10/20.
  const hard = activities.map((a) => { const g = gs.filter((y) => y.activityId === a.id).map((y) => y.grade); return { a, n: g.length, avg: avg(g), low: pct(g.filter((v) => v < 10).length, g.length), rate: c.rate(a) }; })
    .filter((y) => y.n > 0).sort((p, q) => (p.avg ?? 0) - (q.avg ?? 0));

  // Exam questions most often missed, in the bank's own option order (papers may shuffle the options).
  const qs = new Map<string, { n: number; wrong: number; blank: number; picks: number[] }>();
  const parts = modules.map(() => ({ n: 0, ok: 0 }));
  for (const r of finals) {
    const p = paperOf(d.papers, r.id, r.n ?? 1);
    for (const dd of r.details.filter((y) => !y.ex)) {
      const q = p?.questions.find((y) => y.id === dd.id);
      const s = qs.get(dd.id) ?? { n: 0, wrong: 0, blank: 0, picks: [0, 0, 0, 0] };
      s.n++;
      if (dd.mine !== dd.correct) { s.wrong++; if (dd.mine < 0) s.blank++; else s.picks[q?.order ? q.order[dd.mine] : dd.mine]++; }
      qs.set(dd.id, s);
      const pi = (q?.part ?? Number(dd.id.slice(1, 2))) - 1;
      if (parts[pi]) { parts[pi].n++; if (dd.mine === dd.correct) parts[pi].ok++; }
    }
  }
  const missed = [...qs.entries()].map(([id, s]) => ({ id, ...s, rate: pct(s.wrong, s.n), b: bank.find((q) => q.id === id) })).filter((y) => y.wrong > 0)
    .sort((p, q) => q.rate - p.rate || q.n - p.n).slice(0, 12);

  return (
    <>
      <PageHeader title={t('navAdminAnalytics')}>{pick({ en: 'Scores, the hardest activities and the exam questions most often missed, for the current cohort. Exports and full participant records are at the bottom.', fr: 'Notes, activités les plus difficiles et questions d’examen les plus souvent ratées, pour la cohorte en cours. Les exports et les dossiers complets des participants sont en bas.' })}</PageHeader>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label={pick({ en: 'Participants', fr: 'Participants' })} value={c.members.length} />
        <Stat label={pick({ en: 'Activity average', fr: 'Moyenne des activités' })} value={avg(gs.map((g) => g.grade)) === null ? '—' : `${avg(gs.map((g) => g.grade))}/20`} />
        <Stat label={pick({ en: 'Final exam average', fr: 'Moyenne examen final' })} value={avg(finals.map((r) => r.score)) === null ? '—' : `${avg(finals.map((r) => r.score))}/20`} />
        <Stat label={pick({ en: 'Final exam passed', fr: 'Réussite examen final' })} value={finals.length ? `${pct(finals.filter((r) => r.passed).length, finals.length)}%` : '—'} />
        <Stat label={pick({ en: 'Attendance', fr: 'Assiduité' })} value={rates.length ? `${avg(rates)}%` : '—'} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-5"><div className="mb-1 font-semibold">{pick({ en: 'Hardest activities', fr: 'Activités les plus difficiles' })}</div>
          <p className="mb-3 text-xs text-muted">{pick({ en: 'Lowest average grade first. “Below 10” is the share of graded participants under 10/20.', fr: 'Moyenne la plus basse d’abord. « Sous 10 » est la part des participants notés sous 10/20.' })}</p>
          {hard.length === 0 ? <p className="text-sm text-muted">{pick({ en: 'No grades yet.', fr: 'Aucune note pour le moment.' })}</p> : (
            <table className="w-full text-sm"><thead className="text-left text-muted"><tr><th className="py-1">{pick({ en: 'Activity', fr: 'Activité' })}</th><th className="py-1 text-right">{pick({ en: 'Average', fr: 'Moyenne' })}</th><th className="py-1 text-right">{pick({ en: 'Below 10', fr: 'Sous 10' })}</th><th className="py-1 text-right">{pick({ en: 'Graded', fr: 'Notés' })}</th></tr></thead>
              <tbody>{hard.map((y) => <tr key={y.a.id} className="border-t border-line"><td className="py-1.5"><span className="mr-2 font-mono text-xs font-semibold text-muted">{y.a.id}</span>{pick(y.a.title)}</td><td className={cx('py-1.5 text-right font-semibold tabular-nums', (y.avg ?? 0) < 10 && 'text-red-600')}>{y.avg}/20</td><td className="py-1.5 text-right tabular-nums">{y.low}%</td><td className="py-1.5 text-right tabular-nums">{y.n}</td></tr>)}</tbody></table>)}
        </Card>
        <Card className="p-5"><div className="mb-1 font-semibold">{pick({ en: 'Final exam: success by Part', fr: 'Examen final : réussite par Partie' })}</div>
          <p className="mb-3 text-xs text-muted">{pick({ en: 'Share of correct answers on the questions of each Part, all papers together.', fr: 'Part de bonnes réponses aux questions de chaque Partie, toutes copies confondues.' })}</p>
          {finals.length === 0 ? <p className="text-sm text-muted">{pick({ en: 'No marked paper yet.', fr: 'Aucune copie corrigée pour le moment.' })}</p> : (
            <div className="space-y-2.5">{modules.map((mod, i) => parts[i].n > 0 && <div key={mod.id} className="grid grid-cols-[2.5rem_1fr] items-center gap-3 text-sm"><span className="font-mono font-semibold text-muted">{partTag(i + 1)}</span><ProgressBar value={pct(parts[i].ok, parts[i].n)} /></div>)}</div>)}
        </Card>
      </div>

      <Card className="mt-4 p-5"><div className="mb-1 font-semibold">{pick({ en: 'Common mistakes on the final exam', fr: 'Erreurs fréquentes à l’examen final' })}</div>
        <p className="mb-3 text-xs text-muted">{pick({ en: 'Questions most often missed, with the wrong answer chosen most often. Only you can see this page: it shows the answer key.', fr: 'Questions les plus souvent ratées, avec la mauvaise réponse la plus choisie. Vous seul voyez cette page : elle montre le corrigé.' })}</p>
        {missed.length === 0 ? <p className="text-sm text-muted">{pick({ en: 'Nothing yet.', fr: 'Rien pour le moment.' })}</p> : (
          <ul className="divide-y divide-line text-sm">{missed.map((y) => { const top = y.picks.indexOf(Math.max(...y.picks)); return (
            <li key={y.id} className="py-2.5"><div className="flex flex-wrap items-baseline gap-2"><span className="font-mono text-xs font-semibold text-muted">{y.id}</span><span className="flex-1 font-medium">{y.b?.stem ?? ''}</span><span className="font-semibold tabular-nums text-red-600">{y.rate}%</span><span className="text-xs text-muted">{pick({ en: `missed ${y.wrong} of ${y.n}`, fr: `ratée ${y.wrong} sur ${y.n}` })}</span></div>
              {y.b && <div className="mt-1 text-xs text-muted">{pick({ en: 'Correct', fr: 'Bonne réponse' })}: <b className="text-ok">{L[y.b.correct]}. {y.b.options[y.b.correct]}</b>{Math.max(...y.picks) > 0 && <> · {pick({ en: 'most chosen wrong answer', fr: 'mauvaise réponse la plus choisie' })}: <b>{L[top]}. {y.b.options[top]}</b> ({y.picks[top]})</>}{y.blank > 0 && <> · {pick({ en: `${y.blank} left blank`, fr: `${y.blank} sans réponse` })}</>}</div>}</li>); })}</ul>)}
      </Card>

      <Card className="mt-4 p-5"><div className="mb-4 font-semibold">{t('submissionRate')}</div>
        <div className="space-y-3">{c.kept.map((a) => <div key={a.id} className="grid grid-cols-[3.5rem_1fr] items-center gap-3 sm:grid-cols-[3.5rem_16rem_1fr]"><span className="font-mono text-sm font-semibold text-muted">{bare(a.id)}</span><span className="hidden truncate text-sm sm:block">{pick(a.title)}</span><ProgressBar value={c.rate(a)} /></div>)}</div>
      </Card>
      <Exports x={x} />
    </>
  );
}

type Records = ReturnType<typeof useRecords>;

/** The same exports, on the Cohorts page (before starting a new cohort). */
export function CohortExports() { const x = useRecords(); return <Exports x={x} />; }

/** The workbook: one sheet per subject. Numbers are real numbers, so Excel can sort and average them. */
function workbook(x: Records, cohort: string) {
  const { c, d } = x;
  const ms = [...c.members].sort((a, b) => a.name.localeCompare(b.name));
  const actAvg = (uid: string) => avg(x.mine(uid).filter((g) => activities.some((a) => a.id === g.activityId)).map((g) => g.grade));
  const summary: Cell[][] = [['Name', 'Organisation', 'Email', 'Activities submitted', 'Activities graded', 'Activities average /20', 'Attendance %', 'Diagnostic /20', 'Final exam /20', 'Final passed', 'Final attempts', 'Certificate'],
    ...ms.map((m) => { const f = x.result(m.id, xid('final')); const at = x.attendance(m.id);
      return [m.name, m.organisation, m.email, activities.filter((a) => x.subOf(m.id, a.id)?.status === 'submitted').length, x.mine(m.id).length, actAvg(m.id), at.rate, x.result(m.id, xid('diagnostic'))?.score, finalMark(f), f ? (f.passed ? 'yes' : 'no') : '', x.tries(m.id, xid('final')) || '', x.cert(m.id)?.id]; })];
  const grid: Cell[][] = [['Name', 'Email', ...activities.map((a) => a.id)], ...ms.map((m) => [m.name, m.email, ...activities.map((a) => x.gradeOf(m.id, a.id)?.grade ?? (x.subOf(m.id, a.id)?.status === 'submitted' ? 'submitted' : c.st(m, a.id) === 'locked' ? '' : c.st(m, a.id)))])];
  const detail: Cell[][] = [['Name', 'Email', 'Activity', 'Title', 'Status', 'Attempt', 'Submitted', 'Grade /20', 'Grade released', 'Feedback'],
    ...ms.flatMap((m) => activities.map((a) => { const s = x.subOf(m.id, a.id); const g = x.gradeOf(m.id, a.id);
      return [m.name, m.email, a.id, a.title.en, c.st(m, a.id), s ? attemptOf(s) : '', day(s?.submittedAt?.toMillis()), g?.grade, g ? (g.released ? 'yes' : 'no') : '', g?.feedback]; }))];
  const exam = (e: ExamId): Cell[][] => {
    const n = Math.max(0, ...d.results.filter((r) => r.examId === e).map((r) => r.total));
    const nw = Math.max(0, ...d.results.filter((r) => r.examId === e).map((r) => (r.parts ?? []).filter((y) => y.written).length));
    return [['Name', 'Email', 'Score /20', 'Final mark /20', 'Correct', 'Questions', 'Passed', 'Released', 'Started', 'Submitted', ...Array.from({ length: n }, (_, i) => `Q${i + 1}`), ...Array.from({ length: nw }, (_, i) => `Written answer ${i + 1}`), ...Array.from({ length: nw }, (_, i) => `Written mark ${i + 1}`)],
      ...ms.map((m) => { const r = x.result(m.id, e); const a = d.attempts.find((y) => y.id === `${m.id}__${e}`);
        return [m.name, m.email, r?.score, finalMark(r), r?.correct, r?.total, r && isFinal(e) ? (r.passed ? 'yes' : 'no') : '', r ? (r.released ? 'yes' : 'no') : '', day(a?.startedAt?.toMillis()), day(a?.submittedAt?.toMillis()),
          ...(r?.details ?? []).map((q): Cell => ({ v: `${q.id} ${q.mine >= 0 ? L[q.mine] : '-'}${q.mine === q.correct ? ' ✓' : ` ✗ (${L[q.correct]})`}`, s: q.mine === q.correct ? 'ok' : 'bad' })),
          ...Array.from({ length: Math.max(0, n - (r?.details?.length ?? 0)) }, () => ''),
          ...Array.from({ length: nw }, (_, i): Cell => { const w = (r?.parts ?? []).filter((y) => y.written)[i]; return w ? { v: `${w.id}: ${w.text || 'No answer'}`, s: 'wrap' } : ''; }),
          ...Array.from({ length: nw }, (_, i) => { const w = (r?.parts ?? []).filter((y) => y.written)[i]; return w ? `${w.score}/${w.points}${w.pending ? ' (proposed)' : ''}` : ''; })]; })];
  };
  const att: Cell[][] = [['Name', 'Email', ...x.sessions.map((s: Session) => `${s.date} ${s.slot.toUpperCase()}`), 'Present', 'Late', 'Absent', 'Excused', 'Rate %'],
    ...ms.map((m) => { const a = x.attendance(m.id); return [m.name, m.email, ...x.sessions.map((s) => s.marks?.[m.id] ?? ''), a.present, a.late, a.absent, a.excused, a.rate]; })];
  return [
    { name: 'Summary', rows: [...summary, [], [`${cohort} · exported ${day(Date.now())} (Casablanca)`]] },
    { name: 'Activity grades', rows: grid },
    { name: 'Activity details', rows: detail, widths: [22, 26, 9, 40, 12, 8, 18, 10, 10, 60] },
    { name: 'Final exam', rows: exam(xid('final')) },
    { name: 'Diagnostic', rows: exam(xid('diagnostic')) },
    { name: 'Attendance', rows: att },
  ];
}

function Exports({ x }: { x: Records }) {
  const { pick } = useI18n();
  const cohort = useCohortName();
  const stamp = new Date().toISOString().slice(0, 10);
  const sheets = workbook(x, cohort);
  const n = x.c.members.length;
  return (
    <Card className="mt-4 space-y-4 p-5">
      <div className="flex flex-wrap items-center gap-3"><span className="mr-auto font-semibold">{pick({ en: 'Exports', fr: 'Exports' })}</span>
        <Button disabled={!n} onClick={() => downloadXlsx(`cdo-results-${stamp}.xlsx`, sheets)}><FileSpreadsheet size={16} /> {pick({ en: 'Excel workbook (.xlsx)', fr: 'Classeur Excel (.xlsx)' })}</Button>
        <Link to="/record" className={cx('inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-raised', !n && 'pointer-events-none opacity-40')}><FileText size={16} /> {pick({ en: 'Participant records (PDF)', fr: 'Dossiers des participants (PDF)' })}</Link>
      </div>
      <p className="text-xs text-muted">{pick({ en: 'The workbook has six sheets: summary, activity grades, activity details with feedback, final exam, diagnostic and attendance. The PDF has one full record per participant (activities, attendance, exams, certificate); each name in the list below opens one record.', fr: 'Le classeur contient six feuilles : synthèse, notes des activités, détail des activités avec commentaires, examen final, diagnostic et présences. Le PDF contient un dossier complet par participant (activités, présences, examens, certificat) ; chaque nom ci-dessous ouvre un seul dossier.' })}</p>
      {n > 0 && <div className="flex flex-wrap gap-2 text-sm">{[...x.c.members].sort((a, b) => a.name.localeCompare(b.name)).map((m) => <Link key={m.id} to={`/record/${m.id}`} className="rounded-full border border-line px-3 py-1 hover:bg-raised">{m.name}</Link>)}</div>}
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm"><span className="mr-2 text-muted">{pick({ en: 'Single sheets as CSV:', fr: 'Feuilles seules en CSV :' })}</span>
        {sheets.map((s) => <Button key={s.name} variant="ghost" className="py-1 text-sm" disabled={!n} onClick={() => downloadCsv(`cdo-${s.name.toLowerCase().replace(/ /g, '-')}-${stamp}.csv`, s.rows.map((r) => r.map((v) => (v !== null && typeof v === 'object' ? v.v : v) ?? '')))}><Download size={14} /> {s.name}</Button>)}</div>
      <p className="text-xs text-muted">{pick({ en: `${n} approved participants. Files are made in your browser; nothing is sent anywhere.`, fr: `${n} participants validés. Les fichiers sont créés dans votre navigateur ; rien n’est envoyé ailleurs.` })}</p>
    </Card>
  );
}

/** Full participant record for the administration: one A4 record per participant, printed with “Save as PDF”. */
export function ParticipantRecordPage() {
  const { uid } = useParams();
  const { pick } = useI18n();
  const x = useRecords();
  const cohort = useCohortName();
  const list = [...x.c.members].filter((m) => !uid || m.id === uid).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="min-h-screen bg-stone-200 py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center gap-3 px-2 text-sm text-stone-800">
        <Link to="/admin/analytics" className="underline">← {pick({ en: 'Analytics and exports', fr: 'Analyses et exports' })}</Link>
        <span className="mr-auto">{list.length} {pick({ en: 'record(s)', fr: 'dossier(s)' })} · {pick({ en: 'In the print window choose “Save as PDF”.', fr: 'Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ».' })}</span>
        <button onClick={() => window.print()} disabled={!list.length} className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 font-semibold text-white disabled:opacity-40"><Printer size={16} /> {pick({ en: 'Download PDF', fr: 'Télécharger le PDF' })}</button>
      </div>
      {list.map((m) => <Record key={m.id} m={m} x={x} cohort={cohort} />)}
    </div>
  );
}

function Record({ m, x, cohort }: { m: Member; x: Records; cohort: string }) {
  const course = x.d.course; const c = courseById(course);
  const gs = activities.map((a) => ({ a, s: x.subOf(m.id, a.id), g: x.gradeOf(m.id, a.id), st: x.c.st(m, a.id) }));
  const graded = gs.filter((y): y is typeof y & { g: Grade } => !!y.g);
  const at = x.attendance(m.id);
  const exam = (e: ExamId) => { const r: Result | undefined = x.result(m.id, e); const p: Paper | undefined = paperOf(x.d.papers, `${m.id}__${e}`, r?.n ?? 1); return { r, p, tries: x.tries(m.id, e) }; };
  const fe = exam(xid('final')), dg = exam(xid('diagnostic'));
  const cert = x.cert(m.id);
  const ref = `PR-${m.id.slice(0, 6).toUpperCase()}`;
  return (
    <article className="exam-report mx-auto mb-8 max-w-[210mm] bg-white px-[16mm] py-[14mm] text-[10.5pt] leading-snug text-stone-900 shadow-lg print:mb-0 print:max-w-none print:p-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b-2 border-stone-900 pb-3">
        <div><div className="text-[9pt] font-semibold uppercase tracking-[0.18em] text-stone-600">UM6P · CDO</div>
          <div className="mt-1 text-[13pt] font-semibold">{c?.title.en ?? cohort}</div>{cohort !== c?.title.en && <div className="text-[9.5pt] text-stone-600">{cohort}</div>}</div>
        <div className="text-right text-[9pt] text-stone-600"><div>Reference</div><div className="font-mono text-[10pt] text-stone-900">{ref}</div><div className="mt-1">Issued {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</div></div>
      </header>
      <h1 className="mt-5 text-center text-[16pt] font-semibold tracking-wide">PARTICIPANT RECORD</h1>
      <p className="text-center text-[9.5pt] text-stone-600">Activities, attendance, examinations and certificate</p>

      <section className="mt-5 grid grid-cols-2 gap-x-8 gap-y-1 text-[10pt]">
        <Row k="Participant" v={m.name} /><Row k="Organisation" v={m.organisation || '—'} />
        <Row k="Email" v={m.email} /><Row k="Registered" v={m.createdAt ? day(m.createdAt.toMillis()) : '—'} />
      </section>

      <section className="mt-5 grid grid-cols-4 border border-stone-900 text-center">
        <Box k="Activities average" v={graded.length ? `${avg(graded.map((y) => y.g.grade))} / 20` : '—'} />
        <Box k="Attendance" v={at.rate === null ? '—' : `${at.rate}%`} />
        <Box k={fe.r?.comp ? 'Final exam (compensated)' : 'Final exam'} v={fe.r ? `${finalMark(fe.r)} / 20` : '—'} big />
        <Box k="Decision" v={fe.r ? (fe.r.passed ? 'PASSED' : 'NOT PASSED') : 'PENDING'} />
      </section>

      <h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">1. Activities</h2>
      <table className="mt-2 w-full border-collapse text-[9pt]">
        <thead><tr className="bg-stone-100"><Th>ID</Th><Th>Activity</Th><Th>Status</Th><Th>Submitted</Th><Th right>Grade</Th></tr></thead>
        <tbody>{gs.map(({ a, s, g, st }) => (
          <tr key={a.id} className="break-inside-avoid align-top"><Td>{bare(a.id)}</Td><Td><div>{a.title.en}</div>{g?.feedback && <div className="mt-0.5 text-stone-600"><i>{g.feedback}</i></div>}</Td>
            <Td>{g ? 'graded' : st === 'locked' ? 'not opened' : st.replace('-', ' ')}{s && attemptOf(s) > 1 ? ` · attempt ${attemptOf(s)}` : ''}</Td><Td>{day(s?.submittedAt?.toMillis()) || '—'}</Td><Td right>{g ? `${g.grade}/20` : '—'}</Td></tr>))}
          <tr className="break-inside-avoid bg-stone-100 font-semibold"><Td>{''}</Td><Td>{`${gs.filter((y) => y.s?.status === 'submitted').length} of ${gs.length} submitted · ${graded.length} graded`}</Td><Td>{''}</Td><Td>{''}</Td><Td right>{graded.length ? `${avg(graded.map((y) => y.g.grade))}/20` : '—'}</Td></tr></tbody>
      </table>

      <h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">2. Attendance</h2>
      <p className="mt-2 text-[10pt]">{at.held ? `${at.held} half-day session(s) recorded: ${at.present} present, ${at.late} late, ${at.absent} absent, ${at.excused} excused. Attendance rate ${at.rate}% (present or late).` : 'No attendance recorded.'}</p>

      <h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">3. Examinations</h2>
      <table className="mt-2 w-full border-collapse text-[9.5pt]">
        <thead><tr className="bg-stone-100"><Th>Examination</Th><Th right>Score</Th><Th right>Correct</Th><Th>Attempts</Th><Th>Result</Th></tr></thead>
        <tbody>
          <tr><Td>Diagnostic test (formative)</Td><Td right>{dg.r ? `${dg.r.score}/20` : '—'}</Td><Td right>{dg.r ? `${dg.r.correct}/${dg.r.total}` : '—'}</Td><Td>{dg.tries || '—'}</Td><Td>{dg.r ? 'not graded' : 'not taken'}</Td></tr>
          <tr><Td>Final examination{fe.p ? ` (${fe.p.questions.length} questions, ${fe.p.minutes} min)` : ''}</Td><Td right>{fe.r ? `${fe.r.score}/20` : '—'}</Td><Td right>{fe.r ? `${fe.r.correct}/${fe.r.total}` : '—'}</Td><Td>{fe.tries || '—'}</Td><Td>{fe.r ? `${fe.r.passed ? 'Passed' : 'Not passed'} (pass mark ${fe.r.passMark ?? passMarkOf(course)}/20)` : 'not taken'}</Td></tr>
        </tbody>
      </table>

      <h2 className="mt-5 border-b border-stone-400 pb-1 text-[11.5pt] font-semibold">4. Certificate</h2>
      <p className="mt-2 text-[10pt]">{cert ? <>Certificate <b className="font-mono">{cert.id}</b> issued on {cert.date}. Anyone can check it on the CDO verification page.</> : 'No certificate issued.'}</p>

      <section className="mt-8 grid grid-cols-2 gap-10 break-inside-avoid text-[10pt]">
        <div><div className="font-semibold">Trainer</div><div>Chakir El Mostapha</div><div className="mt-10 border-t border-stone-500 pt-1 text-[9pt] text-stone-600">Signature and date</div></div>
        <div><div className="font-semibold">Program administration</div><div className="text-stone-600">Received and recorded</div><div className="mt-[3.2rem] border-t border-stone-500 pt-1 text-[9pt] text-stone-600">Stamp, signature and date</div></div>
      </section>
      <footer className="mt-6 border-t border-stone-300 pt-2 text-[8pt] text-stone-500">Confidential · generated by CDO from the platform records. Reference {ref}.</footer>
    </article>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div className="flex gap-2 border-b border-dotted border-stone-300 py-0.5"><span className="w-28 shrink-0 text-stone-600">{k}</span><span className="font-medium">{v}</span></div>;
const Box = ({ k, v, big }: { k: string; v: string; big?: boolean }) => <div className="border-l border-stone-900 px-2 py-2 first:border-l-0"><div className="text-[8.5pt] uppercase tracking-wide text-stone-600">{k}</div><div className={big ? 'text-[16pt] font-semibold' : 'text-[12pt] font-semibold'}>{v}</div></div>;
const Th = ({ children, right }: { children: React.ReactNode; right?: boolean }) => <th className={`border border-stone-400 px-1.5 py-1 font-semibold ${right ? 'text-right' : 'text-left'}`}>{children}</th>;
const Td = ({ children, right }: { children: React.ReactNode; right?: boolean }) => <td className={`border border-stone-300 px-1.5 py-1 ${right ? 'text-right tabular-nums' : ''}`}>{children}</td>;
