// One colour per Part, used for tiles, banners and progress.
export const partTone: Record<string, { grad: string; soft: string; text: string; ring: string }> = {
  P1: { grad: 'from-orange-500 to-red-600', soft: 'bg-orange-500/10', text: 'text-orange-600 dark:text-orange-300', ring: 'ring-orange-500/30' },
  P2: { grad: 'from-fuchsia-500 to-purple-700', soft: 'bg-fuchsia-500/10', text: 'text-fuchsia-600 dark:text-fuchsia-300', ring: 'ring-fuchsia-500/30' },
  P3: { grad: 'from-amber-400 to-orange-600', soft: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-300', ring: 'ring-amber-500/30' },
  P4: { grad: 'from-emerald-500 to-teal-700', soft: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-300', ring: 'ring-emerald-500/30' },
  P5: { grad: 'from-sky-500 to-blue-700', soft: 'bg-sky-500/10', text: 'text-sky-600 dark:text-sky-300', ring: 'ring-sky-500/30' },
  P6: { grad: 'from-rose-500 to-red-700', soft: 'bg-rose-500/10', text: 'text-rose-600 dark:text-rose-300', ring: 'ring-rose-500/30' },
  P7: { grad: 'from-stone-700 to-orange-600', soft: 'bg-stone-500/10', text: 'text-stone-600 dark:text-stone-300', ring: 'ring-stone-500/30' },
};
/** Modules named M1, M2… (other courses) reuse the seven Part colours in turn. */
export const toneOf = (moduleId: string) => partTone[moduleId] ?? (/^M\d+$/.test(moduleId) ? partTone[`P${((Number(moduleId.slice(1)) - 1) % 7) + 1}`] : partTone.P1);
