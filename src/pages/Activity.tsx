import { bare } from '../lib/space';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TeamChats } from './Messages';
import LabFrame from '../components/LabFrame';
import { createPortal } from 'react-dom';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download, ExternalLink, EyeOff, FileText, FolderLock, Lock, RotateCcw, Save, Send, Wrench } from 'lucide-react';
import { toneOf } from '../lib/theme';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { activityById } from '../data/activities';
import { moduleById } from '../data/courses';
import { Button, Callout, Card, Chip, EmptyState, Hero, StatusChip, cx } from '../components/ui';
import { Clock, Gauge } from 'lucide-react';
import { ContentRenderer, tocOf, type Answers } from '../components/Content';
import { notifyProf, parseAnswers, saveSubmission, startNewAttempt, useCol, useKey, type Allowance, type HistoryEntry } from '../lib/data';
import { authMessage } from '../lib/auth';
import { checkOne, questionsOf, type KeyItem } from '../lib/autocheck';

// Answers are saved in Firestore (submissions/{uid}__{activityId}), never in browser storage.
// Drafts save automatically a few seconds after the last change, and with the Save button.

export default function ActivityPage() {
  const { courseId = 'cdo-5day', activityId = '' } = useParams();
  // ?s=section-id: open the page at that section (links from other activities).
  const [search] = useSearchParams();
  const section = search.get('s');
  useEffect(() => { if (!section) return; const t = setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300); return () => clearTimeout(t); }, [section, activityId]);
  const { t, pick, pickS, lang } = useI18n();
  const { statuses, submissions, uid, role, grades, release, myActIds } = useSession();
  const a = activityById(activityId);
  const mine = submissions.find((x) => x.activityId === activityId && x.uid === uid);
  const [answers, setAnswers] = useState<Answers>(() => (role === 'participant' ? parseAnswers(mine) : {}));
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const loadedFor = useRef<string | null>(null);
  const myGrade = role === 'participant' ? grades.find((g) => g.activityId === activityId && g.released && mine?.status === 'submitted' && (g.attempt ?? 1) === (mine?.attempt ?? 1)) : undefined;
  const allowances = useCol<Allowance>('allowance', role === 'participant' && !!uid, uid);
  const myHistory = useCol<HistoryEntry>('history', role === 'participant' && !!uid, uid).filter((h) => h.activityId === activityId);
  const allow = allowances.find((x) => x.activityId === activityId);
  const attemptNo = mine?.attempt ?? 1;
  const canRetry = !!allow && mine?.status === 'submitted' && (allow.max === 0 || attemptNo < allow.max);
  const [retryErr, setRetryErr] = useState('');
  const [asked, setAsked] = useState(false);
  const prof = role === 'professor';
  const [showKey, setShowKey] = useState(false);
  const key = useKey(activityId, (role === 'participant' || prof) && !!activityById(activityId)?.hasKey, `${statuses[activityId]}|${JSON.stringify(release)}|${myGrade?.gradedAt?.toMillis() ?? ''}|${allow?.max ?? ''}|${mine?.status ?? ''}`);
  const keyUrl = key?.url ?? '';
  const keyItems = key?.items && Object.keys(key.items).length ? key.items : undefined;
  // The professor sees the key only when they open it; participants only once it is released (the rules decide).
  const corrections = prof ? (showKey ? keyItems : undefined) : keyItems;
  // Once the correction is released, the participant sees whether each answer is right, as the professor does in Grading.
  const myVerdicts = useMemo(() => {
    const act = activityById(activityId);
    if (prof || !corrections || !act?.content) return undefined;
    return Object.fromEntries(questionsOf(act.content).map((q) => [q.id, checkOne(q, answers[q.id], corrections[q.id] as KeyItem | undefined)]));
  }, [prof, corrections, activityId, answers]);
  // Load my saved answers once they arrive from Firestore.
  useEffect(() => {
    if (role !== 'participant' || !mine || loadedFor.current === activityId) return;
    loadedFor.current = activityId; setAnswers(parseAnswers(mine)); setDirty(false);
  }, [mine, activityId, role]);
  const canSave = role === 'participant' && !!uid && statuses[activityId] !== 'locked' && mine?.status !== 'submitted';
  const persist = useCallback(async (submit: boolean) => {
    if (!canSave || !uid) return;
    try {
      await saveSubmission(uid, activityId, answers, submit, mine?.attempt ?? 1);
      setDirty(false); setSaveErr('');
      setSaved(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch (e) { setSaveErr((e as { code?: string }).code ?? String(e)); }
  }, [canSave, uid, activityId, answers, mine?.attempt]);
  useEffect(() => { if (!dirty) return; const id = setTimeout(() => void persist(false), 4000); return () => clearTimeout(id); }, [dirty, persist]);
  if (!a) return <Navigate to={`/course/${courseId}`} replace />;
  if (role === 'participant' && !myActIds.has(a.id)) return (
    <Card className="mx-auto mt-8 max-w-read p-8 text-center">
      <Lock className="mx-auto text-muted" size={28} aria-hidden />
      <div className="mt-3 text-lg font-semibold">{pick({ en: 'This activity is not part of your course', fr: 'Cette activité ne fait pas partie de votre cours' })}</div>
      <p className="mt-1 text-sm text-muted">{pick({ en: 'Ask the professor if you think you should have it.', fr: 'Demandez au professeur si vous pensez devoir y accéder.' })}</p>
      <Link to="/activities" className="mt-4 inline-block text-sm font-semibold text-accent">{pick({ en: 'My activities', fr: 'Mes activités' })} →</Link>
    </Card>);
  const m = moduleById(a.moduleId)!;
  const status = statuses[a.id] ?? 'locked';
  const locked = status === 'locked';
  const readOnly = ['submitted', 'under-evaluation', 'corrected', 'completed'].includes(status);
  const hasQuestions = !!a.content?.some(function has(b): boolean { return b.type === 'question' || (b.type === 'step' && b.blocks.some(has)); });
  const toc = a.content ? tocOf(a.content) : [];

  const onAnswer = (id: string, v: unknown) => {
    setAnswers((p) => ({ ...p, [id]: v }));
    setDirty(true); setSaved(null);
  };
  const save = () => void persist(false);
  const submit = () => { setConfirm(false); void persist(true); };
  const submittedAt = mine?.submittedAt ? mine.submittedAt.toDate().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : null;

  return (
    <>
      <Link to={`/course/${courseId}/module/${m.id}`} className="mb-3 inline-block text-sm text-muted hover:text-accent">← {m.id} · {pick(m.title)}</Link>
      <Hero tone={m.id}>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-white/20 px-3 py-1 font-mono backdrop-blur">{bare(a.id)}</span>
          <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur">{t(`k_${a.kind}` as never)} · {t(`m_${a.mode}` as never)}</span>
        </div>
        <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{pick(a.title)}</h1>
        <p className="mt-2 max-w-xl text-white/90">{pick(a.summary)}</p>
        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-white/90">
          <span className="flex items-center gap-1.5"><Clock size={16} /> {pick(a.time)}</span>
          {a.level && <span className="flex items-center gap-1.5"><Gauge size={16} /> {pick(a.level)}</span>}
          <StatusChip status={status} />
        </div>
      </Hero>

      {locked ? (
        <Card className="flex max-w-read items-start gap-4 p-6"><Lock className="mt-1 shrink-0 text-muted" /><div><div className="font-semibold">{t('locked')}</div><p className="text-sm text-muted">{t('lockedText')}</p></div></Card>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_15rem]">
          <div className="min-w-0">
            <DocsCard activityId={a.id} moduleId={a.moduleId} />
            <TeamChats aid={a.id} />
            {(a.tools.length > 0 || a.files.length > 0) && (
              <div className="mb-6 grid max-w-read gap-4 sm:grid-cols-2">
                {a.tools.length > 0 && <Card className="p-4"><div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Wrench size={16} /> {t('tools')}</div><div className="flex flex-wrap gap-1.5">{a.tools.map((x) => <Chip key={x}>{pickS(x)}</Chip>)}</div></Card>}
                {a.files.length > 0 && <Card className="p-4"><div className="mb-2 text-sm font-semibold">{t('supportFiles')}</div><ul className="space-y-1.5">{a.files.map((f) => (
                  <li key={f.path}><a href={f.path} download className="flex items-center gap-2 text-sm hover:text-accent"><Download size={15} className="shrink-0 text-accent" /><span className="truncate font-mono text-[13px]">{f.name}</span><span className="ml-auto shrink-0 text-xs text-muted">{f.size}</span></a></li>))}</ul></Card>}
              </div>
            )}
            {a.hasKey && !prof && !corrections && !/^https:\/\//.test(keyUrl) && <div className="mb-4 flex max-w-read items-center gap-2 rounded-lg bg-raised px-3 py-2 text-sm text-muted"><EyeOff size={16} className="shrink-0" /> {t('answerKeyHidden')}</div>}
            {a.hasKey && prof && (
              <Card className="mb-4 max-w-read border-amber-500/40 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1"><div className="font-semibold">{pick({ en: 'Answer key (only you see it)', fr: 'Corrigé (vous seul le voyez)' })}</div>
                    <div className="text-sm text-muted">{keyItems ? pick({ en: 'Shows the expected answer under each question. Participants see it only after you release the correction.', fr: 'Affiche la réponse attendue sous chaque question. Les participants ne la voient qu’après la publication de la correction.' }) : pick({ en: 'No answer key loaded for this activity yet. Load the private file in Settings → Answer keys.', fr: 'Aucun corrigé chargé pour cette activité. Chargez le fichier privé dans Paramètres → Corrigés.' })}</div></div>
                  {keyItems && <Button variant={showKey ? 'secondary' : 'primary'} onClick={() => setShowKey(!showKey)}>{showKey ? pick({ en: 'Hide the answers', fr: 'Masquer les réponses' }) : pick({ en: 'Show the answers', fr: 'Afficher les réponses' })}</Button>}
                </div>
                {showKey && key?.notes && pick(key.notes) && <div className="mt-3 border-t border-line pt-3 text-sm"><div className="mb-1 font-semibold">{pick({ en: 'Debrief notes', fr: 'Notes de débriefing' })}</div><p className="whitespace-pre-line text-muted">{pick(key.notes)}</p></div>}
                {showKey && /^https:\/\//.test(keyUrl) && <a href={keyUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-accent">{pick({ en: 'Open the full key', fr: 'Ouvrir le corrigé complet' })} <ExternalLink size={15} /></a>}
              </Card>)}
            {role === 'professor' && hasQuestions && <div className="mb-4 max-w-read rounded-lg bg-raised px-3 py-2 text-sm text-muted">{pick({ en: 'Professor preview: you see every activity, open or not. What you type here is not saved.', fr: 'Aperçu professeur : vous voyez toutes les activités, ouvertes ou non. Ce que vous saisissez ici n’est pas enregistré.' })}</div>}
            {myGrade && (
              <Card className="mb-4 max-w-read border-ok/40 p-5">
                <div className="flex flex-wrap items-baseline gap-3"><span className="font-semibold">{pick({ en: 'Your grade', fr: 'Votre note' })}</span><span className="text-3xl font-semibold tabular-nums text-ok">{myGrade.grade}<span className="text-base text-muted"> / 20</span></span></div>
                {myGrade.feedback && <p className="mt-2 whitespace-pre-line text-sm"><b>{pick({ en: 'Professor’s comment:', fr: 'Commentaire du professeur :' })}</b> {myGrade.feedback}</p>}
              </Card>)}
            {!prof && (corrections || /^https:\/\//.test(keyUrl)) && (
              <Card className="mb-4 max-w-read border-ok/40 p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <CheckCircle2 className="shrink-0 text-ok" />
                  <div className="min-w-0 flex-1"><div className="font-semibold">{pick({ en: 'Correction available', fr: 'Correction disponible' })}</div><div className="text-sm text-muted">{corrections ? pick({ en: 'The professor released the correction. Under each of your answers you now see whether it is correct (✓), partly correct, or to review (✗), followed by the expected answer and why.', fr: 'Le professeur a publié la correction. Sous chacune de vos réponses, vous voyez maintenant si elle est correcte (✓), partiellement correcte ou à revoir (✗), puis la réponse attendue et son explication.' }) : pick({ en: 'The professor released the answer key for this activity.', fr: 'Le professeur a publié le corrigé de cette activité.' })}</div></div>
                  {/^https:\/\//.test(keyUrl) && <a href={keyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">{pick({ en: 'Open the full key', fr: 'Ouvrir le corrigé complet' })} <ExternalLink size={15} /></a>}
                </div>
                {key?.notes && pick(key.notes) && <div className="mt-4 border-t border-line pt-3 text-sm"><div className="mb-1 font-semibold">{pick({ en: 'Debrief: what to remember', fr: 'Débriefing : à retenir' })}</div><p className="whitespace-pre-line text-muted">{pick(key.notes)}</p></div>}
              </Card>)}
            {submittedAt && <Callout tone="checkpoint" title={t('submittedTitle')}>{t('submittedText', { time: submittedAt })}</Callout>}
            {role === 'participant' && (attemptNo > 1 || allow || myHistory.length > 0) && (
              <Card className="mb-4 flex max-w-read flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1 text-sm"><div className="font-semibold">{pick({ en: `Attempt ${attemptNo}`, fr: `Tentative ${attemptNo}` })}{allow ? (allow.max === 0 ? pick({ en: ' · unlimited attempts', fr: ' · tentatives illimitées' }) : pick({ en: ` of ${allow.max}`, fr: ` sur ${allow.max}` })) : ''}</div>
                  {myHistory.length > 0 && <div className="text-muted">{pick({ en: 'Earlier attempts are kept by the professor.', fr: 'Les tentatives précédentes sont conservées par le professeur.' })} ({myHistory.length})</div>}
                  {retryErr && <div role="alert" className="text-red-600">{retryErr}</div>}</div>
                {canRetry && mine && !a.lab && <Button onClick={() => { setRetryErr(''); startNewAttempt(mine).catch((e) => setRetryErr(String(e.code ?? e))); }}><RotateCcw size={16} /> {pick({ en: `Start attempt ${attemptNo + 1}`, fr: `Commencer la tentative ${attemptNo + 1}` })}</Button>}
              </Card>)}
            {role === 'participant' && mine?.status === 'submitted' && !canRetry && uid && (
              <div className="mb-4 flex max-w-read flex-wrap items-center gap-3 rounded-lg border border-line px-3 py-2 text-sm">
                <span className="min-w-0 flex-1 text-muted">{pick({ en: 'Need to change your answers? Ask the professor for another attempt.', fr: 'Besoin de modifier vos réponses ? Demandez une nouvelle tentative au professeur.' })}</span>
                <Button variant="secondary" className="py-1" disabled={asked} onClick={() => { setAsked(true); void notifyProf(uid, 'request', { en: `asks for another attempt at ${a.id}`, fr: `demande une nouvelle tentative pour ${a.id}` }, `/admin/grading?s=${encodeURIComponent(mine.id)}`, a.id); }}>
                  {asked ? pick({ en: 'Request sent', fr: 'Demande envoyée' }) : pick({ en: 'Ask for another attempt', fr: 'Demander une nouvelle tentative' })}</Button>
              </div>)}
            {a.lab ? <LabFrame a={a} courseId={courseId} locked={locked} />
              : a.content ? <ContentRenderer blocks={a.content} answers={answers} onAnswer={onAnswer} readOnly={readOnly} corrections={corrections} verdicts={myVerdicts} />
              : <div className="max-w-read"><EmptyState><FileText className="mx-auto mb-2" />{t('onlineSoon', { n: 3 })}</EmptyState></div>}
            {hasQuestions && !readOnly && (
              <div className="sticky bottom-0 z-10 mt-8 flex max-w-read flex-wrap items-center gap-3 border-t border-line bg-bg/95 py-3 backdrop-blur">
                <span className={cx('mr-auto hidden text-sm sm:inline', saveErr ? 'text-red-600' : 'text-muted')}>{saveErr ? authMessage(saveErr, lang) : saved ? `${t('draftSaved')} · ${saved}` : dirty ? pick({ en: 'Saving soon…', fr: 'Enregistrement bientôt…' }) : mine ? pick({ en: 'All changes saved', fr: 'Tout est enregistré' }) : t('draftNotSaved')}</span>
                <Button variant="secondary" className="flex-1 sm:flex-none" disabled={!canSave} onClick={save}><Save size={16} /> <span className="sm:hidden">{t('saveShort')}</span><span className="hidden sm:inline">{t('saveDraft')}</span></Button>
                <Button className="flex-1 sm:flex-none" disabled={!canSave} onClick={() => setConfirm(true)}><Send size={16} /> {t('submit')}</Button>
              </div>
            )}
          </div>
          {toc.length > 0 && (
            <aside className="hidden lg:block"><div className="sticky top-24"><div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{t('onThisPage')}</div>
              <ul className="space-y-1 border-l border-line text-sm">{toc.map((h) => <li key={h.id}><a href={`#${h.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(h.id!)?.scrollIntoView({ behavior: 'smooth' }); }} className="-ml-px block border-l border-transparent pl-3 text-muted hover:border-accent hover:text-ink">{pick(h.text)}</a></li>)}</ul>
            </div></aside>
          )}
        </div>
      )}

      {confirm && createPortal(
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="sub-title">
          <Card className="w-full max-w-md p-6">
            <h2 id="sub-title" className="text-lg font-semibold">{t('submitConfirmTitle')}</h2>
            <p className="mt-2 text-sm text-muted">{t('submitConfirmText')}</p>
            <div className="mt-6 flex justify-end gap-3"><Button variant="secondary" onClick={() => setConfirm(false)}>{t('cancel')}</Button><Button onClick={submit}>{t('confirmSubmit')}</Button></div>
          </Card>
        </div>, document.body,
      )}
    </>
  );
}

function DocsCard({ activityId, moduleId }: { activityId: string; moduleId: string }) {
  const { t, pick } = useI18n();
  const { docLinks, role, linkShared } = useSession();
  const raw = docLinks[activityId] ?? '';
  const hiddenNote = role === 'professor' && raw && !linkShared('docs', activityId);
  const url = /^https:\/\//.test(raw) ? raw : '';
  return (
    <Card className="mb-4 flex max-w-read flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white', toneOf(moduleId).grad)}><FolderLock size={22} /></span>
      <div className="min-w-0 flex-1"><div className="font-semibold">{t('handoutTitle')}</div><div className="text-sm text-muted">{t('handoutText')}</div>{hiddenNote && <div className="mt-1 text-xs font-semibold text-red-600">{pick({ en: 'Not shared with participants (Settings)', fr: 'Non partagé avec les participants (Paramètres)' })}</div>}</div>
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">{t('openHandout')} <ExternalLink size={15} /></a>
        : <span className="text-sm text-muted">{t('slidesNotSet')}</span>}
    </Card>
  );
}
