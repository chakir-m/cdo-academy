import { useState } from 'react';
import { BadgeCheck, CheckCircle2, Circle, Download, ShieldX } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { courseById } from '../data/courses';
import { demoCertificate } from '../data/demo';
import { Button, Card, PageHeader } from '../components/ui';
import { useSession } from '../lib/session';
import { activities } from '../data/activities';
import { DONE } from '../lib/progress';

export default function Certificate() {
  const { t, pick } = useI18n();
  const [num, setNum] = useState('');
  const [res, setRes] = useState<null | boolean>(null);
  const c = courseById(demoCertificate.course)!;
  const { userName, statuses } = useSession();
  const reqs = [
    { ok: activities.every((a) => DONE.includes(statuses[a.id])), text: t('reqActivities') },
    { ok: false, text: t('reqExam') },
    { ok: false, text: t('reqProfessor') },
  ];
  return (
    <>
      <PageHeader title={t('certTitle')}>{t('certIntro')}</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div>
          <div className="relative overflow-hidden rounded-2xl border-2 border-accent/40 bg-surface p-6 text-center sm:p-10">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent-soft" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-accent-soft" />
            <div className="relative">
              <BadgeCheck className="mx-auto text-accent" size={44} />
              <div className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted">{t('certTitle')}</div>
              <div className="mt-6 text-sm text-muted">{t('certawarded')}</div>
              <div className="mt-1 text-3xl font-semibold tracking-tight">{userName}</div>
              <div className="mt-4 text-sm text-muted">{t('certFor')}</div>
              <div className="mt-1 text-lg font-semibold">{pick(c.title)}</div>
              <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-muted"><span>{demoCertificate.date}</span><span className="font-mono">{demoCertificate.number}</span></div>
              <div className="mt-2 text-xs text-muted">{t('sampleCert')}</div>
            </div>
          </div>
          <Button variant="secondary" className="mt-4" disabled title={t('phaseNote', { n: 6 })}><Download size={16} /> {t('certDownload')} · {t('phaseNote', { n: 6 })}</Button>
        </div>
        <aside className="space-y-4">
          <Card className="p-5"><div className="mb-3 font-semibold">{t('certRequirements')}</div><ul className="space-y-2 text-sm">{reqs.map((r) => <li key={r.text} className="flex gap-2">{r.ok ? <CheckCircle2 size={18} className="shrink-0 text-ok" /> : <Circle size={18} className="shrink-0 text-muted" />}{r.text}</li>)}</ul></Card>
          <Card className="p-5">
            <div className="mb-3 font-semibold">{t('certVerify')}</div>
            <form onSubmit={(e) => { e.preventDefault(); setRes(num.trim().toUpperCase() === demoCertificate.number); }} className="flex gap-2">
              <input value={num} onChange={(e) => { setNum(e.target.value); setRes(null); }} placeholder="CDO-2027-0142" aria-label={t('certNumber')} className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2 font-mono text-sm" />
              <Button type="submit">{t('certCheck')}</Button>
            </form>
            {res === true && <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-ok"><BadgeCheck size={16} /> {t('certValid')}</p>}
            {res === false && <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-bad"><ShieldX size={16} /> {t('certNotFound')}</p>}
          </Card>
        </aside>
      </div>
    </>
  );
}
