import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { diagnosticCorrection, diagnosticPaper } from '../data/demo';
import { Button, ButtonLink, Card, PageHeader, cx } from '../components/ui';

const MINUTES = 15;

export function Exam() {
  const { t, pick } = useI18n();
  const { examAnswers, setExamAnswers } = useSession();
  const nav = useNavigate();
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(MINUTES * 60);
  useEffect(() => {
    if (!started || done) return;
    const id = setInterval(() => setLeft((s) => { if (s <= 1) { setDone(true); return 0; } return s - 1; }), 1000);
    return () => clearInterval(id);
  }, [started, done]);
  const q = diagnosticPaper[i];
  const total = diagnosticPaper.length;
  const answered = Object.keys(examAnswers).length;

  if (!started) return (
    <>
      <PageHeader title={t('examTitle')}>{t('examIntro')}</PageHeader>
      <Card className="max-w-read p-6">
        <div className="flex flex-wrap gap-6 text-sm"><span><b className="text-2xl tabular-nums">{total}</b> {t('questions')}</span><span><b className="text-2xl tabular-nums">{MINUTES}</b> min</span></div>
        <Button className="mt-6" onClick={() => { setExamAnswers({}); setStarted(true); }}>{t('examStart')}</Button>
      </Card>
    </>
  );
  if (done) return (
    <Card className="max-w-read p-6">
      <CheckCircle2 className="text-ok" size={32} />
      <h1 className="mt-3 text-2xl font-semibold">{t('examDone')}</h1>
      <p className="mt-2 text-muted">{t('examDoneText')}</p>
      <Button className="mt-6" onClick={() => nav('/results')}>{t('examSeeResults')}</Button>
    </Card>
  );
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_14rem]">
      <div className="max-w-read">
        <div className="mb-4 flex items-center justify-between text-sm text-muted">
          <span>{t('examQuestion', { n: i + 1, total })}</span>
          <span className={cx('flex items-center gap-1.5 rounded-full px-3 py-1 font-mono font-semibold tabular-nums', left < 120 ? 'bg-bad-soft text-bad' : 'bg-raised text-ink')} aria-live="polite"><Clock size={14} /> {mm}:{ss}</span>
        </div>
        <Card className="p-6">
          <h1 className="text-lg font-semibold leading-snug">{pick(q.stem)}</h1>
          <div className="mt-4 space-y-2">{q.options.map((o, k) => (
            <label key={k} className={cx('flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3', examAnswers[q.id] === k ? 'border-accent bg-accent-soft' : 'border-line hover:bg-raised')}>
              <input type="radio" name={q.id} checked={examAnswers[q.id] === k} onChange={() => setExamAnswers({ ...examAnswers, [q.id]: k })} className="mt-1 accent-[rgb(var(--accent))]" />
              <span><b className="mr-2 font-mono">{String.fromCharCode(65 + k)}</b>{pick(o)}</span>
            </label>))}</div>
        </Card>
        <div className="mt-4 flex justify-between gap-3">
          <Button variant="secondary" disabled={i === 0} onClick={() => setI(i - 1)}>{t('examPrev')}</Button>
          {i < total - 1 ? <Button onClick={() => setI(i + 1)}>{t('examNext')}</Button> : <Button onClick={() => setDone(true)}>{t('examFinish')}</Button>}
        </div>
      </div>
      <aside>
        <div className="mb-2 text-sm font-semibold">{t('examMap')} <span className="font-normal text-muted">· {t('examAnswered', { n: answered })}</span></div>
        <div className="grid grid-cols-5 gap-2">{diagnosticPaper.map((p, k) => (
          <button key={p.id} onClick={() => setI(k)} aria-label={t('examQuestion', { n: k + 1, total })} className={cx('h-10 rounded-lg border text-sm font-semibold tabular-nums', k === i ? 'border-accent ring-2 ring-accent/30' : 'border-line', examAnswers[p.id] !== undefined ? 'bg-accent text-accent-ink' : 'bg-surface')}>{k + 1}</button>))}</div>
      </aside>
    </div>
  );
}

export function Results() {
  const { t, pick } = useI18n();
  const { examAnswers } = useSession();
  const has = Object.keys(examAnswers).length > 0;
  const correct = diagnosticCorrection.filter((c) => examAnswers[c.id] === c.correct).length;
  const total = diagnosticPaper.length;
  const score = Math.round((correct / total) * 200) / 10;
  return (
    <>
      <PageHeader title={t('resultsTitle')}>{t('examTitle')}</PageHeader>
      {!has ? <Card className="max-w-read p-6"><p className="text-muted">{t('noneYet')}</p><ButtonLink to="/exam" className="mt-4">{t('examStart')}</ButtonLink></Card> : (
        <>
          <Card className="mb-6 flex max-w-read flex-wrap items-center gap-6 p-6">
            <div><div className="text-sm text-muted">{t('score')}</div><div className="text-4xl font-semibold tabular-nums">{score}<span className="text-lg text-muted"> {t('outOf20')}</span></div></div>
            <div className="text-sm"><div>{t('correctCount', { n: correct, total })}</div><div className={cx('mt-1 font-semibold', score >= 10 ? 'text-ok' : 'text-bad')}>{score >= 10 ? t('passed') : t('failed')}</div></div>
          </Card>
          <div className="max-w-read space-y-3">{diagnosticPaper.map((q, k) => {
            const c = diagnosticCorrection.find((x) => x.id === q.id)!;
            const mine = examAnswers[q.id];
            const ok = mine === c.correct;
            return (
              <Card key={q.id} className="p-5">
                <div className="flex gap-3">{ok ? <CheckCircle2 className="shrink-0 text-ok" /> : <XCircle className="shrink-0 text-bad" />}
                  <div className="min-w-0"><div className="font-semibold">{k + 1}. {pick(q.stem)}</div>
                    <div className="mt-2 grid gap-1 text-sm">
                      <div><span className="text-muted">{t('yourChoice')}: </span>{mine !== undefined ? pick(q.options[mine]) : '—'}</div>
                      {!ok && <div><span className="text-muted">{t('correctAnswer')}: </span><b>{pick(q.options[c.correct])}</b></div>}
                      <div className="mt-1 text-muted"><b className="text-ink">{t('why')}:</b> {pick(c.why)} <span className="whitespace-nowrap">({t('source')}: {c.ref})</span></div>
                    </div></div></div>
              </Card>);
          })}</div>
        </>
      )}
      <p className="mt-6 max-w-read text-xs text-muted"><Link to="/exam" className="underline">{t('examTitle')}</Link></p>
    </>
  );
}
