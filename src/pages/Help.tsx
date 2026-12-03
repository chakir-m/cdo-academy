import { useMemo, useState } from 'react';
import { BookOpenCheck, Printer, Search, ShieldCheck } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { ContentRenderer } from '../components/Content';
import { Button, Card, PageHeader, cx } from '../components/ui';
import { adminGuide, GUIDE_UPDATED, userGuide, type GuideSection } from '../data/guide';
import type { Block } from '../data/types';

const textOf = (b: Block, pick: (l: { en: string; fr?: string }) => string): string => {
  switch (b.type) {
    case 'h2': case 'h3': case 'p': return pick(b.text);
    case 'list': return b.items.map(pick).join(' ');
    case 'callout': return `${b.title ? pick(b.title) : ''} ${pick(b.text)}`;
    default: return '';
  }
};

/** Help: the participant guide for everyone, and the admin guide for the professor. Search and print. */
export function HelpPage() {
  const { pick, lang } = useI18n();
  const { role } = useSession();
  const prof = role === 'professor';
  const [tab, setTab] = useState<'user' | 'admin'>(prof ? 'admin' : 'user');
  const [q, setQ] = useState('');
  const guide = tab === 'admin' && prof ? adminGuide : userGuide;
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return guide;
    return guide.filter((s) => { const t = `${pick(s.title)} ${s.blocks.map((b) => textOf(b, pick)).join(' ')}`.toLowerCase(); return words.every((w) => t.includes(w)); });
  }, [guide, q, pick]);
  const date = new Date(GUIDE_UPDATED).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <PageHeader title={pick({ en: 'Help', fr: 'Aide' })}>{prof
        ? pick({ en: 'The admin guide for you, and the user guide your participants see. Both are kept up to date with every change to the platform.', fr: 'Le guide d’administration pour vous, et le guide utilisateur que voient vos participants. Les deux sont mis à jour à chaque évolution de la plateforme.' })
        : pick({ en: 'How to use CDO Academy: your account, activities, exams, results and certificate.', fr: 'Comment utiliser CDO Academy : votre compte, les activités, les examens, les résultats et le certificat.' })}</PageHeader>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        {prof && <div role="tablist" className="flex rounded-lg border border-line p-0.5 text-sm">
          {(['admin', 'user'] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold', tab === k ? 'bg-brand text-white' : 'text-muted hover:text-ink')}>
            {k === 'admin' ? <ShieldCheck size={15} /> : <BookOpenCheck size={15} />}{k === 'admin' ? pick({ en: 'Admin guide', fr: 'Guide d’administration' }) : pick({ en: 'User guide', fr: 'Guide utilisateur' })}</button>)}
        </div>}
        <label className="relative min-w-[14rem] flex-1 sm:max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick({ en: 'Search the guide', fr: 'Rechercher dans le guide' })} aria-label={pick({ en: 'Search the guide', fr: 'Rechercher dans le guide' })} className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-sm" /></label>
        <Button variant="secondary" className="ml-auto" onClick={() => window.print()}><Printer size={16} /> {pick({ en: 'Print or save as PDF', fr: 'Imprimer ou enregistrer en PDF' })}</Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
        <nav aria-label={pick({ en: 'Contents', fr: 'Sommaire' })} className="no-print lg:sticky lg:top-20 lg:self-start">
          <Card className="p-3"><div className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted">{pick({ en: 'Contents', fr: 'Sommaire' })}</div>
            <ul className="space-y-0.5 text-sm">{shown.map((s: GuideSection) => <li key={s.id}><button onClick={() => document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="w-full rounded-md px-2 py-1.5 text-left text-muted hover:bg-raised hover:text-ink">{pick(s.title)}</button></li>)}</ul></Card>
        </nav>
        <div className="min-w-0">
          <div className="hidden print:block"><h1 className="text-2xl font-semibold">CDO Academy · {tab === 'admin' && prof ? pick({ en: 'Admin guide', fr: 'Guide d’administration' }) : pick({ en: 'User guide', fr: 'Guide utilisateur' })}</h1></div>
          {shown.length === 0 ? <Card className="max-w-read p-8 text-center text-muted">{pick({ en: 'Nothing found. Try another word.', fr: 'Aucun résultat. Essayez un autre mot.' })}</Card>
            : <div className="-mt-10">{shown.map((s) => <ContentRenderer key={s.id} blocks={s.blocks} />)}</div>}
          <p className="mt-10 border-t border-line pt-3 text-xs text-muted">{pick({ en: `Last updated ${date}.`, fr: `Dernière mise à jour le ${date}.` })}</p>
        </div>
      </div>
    </>
  );
}
