import { bare, courseNow } from '../lib/space';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { activities } from '../data/activities';
import { modules } from '../data/courses';
import { useAnnouncements } from '../pages/Community';
import { openPerson } from '../pages/admin/PersonPanel';
import { cx } from './ui';

// Quick search (Ctrl+K or the magnifier): type a few letters, jump to a page, an activity, a Part, an announcement
// or (professor) a participant. Also holds the "compact spacing" switch. Searches only what this person can already see.
export interface Page { to: string; label: string }
const DENSE = 'cdo-dense';
export const applyDense = (on: boolean) => document.documentElement.classList.toggle('dense', on);
export function initDense() { try { applyDense(localStorage.getItem(DENSE) === '1'); } catch { /* private mode */ } }

export function QuickSearch({ pages }: { pages: Page[] }) {
  const { pick } = useI18n();
  const { role, myActIds, members, hiddenMenus } = useSession();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const [dense, setDense] = useState(() => { try { return localStorage.getItem(DENSE) === '1'; } catch { return false; } });
  const input = useRef<HTMLInputElement>(null);
  const ann = useAnnouncements(open && (role === 'professor' || !hiddenMenus.announcements));
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); } else if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on);
  }, []);
  useEffect(() => { if (open) { setQ(''); setI(0); setTimeout(() => input.current?.focus(), 30); } }, [open]);
  const items = useMemo(() => {
    const out: { key: string; group: string; label: string; sub?: string; go: () => void }[] = [];
    const go = (to: string) => () => nav(to);
    pages.forEach((p) => out.push({ key: `p${p.to}`, group: pick({ en: 'Pages', fr: 'Pages' }), label: p.label, go: go(p.to) }));
    if (role === 'professor' || !hiddenMenus.courses) modules.forEach((m) => out.push({ key: `m${m.id}`, group: pick({ en: 'Parts', fr: 'Parties' }), label: `${m.id} · ${pick(m.title)}`, go: go(`/course/${courseNow()}/module/${m.id}`) }));
    activities.filter((a) => role === 'professor' || myActIds.has(a.id)).forEach((a) => out.push({ key: `a${a.id}`, group: pick({ en: 'Activities', fr: 'Activités' }), label: `${bare(a.id)} · ${pick(a.title)}`, go: go(`/course/${courseNow()}/activity/${a.id}`) }));
    ann.filter((x) => role === 'professor' || !x.hidden).forEach((x) => out.push({ key: `n${x.id}`, group: pick({ en: 'Announcements', fr: 'Annonces' }), label: x.title, go: go(role === 'professor' ? '/admin/announcements' : '/announcements') }));
    if (role === 'professor') members.forEach((m) => out.push({ key: `u${m.id}`, group: pick({ en: 'Participants', fr: 'Participants' }), label: m.name, sub: m.organisation, go: () => openPerson(m.id) }));
    return out;
  }, [pages, role, myActIds, ann, members, hiddenMenus, nav, pick]);
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const words = norm(q).split(/\s+/).filter(Boolean);
  const shown = (words.length ? items.filter((x) => words.every((w) => norm(`${x.label} ${x.sub ?? ''}`).includes(w))) : items.filter((x) => x.key.startsWith('p'))).slice(0, 30);
  const pickIt = (k: number) => { const x = shown[k]; if (!x) return; setOpen(false); x.go(); };
  const toggleDense = () => { const v = !dense; setDense(v); applyDense(v); try { localStorage.setItem(DENSE, v ? '1' : '0'); } catch { /* */ } };
  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-lg p-1.5 text-muted hover:bg-raised hover:text-ink sm:p-2" aria-label={pick({ en: 'Search (Ctrl+K)', fr: 'Rechercher (Ctrl+K)' })} title={pick({ en: 'Search (Ctrl+K)', fr: 'Rechercher (Ctrl+K)' })} data-quick-search-btn><Search size={18} /></button>
      {open && <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={pick({ en: 'Search', fr: 'Rechercher' })} data-quick-search>
        <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
        <div className="absolute inset-x-2 top-16 mx-auto max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
          <div className="flex items-center gap-2 border-b border-line px-3"><Search size={18} className="text-muted" />
            <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} data-quick-input
              onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI((k) => Math.min(shown.length - 1, k + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI((k) => Math.max(0, k - 1)); } else if (e.key === 'Enter') { e.preventDefault(); pickIt(i); } }}
              placeholder={role === 'professor' ? pick({ en: 'A page, an activity, a participant…', fr: 'Une page, une activité, un participant…' }) : pick({ en: 'A page, an activity, a Part…', fr: 'Une page, une activité, une partie…' })} className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none" />
            <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-muted hover:bg-raised" aria-label={pick({ en: 'Close', fr: 'Fermer' })}><X size={16} /></button></div>
          <ul className="max-h-[55vh] overflow-y-auto py-1" data-quick-results>{shown.map((x, k) => (
            <li key={x.key}><button type="button" onMouseEnter={() => setI(k)} onClick={() => pickIt(k)} className={cx('flex w-full items-center gap-3 px-3 py-2 text-left text-sm', k === i && 'bg-accent-soft')}>
              <span className="min-w-0 flex-1 truncate">{x.label}{x.sub && <span className="text-muted"> · {x.sub}</span>}</span><span className="shrink-0 text-[11px] text-muted">{x.group}</span></button></li>))}
            {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">{pick({ en: 'Nothing found.', fr: 'Rien trouvé.' })}</li>}</ul>
          <div className="flex items-center gap-2 border-t border-line px-3 py-2 text-xs text-muted">
            <span className="hidden sm:inline">↑ ↓ Enter · Esc</span>
            <label className="ml-auto flex items-center gap-1.5"><input type="checkbox" checked={dense} onChange={toggleDense} data-dense-toggle /> {pick({ en: 'Compact spacing', fr: 'Affichage compact' })}</label>
          </div>
        </div>
      </div>}
    </>
  );
}
