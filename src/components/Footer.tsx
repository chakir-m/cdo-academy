import { useLocation } from 'react-router-dom';
import { Bug, Mail, MessageCircle, Phone } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { cx } from './ui';

// Creator credit and contact, shown at the bottom of every page and on the sign-in page.
// The address and number are put together in the browser so simple scrapers reading the page source don't pick them up.
const NAME = 'Chakir El Mostapha';
const mail = () => ['chakirsmi', 'gmail.com'].join('@');
const phone = () => ['+212', '708', '019', '073'];

export function CreatorFooter({ className }: { className?: string }) {
  const { pick } = useI18n();
  const loc = useLocation();
  const p = phone();
  const subject = encodeURIComponent(`CDO Academy: ${pick({ en: 'problem on page', fr: 'problème sur la page' })} ${loc.pathname}`);
  const link = 'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-raised hover:text-ink';
  return (
    <footer className={cx('border-t border-line pt-6 text-sm text-muted', className)}>
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <div className="text-ink">{pick({ en: 'Created by', fr: 'Conçu par' })} <span className="font-semibold">{NAME}</span></div>
          <div className="mt-0.5">{pick({ en: 'Author and trainer of the Cyber Defense Operations program', fr: 'Auteur et formateur du programme Cyber Defense Operations' })}</div>
        </div>
        <nav aria-label={pick({ en: 'Contact', fr: 'Contact' })} className="-mx-2 flex flex-wrap gap-x-1 gap-y-1">
          <a className={link} href={`mailto:${mail()}`}><Mail size={15} aria-hidden /> {mail()}</a>
          <a className={link} href={`tel:${p.join('')}`}><Phone size={15} aria-hidden /> {p.join(' ')}</a>
          <a className={link} href={`https://wa.me/${p.join('').slice(1)}`} target="_blank" rel="noreferrer"><MessageCircle size={15} aria-hidden /> WhatsApp</a>
          <a className={link} href={`mailto:${mail()}?subject=${subject}`}><Bug size={15} aria-hidden /> {pick({ en: 'Report a problem', fr: 'Signaler un problème' })}</a>
        </nav>
      </div>
      <div className="mt-4 text-xs">© 2026 {NAME}. {pick({ en: 'Course material, labs and exercises: all rights reserved.', fr: 'Supports de cours, labs et exercices : tous droits réservés.' })}</div>
    </footer>
  );
}
