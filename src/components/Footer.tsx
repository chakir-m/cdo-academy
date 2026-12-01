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
  const link = 'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-raised hover:text-ink';
  return (
    <footer className={cx('border-t border-line pt-4 text-xs text-muted', className)}>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="max-w-md">
          <span className="text-ink">{pick({ en: 'Created by', fr: 'Conçu par' })} <span className="font-semibold">{NAME}</span></span>
          <span> · {pick({ en: 'author and trainer of the program', fr: 'auteur et formateur du programme' })}</span>
        </div>
        <nav aria-label={pick({ en: 'Contact', fr: 'Contact' })} className="-mx-1.5 flex flex-wrap gap-x-0.5">
          <a className={link} href={`mailto:${mail()}`}><Mail size={13} aria-hidden /> {mail()}</a>
          <a className={link} href={`tel:${p.join('')}`}><Phone size={13} aria-hidden /> {p.join(' ')}</a>
          <a className={link} href={`https://wa.me/${p.join('').slice(1)}`} target="_blank" rel="noreferrer"><MessageCircle size={13} aria-hidden /> WhatsApp</a>
          <a className={link} href={`mailto:${mail()}?subject=${subject}`}><Bug size={13} aria-hidden /> {pick({ en: 'Report a problem', fr: 'Signaler un problème' })}</a>
        </nav>
      </div>
      <div className="mt-2 text-[11px] opacity-80">© 2026 {NAME}. {pick({ en: 'Course material, labs and exercises: all rights reserved.', fr: 'Supports de cours, labs et exercices : tous droits réservés.' })}</div>
    </footer>
  );
}
