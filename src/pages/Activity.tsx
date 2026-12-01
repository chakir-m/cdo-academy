import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Download, ExternalLink, EyeOff, FileText, FolderLock, Lock, Save, Send, Wrench } from 'lucide-react';
import { toneOf } from '../lib/theme';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { activityById } from '../data/activities';
import { moduleById } from '../data/courses';
import { Button, Callout, Card, Chip, EmptyState, Hero, StatusChip, cx } from '../components/ui';
import { Clock, Gauge } from 'lucide-react';
import { ContentRenderer, tocOf, type Answers } from '../components/Content';

// Draft answers live in memory only (never in browser storage). In phase 4 they autosave to Firestore.
const drafts: Record<string, Answers> = {};

export default function ActivityPage() {
  const { courseId = 'cdo-5day', activityId = '' } = useParams();
  const { t, pick, pickS } = useI18n();
  const { statuses, setStatus } = useSession();
  const a = activityById(activityId);
  const [answers, setAnswers] = useState<Answers>(() => drafts[activityId] ?? {});
  const [saved, setSaved] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  if (!a) return <Navigate to={`/course/${courseId}`} replace />;
  const m = moduleById(a.moduleId)!;
  const status = statuses[a.id] ?? 'locked';
  const locked = status === 'locked';
  const readOnly = ['submitted', 'under-evaluation', 'corrected', 'completed'].includes(status);
  const hasQuestions = !!a.content?.some(function has(b): boolean { return b.type === 'question' || (b.type === 'step' && b.blocks.some(has)); });
  const toc = a.content ? tocOf(a.content) : [];

  const onAnswer = (id: string, v: unknown) => {
    setAnswers((p) => { const n = { ...p, [id]: v }; drafts[a.id] = n; return n; });
    setSaved(null);
    if (status === 'available') setStatus(a.id, 'in-progress');
  };
  const save = () => setSaved(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const submit = () => {
    setConfirm(false);
    setStatus(a.id, 'submitted');
    setSubmittedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  return (
    <>
      <Link to={`/course/${courseId}/module/${m.id}`} className="mb-3 inline-block text-sm text-muted hover:text-accent">← {m.id} · {pick(m.title)}</Link>
      <Hero tone={m.id}>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-white/20 px-3 py-1 font-mono backdrop-blur">{a.id}</span>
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
            {(a.tools.length > 0 || a.files.length > 0) && (
              <div className="mb-6 grid max-w-read gap-4 sm:grid-cols-2">
                {a.tools.length > 0 && <Card className="p-4"><div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Wrench size={16} /> {t('tools')}</div><div className="flex flex-wrap gap-1.5">{a.tools.map((x) => <Chip key={x}>{pickS(x)}</Chip>)}</div></Card>}
                {a.files.length > 0 && <Card className="p-4"><div className="mb-2 text-sm font-semibold">{t('supportFiles')}</div><ul className="space-y-1.5">{a.files.map((f) => (
                  <li key={f.path}><a href={f.path} download className="flex items-center gap-2 text-sm hover:text-accent"><Download size={15} className="shrink-0 text-accent" /><span className="truncate font-mono text-[13px]">{f.name}</span><span className="ml-auto shrink-0 text-xs text-muted">{f.size}</span></a></li>))}</ul></Card>}
              </div>
            )}
            {a.hasKey && <div className="mb-4 flex max-w-read items-center gap-2 rounded-lg bg-raised px-3 py-2 text-sm text-muted"><EyeOff size={16} className="shrink-0" /> {t('answerKeyHidden')}</div>}
            {submittedAt && <Callout tone="checkpoint" title={t('submittedTitle')}>{t('submittedText', { time: submittedAt })}</Callout>}
            {a.content ? <ContentRenderer blocks={a.content} answers={answers} onAnswer={onAnswer} readOnly={readOnly} />
              : <div className="max-w-read"><EmptyState><FileText className="mx-auto mb-2" />{t('onlineSoon', { n: 3 })}</EmptyState></div>}
            {hasQuestions && !readOnly && (
              <div className="sticky bottom-0 z-10 mt-8 flex max-w-read flex-wrap items-center gap-3 border-t border-line bg-bg/95 py-3 backdrop-blur">
                <span className="mr-auto hidden text-sm text-muted sm:inline">{saved ? `${t('draftSaved')} · ${saved}` : t('draftNotSaved')}</span>
                <Button variant="secondary" className="flex-1 sm:flex-none" onClick={save}><Save size={16} /> <span className="sm:hidden">{t('saveShort')}</span><span className="hidden sm:inline">{t('saveDraft')}</span></Button>
                <Button className="flex-1 sm:flex-none" onClick={() => setConfirm(true)}><Send size={16} /> {t('submit')}</Button>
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
  const { t } = useI18n();
  const { docLinks } = useSession();
  const raw = docLinks[activityId] ?? '';
  const url = /^https:\/\//.test(raw) ? raw : '';
  return (
    <Card className="mb-4 flex max-w-read flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white', toneOf(moduleId).grad)}><FolderLock size={22} /></span>
      <div className="min-w-0 flex-1"><div className="font-semibold">{t('handoutTitle')}</div><div className="text-sm text-muted">{t('handoutText')}</div></div>
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">{t('openHandout')} <ExternalLink size={15} /></a>
        : <span className="text-sm text-muted">{t('slidesNotSet')}</span>}
    </Card>
  );
}
