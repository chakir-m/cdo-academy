// One colour per Part, used for tiles, banners and progress.
export const partTone: Record<string, { grad: string; soft: string; text: string; ring: string }> = {
  P1: { grad: 'from-cyan-500 to-blue-600', soft: 'bg-cyan-500/10', text: 'text-cyan-600 dark:text-cyan-300', ring: 'ring-cyan-500/30' },
  P2: { grad: 'from-violet-500 to-fuchsia-600', soft: 'bg-violet-500/10', text: 'text-violet-600 dark:text-violet-300', ring: 'ring-violet-500/30' },
  P3: { grad: 'from-amber-500 to-orange-600', soft: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-300', ring: 'ring-amber-500/30' },
  P4: { grad: 'from-emerald-500 to-teal-600', soft: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-300', ring: 'ring-emerald-500/30' },
  P5: { grad: 'from-sky-500 to-indigo-600', soft: 'bg-sky-500/10', text: 'text-sky-600 dark:text-sky-300', ring: 'ring-sky-500/30' },
  P6: { grad: 'from-rose-500 to-pink-600', soft: 'bg-rose-500/10', text: 'text-rose-600 dark:text-rose-300', ring: 'ring-rose-500/30' },
  P7: { grad: 'from-orange-500 to-red-600', soft: 'bg-orange-500/10', text: 'text-orange-600 dark:text-orange-300', ring: 'ring-orange-500/30' },
};
export const toneOf = (moduleId: string) => partTone[moduleId] ?? partTone.P1;
