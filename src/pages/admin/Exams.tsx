import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, ClipboardCheck, FileText, Lock, RotateCcw, Unlock } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';
import { activities } from '../../data/activities';
import { courseById } from '../../data/courses';
import { DONE } from '../../lib/progress';
import { statusOf, type Member } from '../../lib/data';
import { Button, Card, PageHeader, Stat, cx } from '../../components/ui';
import {
  BLUEPRINT, EXAMS, issueCertificate, markAll, minutesOf, passMarkOf, preparePapers, releaseResults, resetAttempt, revokeCertificate, setExamCfg,
  useBank, useMine, useOne, type Attempt, type Certificate, type ExamCfg, type ExamId, type Paper, type Result,
} from '../../lib/exam';
import type { L10n } from '../../data/types';

const NAMES: Record<ExamId, L10n> = { diagnostic: { en: 'Monday diagnostic', fr: 'Diagnostic du lundi' }, final: { en: 'Final exam', fr: 'Examen final' } };
const errText = (e: unknown) => String((e as { code?: string }).code ?? e);

/** Everything the professor needs about exams, live from Firestore. */
export function useExamData() {
  const { uid, members } = useSession();
  const cfg = useOne<ExamCfg & { id: string }>('config/exam') ?? undefined;
  const papers = useMine<Paper>('papers', uid, true);
  const attempts = useMine<Attempt>('attempts', uid, true);
  const results = useMine<Result>('results', uid, true);
  const certs = useMine<Certificate>('certificates', uid, true);
  const course = cfg?.final?.course ?? 'cdo-5day';
  return { cfg, papers, attempts, results, certs, members, course };
}

export function AdminExams() {
  const { pick } = useI18n();
  const bank = useBank(true);
  const d = useExamData();
  return (
    <>
      <PageHeader title={pick({ en: 'Exams', fr: 'Examens' })}>{pick({ en: 'Open an exam, prepare one paper per participant, then mark and release. Correct answers never reach participants before you release their result.', fr: 'Ouvrez un examen, préparez une copie par participant, puis corrigez et publiez. Les bonnes réponses n’arrivent jamais chez les participants avant la publication de leur résultat.' })}</PageHeader>
      {bank.length === 0 && <Card className="mb-4 max-w-read border-warn/40 p-5 text-sm"><b>{pick({ en: 'The question bank is not imported yet.', fr: 'La banque de questions n’est pas encore importée.' })}</b> {pick({ en: 'Load the private import file in', fr: 'Chargez le fichier d’import privé dans' })} <Link to="/admin/settings" className="font-semibold text-accent underline">{pick({ en: 'Settings', fr: 'Paramètres' })}</Link>.</Card>}
      <div className="space-y-6">{EXAMS.map((e) => <ExamPanel key={e} examId={e} bank={bank} d={d} />)}</div>
    </>
  );
}

function ExamPanel({ examId, bank, d }: { examId: ExamId; bank: ReturnType<typeof useBank>; d: ReturnType<typeof useExamData> }) {
  const { pick } = useI18n();
  const [msg, setMsg] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(id); }, []);
  const open = !!d.cfg?.[examId]?.open;
  const idOf = (m: Member) => `${m.id}__${examId}`;
  const paperIds = new Set(d.papers.filter((p) => p.examId === examId).map((p) => p.id));
  const missing = d.members.filter((m) => !paperIds.has(idOf(m)));
  const resultsHere = d.results.filter((r) => r.examId === examId && d.members.some((m) => m.id === r.uid));
  const unreleased = resultsHere.filter((r) => !r.released);
  const finished = d.attempts.filter((a) => a.examId === examId && d.members.some((m) => m.id === a.uid)).filter((a) => {
    const p = d.papers.find((x) => x.id === a.id);
    return a.status === 'submitted' || (a.startedAt && p && now > a.startedAt.toMillis() + p.minutes * 60000);
  });
  const toMark = finished.filter((a) => !resultsHere.some((r) => r.id === a.id));
  const run = async (label: L10n, p: () => Promise<unknown>) => { setMsg('…'); try { const n = await p(); setMsg(`${pick(label)}${typeof n === 'number' ? ` (${n})` : ''}`); } catch (e) { setMsg(errText(e)); } };
  const avg = resultsHere.length ? Math.round((resultsHere.reduce((s, r) => s + r.score, 0) / resultsHere.length) * 10) / 10 : null;
  const passRate = resultsHere.length ? Math.round((resultsHere.filter((r) => r.passed).length / resultsHere.length) * 100) : null;
  const course = courseById(d.course);
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line bg-raised/60 px-4 py-3">
        <ClipboardCheck size={18} className="text-accent" />
        <span className="flex-1 font-semibold">{pick(NAMES[examId])} <span className="font-normal text-muted">· {examId === 'diagnostic' ? pick({ en: '10 questions · 15 min · not graded', fr: '10 questions · 15 min · non noté' }) : `${(BLUEPRINT[d.course] ?? []).reduce((a, b) => a + b, 0)} questions · ${minutesOf('final', d.course)} min · ${pick({ en: 'pass mark', fr: 'seuil' })} ${passMarkOf(d.course)}/20`}</span></span>
        <Button variant={open ? 'secondary' : 'primary'} className="py-1.5" onClick={() => void run(open ? { en: 'Closed', fr: 'Fermé' } : { en: 'Opened', fr: 'Ouvert' }, () => setExamCfg({ [examId]: { open: !open } }))}>{open ? <><Lock size={15} /> {pick({ en: 'Close', fr: 'Fermer' })}</> : <><Unlock size={15} /> {pick({ en: 'Open', fr: 'Ouvrir' })}</>}</Button>
      </div>
      <div className="space-y-4 p-4">
        {examId === 'final' && (
          <label className="flex flex-wrap items-center gap-2 text-sm"><span className="font-medium">{pick({ en: 'Paper format', fr: 'Format de la copie' })}</span>
            <select value={d.course} onChange={(e) => void run({ en: 'Saved', fr: 'Enregistré' }, () => setExamCfg({ final: { course: e.target.value } }))} className="rounded-lg border border-line bg-bg px-2 py-1.5">
              <option value="cdo-5day">{pick({ en: '5-day program: 40 questions, Core and Deep-dive, 60 min', fr: 'Programme 5 jours : 40 questions, Core et Deep-dive, 60 min' })}</option>
              <option value="cdo-exec">{pick({ en: 'Executive certificate: 20 Core questions, 30 min', fr: 'Certificat exécutif : 20 questions Core, 30 min' })}</option>
            </select>
            <span className="text-xs text-muted">{pick({ en: 'Applies to papers prepared from now on.', fr: 'S’applique aux copies préparées à partir de maintenant.' })} {course ? pick(course.title) : ''}</span>
          </label>)}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" disabled={!bank.length || !missing.length} onClick={() => void run({ en: 'Papers prepared', fr: 'Copies préparées' }, () => preparePapers(bank, missing.map((m) => m.id), paperIds, examId, d.course))}>{pick({ en: 'Prepare papers', fr: 'Préparer les copies' })} ({missing.length})</Button>
          <Button variant="secondary" disabled={!bank.length || !toMark.length} onClick={() => void run({ en: 'Marked', fr: 'Corrigés' }, () => markAll(bank, toMark, d.papers, examId, d.course))}>{pick({ en: 'Mark finished attempts', fr: 'Corriger les copies terminées' })} ({toMark.length})</Button>
          <Button disabled={!unreleased.length} onClick={() => void run({ en: 'Results released', fr: 'Résultats publiés' }, () => releaseResults(examId, unreleased.map((r) => r.id), true).then(() => unreleased.length))}>{pick({ en: 'Release results', fr: 'Publier les résultats' })} ({unreleased.length})</Button>
          <Link to={`/report/${examId}`} className={cx('inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-raised', !resultsHere.length && 'pointer-events-none opacity-40')}><FileText size={16} /> {pick({ en: 'Exam reports (PDF)', fr: 'Rapports d’examen (PDF)' })} ({resultsHere.length})</Link>
          {msg && <span className="text-sm text-muted" role="status">{msg}</span>}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={pick({ en: 'Papers ready', fr: 'Copies prêtes' })} value={`${d.members.length - missing.length} / ${d.members.length}`} />
          <Stat label={pick({ en: 'Finished', fr: 'Terminées' })} value={finished.length} />
          <Stat label={pick({ en: 'Average', fr: 'Moyenne' })} value={avg === null ? '—' : `${avg}/20`} />
          <Stat label={pick({ en: 'Passed', fr: 'Réussite' })} value={passRate === null || examId === 'diagnostic' ? '—' : `${passRate}%`} />
        </div>
        {d.members.length === 0 ? <p className="text-sm text-muted">{pick({ en: 'No approved participant yet.', fr: 'Aucun participant validé pour le moment.' })}</p> : (
          <div className="overflow-x-auto rounded-lg border border-line"><table className="w-full min-w-[640px] text-sm">
            <thead className="bg-raised text-left"><tr><th className="px-3 py-2">{pick({ en: 'Participant', fr: 'Participant' })}</th><th className="px-3 py-2">{pick({ en: 'Paper', fr: 'Copie' })}</th><th className="px-3 py-2">{pick({ en: 'Status', fr: 'État' })}</th><th className="px-3 py-2">{pick({ en: 'Score', fr: 'Note' })}</th><th className="px-3 py-2" /></tr></thead>
            <tbody>{d.members.map((m) => {
              const id = idOf(m); const p = d.papers.find((x) => x.id === id); const a = d.attempts.find((x) => x.id === id); const r = d.results.find((x) => x.id === id);
              const end = a?.startedAt && p ? a.startedAt.toMillis() + p.minutes * 60000 : 0;
              const st = !a ? pick({ en: 'not started', fr: 'non commencé' }) : a.status === 'submitted' ? pick({ en: 'submitted', fr: 'soumis' }) : now > end ? pick({ en: 'time up', fr: 'temps écoulé' }) : pick({ en: `in progress · ${Math.max(0, Math.ceil((end - now) / 60000))} min left`, fr: `en cours · ${Math.max(0, Math.ceil((end - now) / 60000))} min restantes` });
              return (
                <tr key={m.id} className="border-t border-line">
                  <td className="px-3 py-2 font-medium">{m.name}</td>
                  <td className="px-3 py-2">{p ? <CheckCircle2 size={16} className="text-ok" /> : <span className="text-muted">—</span>}</td>
                  <td className="px-3 py-2 text-muted">{st}{a ? ` · ${Object.keys(a.answers ?? {}).length}/${p?.questions.length ?? '?'}` : ''}</td>
                  <td className="px-3 py-2 tabular-nums">{r ? <><b>{r.score}/20</b> <span className="text-xs text-muted">{r.released ? pick({ en: 'released', fr: 'publié' }) : pick({ en: 'not released', fr: 'non publié' })}</span></> : '—'}</td>
                  <td className="px-3 py-2 text-right">{r && <Link to={`/report/${examId}/${m.id}`} className="mr-2 inline-flex items-center gap-1 text-xs font-semibold text-accent"><FileText size={14} /> {pick({ en: 'Report', fr: 'Rapport' })}</Link>}{(a || r) && <Button variant="ghost" className="py-1 text-xs" onClick={() => { if (window.confirm(pick({ en: `Give ${m.name} a new attempt? Their answers and result for this exam are deleted and a new paper is drawn.`, fr: `Donner une nouvelle tentative à ${m.name} ? Ses réponses et son résultat pour cet examen sont supprimés et une nouvelle copie est tirée.` }))) void run({ en: 'Reset', fr: 'Réinitialisé' }, () => resetAttempt(id)); }}><RotateCcw size={14} /> {pick({ en: 'New attempt', fr: 'Nouvelle tentative' })}</Button>}</td>
                </tr>);
            })}</tbody>
          </table></div>)}
      </div>
    </Card>
  );
}

/** Certificates: eligible when every activity the professor opened is submitted and the final exam is passed. */
export function AdminCertificates() {
  const { pick } = useI18n();
  const d = useExamData();
  const { submissions, opened } = useSession();
  const [msg, setMsg] = useState('');
  const openActs = activities.filter((a) => opened[a.id]);
  const course = courseById(d.course);
  const rows = d.members.map((m) => {
    const done = openActs.filter((a) => DONE.includes(statusOf(true, submissions.find((x) => x.uid === m.id && x.activityId === a.id)))).length;
    const r = d.results.find((x) => x.id === `${m.id}__final`);
    const cert = d.certs.find((c) => c.uid === m.id);
    return { m, done, r, cert, eligible: done === openActs.length && !!r?.passed };
  });
  const run = async (p: Promise<unknown>, ok: L10n) => { setMsg('…'); try { await p; setMsg(pick(ok)); } catch (e) { setMsg(errText(e)); } };
  const issue = (m: Member) => run(issueCertificate({ uid: m.id, name: m.name, course: d.course, date: new Date().toISOString().slice(0, 10) }), { en: `Certificate issued to ${m.name}`, fr: `Certificat délivré à ${m.name}` });
  const eligible = rows.filter((x) => x.eligible && !x.cert);
  return (
    <>
      <PageHeader title={pick({ en: 'Certificates', fr: 'Certificats' })}>{pick({ en: `A participant is eligible when every open activity (${openActs.length}) is submitted and the final exam is passed. Issuing creates a number that anyone can check on the public verification page.`, fr: `Un participant est éligible quand chaque activité ouverte (${openActs.length}) est rendue et l’examen final réussi. Délivrer crée un numéro que chacun peut vérifier sur la page publique de vérification.` })}</PageHeader>
      <Card className="mb-4 flex flex-wrap items-center gap-3 p-4 text-sm">
        <Award size={18} className="text-accent" /><span className="mr-auto">{course ? pick(course.title) : ''}</span>
        <Button disabled={!eligible.length} onClick={() => void run(Promise.all(eligible.map((x) => issueCertificate({ uid: x.m.id, name: x.m.name, course: d.course, date: new Date().toISOString().slice(0, 10) }))), { en: `${eligible.length} certificates issued`, fr: `${eligible.length} certificats délivrés` })}>{pick({ en: 'Issue to all eligible', fr: 'Délivrer à tous les éligibles' })} ({eligible.length})</Button>
        <Link to="/verify" className="text-accent underline">{pick({ en: 'Public verification page', fr: 'Page publique de vérification' })}</Link>
        {msg && <span className="w-full text-muted" role="status">{msg}</span>}
      </Card>
      {rows.length === 0 ? <Card className="p-8 text-center text-muted">{pick({ en: 'No approved participant yet.', fr: 'Aucun participant validé pour le moment.' })}</Card> : (
      <Card className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
        <thead className="bg-raised text-left"><tr><th className="px-4 py-2">{pick({ en: 'Participant', fr: 'Participant' })}</th><th className="px-4 py-2">{pick({ en: 'Activities', fr: 'Activités' })}</th><th className="px-4 py-2">{pick({ en: 'Final exam', fr: 'Examen final' })}</th><th className="px-4 py-2">{pick({ en: 'Certificate', fr: 'Certificat' })}</th><th className="px-4 py-2" /></tr></thead>
        <tbody>{rows.map(({ m, done, r, cert, eligible: ok }) => (
          <tr key={m.id} className="border-t border-line">
            <td className="px-4 py-2 font-medium">{m.name}</td>
            <td className={cx('px-4 py-2 tabular-nums', done === openActs.length ? 'text-ok' : 'text-muted')}>{done} / {openActs.length}</td>
            <td className={cx('px-4 py-2 tabular-nums', r?.passed ? 'text-ok' : 'text-muted')}>{r ? `${r.score}/20` : '—'}</td>
            <td className="px-4 py-2 font-mono text-xs">{cert ? <Link to={`/verify/${cert.id}`} className="text-accent underline">{cert.id}</Link> : '—'}</td>
            <td className="px-4 py-2 text-right">{cert
              ? <Button variant="ghost" className="py-1 text-xs" onClick={() => { if (window.confirm(pick({ en: `Revoke certificate ${cert.id}? It will no longer verify.`, fr: `Révoquer le certificat ${cert.id} ? Il ne sera plus vérifiable.` }))) void run(revokeCertificate(cert.id), { en: 'Revoked', fr: 'Révoqué' }); }}>{pick({ en: 'Revoke', fr: 'Révoquer' })}</Button>
              : <Button variant={ok ? 'primary' : 'ghost'} className="py-1 text-xs" onClick={() => { if (ok || window.confirm(pick({ en: `${m.name} does not meet every requirement yet. Issue anyway?`, fr: `${m.name} ne remplit pas encore toutes les conditions. Délivrer quand même ?` }))) void issue(m); }}>{pick({ en: 'Issue', fr: 'Délivrer' })}</Button>}</td>
          </tr>))}</tbody>
      </table></Card>)}
    </>
  );
}
