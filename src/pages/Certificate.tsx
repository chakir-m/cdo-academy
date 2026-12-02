import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, CheckCircle2, Circle, Download, ShieldX } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { courseById } from '../data/courses';
import { Button, Card, PageHeader } from '../components/ui';
import { useSession } from '../lib/session';
import { activities } from '../data/activities';
import { DONE } from '../lib/progress';
import { lookupCertificate, useMine, useOne, type Certificate as Cert, type Result } from '../lib/exam';
import { CreatorFooter } from '../components/Footer';

/** The certificate itself, also used on the public verification page. Printed alone with "Download PDF". */
export function CertificateCard({ c, sample }: { c: { name: string; course: string; date: string; number: string }; sample?: boolean }) {
  const { t, pick } = useI18n();
  const course = courseById(c.course);
  return (
    <div className="print-cert relative overflow-hidden rounded-2xl border-2 border-accent/40 bg-surface p-6 text-center sm:p-10">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent-soft" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-accent-soft" />
      <div className="relative">
        <BadgeCheck className="mx-auto text-accent" size={44} />
        <div className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted">{t('certTitle')}</div>
        <div className="mt-6 text-sm text-muted">{t('certawarded')}</div>
        <div className="mt-1 text-3xl font-semibold tracking-tight">{c.name}</div>
        <div className="mt-4 text-sm text-muted">{t('certFor')}</div>
        <div className="mt-1 text-lg font-semibold">{course ? pick(course.title) : c.course}</div>
        <div className="mt-6 text-sm">Chakir El Mostapha<div className="text-xs text-muted">{pick({ en: 'Author and trainer of the program', fr: 'Auteur et formateur du programme' })}</div></div>
        <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-muted"><span>{c.date}</span><span className="font-mono">{c.number}</span></div>
        <div className="mt-2 text-xs text-muted">{sample ? t('sampleCert') : pick({ en: `Check this certificate at ${location.origin}${location.pathname}#/verify/${c.number}`, fr: `Vérifiez ce certificat sur ${location.origin}${location.pathname}#/verify/${c.number}` })}</div>
      </div>
    </div>
  );
}

export default function Certificate() {
  const { t, pick } = useI18n();
  const nav = useNavigate();
  const [num, setNum] = useState('');
  const { userName, statuses, uid, opened, role } = useSession();
  const mine = useMine<Cert>('certificates', role === 'participant' ? uid : null, false)[0];
  const final = useOne<Result>(role === 'participant' && uid ? `results/${uid}__final` : null);
  const openActs = activities.filter((a) => opened[a.id]);
  const reqs = [
    { ok: openActs.length > 0 && openActs.every((a) => DONE.includes(statuses[a.id])), text: t('reqActivities') },
    { ok: !!final?.passed, text: t('reqExam') },
    { ok: !!mine, text: t('reqProfessor') },
  ];
  return (
    <>
      <PageHeader title={t('certTitle')}>{t('certIntro')}</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div>
          {mine ? <>
            <CertificateCard c={{ name: mine.name, course: mine.course, date: mine.date, number: mine.id }} />
            <Button className="no-print mt-4" onClick={() => window.print()}><Download size={16} /> {t('certDownload')}</Button>
            <p className="no-print mt-2 text-xs text-muted">{pick({ en: 'In the print window, choose “Save as PDF”.', fr: 'Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ».' })}</p>
          </> : <>
            <CertificateCard c={{ name: userName, course: 'cdo-5day', date: '—', number: 'CDO-0000-XXXX-XXXX' }} sample />
            <p className="mt-3 text-sm text-muted">{pick({ en: 'Your certificate appears here once the professor issues it.', fr: 'Votre certificat apparaît ici dès que le professeur le délivre.' })}</p>
          </>}
        </div>
        <aside className="no-print space-y-4">
          <Card className="p-5"><div className="mb-3 font-semibold">{t('certRequirements')}</div><ul className="space-y-2 text-sm">{reqs.map((r) => <li key={r.text} className="flex gap-2">{r.ok ? <CheckCircle2 size={18} className="shrink-0 text-ok" /> : <Circle size={18} className="shrink-0 text-muted" />}{r.text}</li>)}</ul></Card>
          <Card className="p-5">
            <div className="mb-3 font-semibold">{t('certVerify')}</div>
            <form onSubmit={(e) => { e.preventDefault(); if (num.trim()) nav(`/verify/${num.trim().toUpperCase()}`); }} className="flex gap-2">
              <input value={num} onChange={(e) => setNum(e.target.value)} placeholder="CDO-2026-XXXX-XXXX" aria-label={t('certNumber')} className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2 font-mono text-sm" />
              <Button type="submit">{t('certCheck')}</Button>
            </form>
          </Card>
        </aside>
      </div>
    </>
  );
}

/** Public page, no account needed: #/verify/CDO-2026-XXXX-XXXX */
export function VerifyPage() {
  const { t, pick } = useI18n();
  const { number = '' } = useParams();
  const nav = useNavigate();
  const [num, setNum] = useState(number);
  const [res, setRes] = useState<Cert | null | undefined>(number ? undefined : null);
  useEffect(() => { setNum(number); if (!number) { setRes(null); return; } setRes(undefined); lookupCertificate(number).then(setRes); }, [number]);
  return (
    <div className="min-h-screen bg-bg px-4 py-10 text-ink">
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="no-print text-sm text-muted hover:text-accent">← CDO Academy</Link>
        <h1 className="no-print mt-3 text-2xl font-semibold">{t('certVerify')}</h1>
        <form onSubmit={(e) => { e.preventDefault(); if (num.trim()) nav(`/verify/${num.trim().toUpperCase()}`); }} className="no-print mt-4 flex max-w-md gap-2">
          <input value={num} onChange={(e) => setNum(e.target.value)} placeholder="CDO-2026-XXXX-XXXX" aria-label={t('certNumber')} className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2 font-mono text-sm" />
          <Button type="submit">{t('certCheck')}</Button>
        </form>
        <div className="mt-6">
          {res === undefined && <p className="text-muted">…</p>}
          {res === null && number && <p className="flex items-center gap-2 font-semibold text-bad"><ShieldX size={18} /> {t('certNotFound')}</p>}
          {res && <>
            <p className="no-print mb-4 flex items-center gap-2 font-semibold text-ok"><BadgeCheck size={18} /> {t('certValid')} {pick({ en: `Issued on ${res.date}.`, fr: `Délivré le ${res.date}.` })}</p>
            <CertificateCard c={{ name: res.name, course: res.course, date: res.date, number: res.id }} />
          </>}
        </div>
        <div className="no-print mt-12"><CreatorFooter /></div>
      </div>
    </div>
  );
}
