import { bare } from '../../lib/space';
import { useEffect, useState } from 'react';
import { activities } from '../../data/activities';
import { useI18n } from '../../lib/i18n';
import { useSession } from '../../lib/session';

// What the professor wants in the exam exports (PDF, Word, Excel). A display choice only:
// kept in this browser (localStorage), never in the database. The defaults give the files exactly as before.

export type ExportOpts = {
  id: { org: boolean; email: boolean; cohort: boolean; started: boolean; submitted: boolean; used: boolean };
  sec: { parts: boolean; sections: boolean; correction: boolean; exercises: boolean; written: boolean; comp: boolean; sign: boolean };
  act: { on: boolean; ids: string[] | null; show: 'each' | 'avg' | 'both' };
  xl: { email: boolean; sections: boolean; exam: boolean; final: boolean; comp: boolean; released: boolean };
};

export const DEFAULT_OPTS: ExportOpts = {
  id: { org: true, email: true, cohort: true, started: true, submitted: true, used: true },
  sec: { parts: true, sections: true, correction: true, exercises: true, written: true, comp: true, sign: true },
  act: { on: false, ids: null, show: 'both' },
  xl: { email: false, sections: true, exam: true, final: true, comp: true, released: false },
};

const KEY = 'cdo-export-opts';
const merge = (v: Partial<ExportOpts> | null): ExportOpts => ({
  id: { ...DEFAULT_OPTS.id, ...v?.id }, sec: { ...DEFAULT_OPTS.sec, ...v?.sec }, act: { ...DEFAULT_OPTS.act, ...v?.act }, xl: { ...DEFAULT_OPTS.xl, ...v?.xl },
});

export function useExportOpts() {
  const [o, setO] = useState<ExportOpts>(() => { try { return merge(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return DEFAULT_OPTS; } });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private mode */ } }, [o]);
  return [o, setO] as const;
}

export type ActRow = { id: string; title: string; mark: number | null };
/** The chosen activities of one participant with their marks, and the average of the graded ones (same marks as the Marks summary). */
export function useChosenActs(o: ExportOpts) {
  const { grades, removed } = useSession();
  const list = activities.filter((a) => !removed.has(a.id) && (o.act.ids === null || o.act.ids.includes(a.id)));
  return (uid: string) => {
    const rows: ActRow[] = list.map((a) => ({ id: a.id, title: a.title.en, mark: grades.find((g) => g.uid === uid && g.activityId === a.id)?.grade ?? null }));
    const ms = rows.filter((r) => r.mark !== null).map((r) => r.mark!);
    return { rows, n: ms.length, avg: ms.length ? Math.round((ms.reduce((s, v) => s + v, 0) / ms.length) * 100) / 100 : null };
  };
}

export function ExportOptionsPanel({ o, set, onReset }: { o: ExportOpts; set: (o: ExportOpts) => void; onReset: () => void }) {
  const { pick } = useI18n();
  const { removed } = useSession();
  const acts = activities.filter((a) => !removed.has(a.id));
  const chosen = (id: string) => o.act.ids === null || o.act.ids.includes(id);
  const toggleAct = (id: string) => {
    const cur = o.act.ids ?? acts.map((a) => a.id);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    set({ ...o, act: { ...o.act, ids: next.length === acts.length ? null : next } });
  };
  const box = <G extends 'id' | 'sec' | 'xl'>(g: G, k: keyof ExportOpts[G], label: string) => (
    <label key={String(k)} className="inline-flex min-h-[32px] items-center gap-2"><input type="checkbox" data-opt={`${g}.${String(k)}`} checked={!!o[g][k]} onChange={(e) => set({ ...o, [g]: { ...o[g], [k]: e.target.checked } })} />{label}</label>
  );
  const parts = [...new Set(acts.map((a) => a.moduleId))];
  const h = 'mb-1 font-semibold text-stone-900';
  return (
    <div className="space-y-4 rounded-lg border border-stone-400 bg-white p-3" data-export-options>
      <div>
        <div className={h}>{pick({ en: '1. Participant details (PDF, Word, Excel)', fr: '1. Informations du participant (PDF, Word, Excel)' })}</div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <label className="inline-flex min-h-[32px] items-center gap-2 text-stone-500"><input type="checkbox" checked disabled />{pick({ en: 'Name (always)', fr: 'Nom (toujours)' })}</label>
          {box('id', 'org', pick({ en: 'Organisation', fr: 'Organisation' }))}
          {box('id', 'email', 'Email')}
          {box('id', 'cohort', pick({ en: 'Cohort', fr: 'Promotion' }))}
          {box('id', 'started', pick({ en: 'Started', fr: 'Début' }))}
          {box('id', 'submitted', pick({ en: 'Submitted', fr: 'Remise' }))}
          {box('id', 'used', pick({ en: 'Time used', fr: 'Temps utilisé' }))}
        </div>
      </div>
      <div>
        <div className={h}>{pick({ en: '2. Sections of the PDF and Word files', fr: '2. Sections des fichiers PDF et Word' })}</div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {box('sec', 'parts', pick({ en: 'Results by Part', fr: 'Résultats par partie' }))}
          {box('sec', 'sections', pick({ en: 'Section marks', fr: 'Notes par section' }))}
          {box('sec', 'correction', pick({ en: 'Question by question correction', fr: 'Correction question par question' }))}
          {box('sec', 'exercises', pick({ en: 'Exercises', fr: 'Exercices' }))}
          {box('sec', 'written', pick({ en: 'Written answers', fr: 'Réponses rédigées' }))}
          {box('sec', 'comp', pick({ en: 'Compensation line', fr: 'Ligne de compensation' }))}
          {box('sec', 'sign', pick({ en: 'Examiner and signature (papers)', fr: 'Examinateur et signature (copies)' }))}
        </div>
      </div>
      <div>
        <div className={h}>{pick({ en: '3. Activities (optional)', fr: '3. Activités (facultatif)' })}</div>
        <label className="inline-flex min-h-[32px] items-center gap-2"><input type="checkbox" data-opt="act.on" checked={o.act.on} onChange={(e) => set({ ...o, act: { ...o.act, on: e.target.checked } })} />{pick({ en: 'Add the activity marks', fr: 'Ajouter les notes des activités' })}</label>
        {o.act.on && <div className="mt-2 space-y-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-stone-600">{pick({ en: 'Show:', fr: 'Afficher :' })}</span>
            {(['each', 'avg', 'both'] as const).map((v) => <label key={v} className="inline-flex min-h-[32px] items-center gap-2"><input type="radio" name="act-show" data-opt={`act.show.${v}`} checked={o.act.show === v} onChange={() => set({ ...o, act: { ...o.act, show: v } })} />{v === 'each' ? pick({ en: 'Each mark', fr: 'Chaque note' }) : v === 'avg' ? pick({ en: 'Average only', fr: 'Moyenne seulement' }) : pick({ en: 'Both', fr: 'Les deux' })}</label>)}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" data-act-all onClick={() => set({ ...o, act: { ...o.act, ids: null } })} className="rounded border border-stone-400 px-2 py-1 hover:bg-stone-100">{pick({ en: 'All', fr: 'Toutes' })}</button>
            <button type="button" data-act-none onClick={() => set({ ...o, act: { ...o.act, ids: [] } })} className="rounded border border-stone-400 px-2 py-1 hover:bg-stone-100">{pick({ en: 'None', fr: 'Aucune' })}</button>
          </div>
          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {parts.map((p) => <div key={p} className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">{p}</div>
              {acts.filter((a) => a.moduleId === p).map((a) => <label key={a.id} className="flex min-h-[32px] items-center gap-2"><input type="checkbox" data-act={a.id} checked={chosen(a.id)} onChange={() => toggleAct(a.id)} /><span className="min-w-0 truncate">{bare(a.id)} · {a.title.en}</span></label>)}
            </div>)}
          </div>
          <p className="text-xs text-stone-600">{pick({ en: 'An activity not graded yet shows “not graded” and is left out of the average.', fr: 'Une activité pas encore notée affiche « non notée » et n’entre pas dans la moyenne.' })}</p>
        </div>}
      </div>
      <div>
        <div className={h}>{pick({ en: '4. Columns of “Excel: names and marks”', fr: '4. Colonnes de « Excel : noms et notes »' })}</div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {box('xl', 'email', 'Email')}
          {box('xl', 'sections', pick({ en: 'Section marks (QCM, exercises)', fr: 'Notes par section (QCM, exercices)' }))}
          {box('xl', 'exam', pick({ en: 'Exam mark', fr: 'Note d’examen' }))}
          {box('xl', 'final', pick({ en: 'Final mark', fr: 'Note finale' }))}
          {box('xl', 'comp', pick({ en: 'Compensation', fr: 'Compensation' }))}
          {box('xl', 'released', pick({ en: 'Released', fr: 'Publiée' }))}
        </div>
      </div>
      <button type="button" data-opts-reset onClick={onReset} className="rounded border border-stone-400 px-3 py-1.5 font-semibold hover:bg-stone-100">{pick({ en: 'Back to default', fr: 'Revenir aux réglages par défaut' })}</button>
    </div>
  );
}
