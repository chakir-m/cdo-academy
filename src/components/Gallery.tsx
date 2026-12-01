import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import type { L10n } from '../data/types';
import { useI18n } from '../lib/i18n';
import { cx } from './ui';

export function Gallery({ items }: { items: { src: string; slide: number; caption: L10n }[] }) {
  const { pick, t } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((i) => (i === null ? i : (i + 1) % items.length));
      if (e.key === 'ArrowLeft') setOpen((i) => (i === null ? i : (i - 1 + items.length) % items.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items.length]);
  const cur = open === null ? null : items[open];
  return (
    <>
      <div className="stagger grid gap-4 sm:grid-cols-2">
        {items.map((it, i) => (
          <button key={it.src} onClick={() => setOpen(i)} className="card-hover group overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-soft">
            <div className="relative aspect-video overflow-hidden bg-white">
              <img src={it.src} alt={pick(it.caption)} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
              <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-black/50 text-white opacity-0 transition group-hover:opacity-100"><Expand size={15} /></span>
            </div>
            <div className="flex items-center gap-2 px-4 py-3 text-sm"><span className="shrink-0 whitespace-nowrap font-mono text-xs text-muted">{t('slideN', { n: it.slide })}</span><span className="truncate font-medium">{pick(it.caption)}</span></div>
          </button>
        ))}
      </div>
      {cur && open !== null && createPortal(
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label={pick(cur.caption)} onClick={() => setOpen(null)}>
          <div className="flex items-center justify-between gap-3 text-sm text-white">
            <span><span className="font-mono text-white/60">{open + 1} / {items.length}</span> · {pick(cur.caption)}</span>
            <button className="rounded-lg p-2 hover:bg-white/10" aria-label={t('close')}><X size={20} /></button>
          </div>
          <div className="flex flex-1 items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
            <span className="hidden sm:block"><NavBtn dir="prev" onClick={() => setOpen((open - 1 + items.length) % items.length)} /></span>
            <img src={cur.src} alt={pick(cur.caption)} className="max-h-[80vh] min-w-0 flex-1 rounded-lg object-contain" />
            <span className="hidden sm:block"><NavBtn dir="next" onClick={() => setOpen((open + 1) % items.length)} /></span>
          </div>
          <div className="flex justify-center gap-6 pb-4 sm:hidden" onClick={(e) => e.stopPropagation()}>
            <NavBtn dir="prev" onClick={() => setOpen((open - 1 + items.length) % items.length)} />
            <NavBtn dir="next" onClick={() => setOpen((open + 1) % items.length)} />
          </div>
        </div>, document.body,
      )}
    </>
  );
}

function NavBtn({ dir, onClick }: { dir: 'prev' | 'next'; onClick: () => void }) {
  const { t } = useI18n();
  const I = dir === 'prev' ? ChevronLeft : ChevronRight;
  return <button onClick={onClick} className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20')} aria-label={dir === 'prev' ? t('examPrev') : t('examNext')}><I size={22} /></button>;
}
