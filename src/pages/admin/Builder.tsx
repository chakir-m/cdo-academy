import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowDown, ArrowUp, Download, Eye, Loader2, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { BUILT_IN, courses, enrolledCourses } from '../../data/courses';
import type { Activity, ActivityKind, Course, L10n, Module } from '../../data/types';
import { db } from '../../lib/firebase';
import { useI18n } from '../../lib/i18n';
import { parseMarkup, questionCount, withoutBlocks } from '../../lib/markup';
import { audit, useMembers } from '../../lib/data';
import { PROFESSOR_EMAIL } from '../../lib/firebase';
import { useCatalog, type CourseDoc } from '../../lib/catalog';
import { useCourse } from '../../lib/course';
import { DEMO } from '../../lib/session';
import { ContentRenderer } from '../../components/Content';
import { Button, Card, Chip, PageHeader, cx } from '../../components/ui';

// Course builder (professor): create a course, its modules (M1, M2…), their activities and the program, then
// publish it. Courses are saved in courses/{id} (lib/catalog.tsx). Built-in courses are shown but not edited here.

const KINDS: { id: ActivityKind; en: string; fr: string }[] = [
  { id: 'lab', en: 'Lab', fr: 'Lab' }, { id: 'exercise', en: 'Exercise', fr: 'Exercice' }, { id: 'usecase', en: 'Use case', fr: 'Cas pratique' },
  { id: 'workshop', en: 'Workshop', fr: 'Atelier' }, { id: 'reference', en: 'Reading', fr: 'Lecture' },
];
const input = 'mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm font-normal';
const E = (en = ''): L10n => ({ en });
const lines = (xs: L10n[]) => xs.map((x) => x.en).join('\n');
const unlines = (s: string): L10n[] => s.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => ({ en: x }));
/** What is saved: the text of each page (not its blocks), and no undefined value, which Firestore refuses. */
const clean = (x: CourseDoc): CourseDoc => JSON.parse(JSON.stringify({ ...x, modules: x.modules.map(withoutBlocks), activities: x.activities.map(withoutBlocks) }));

function blankCourse(title: string): CourseDoc {
  return {
    status: 'draft',
    course: { code: title.slice(0, 8).toUpperCase(), title: E(title), tagline: E(''), description: E(''), duration: E(''), audience: E(''), prerequisites: [], outcomes: [], moduleIds: ['M1'], schedule: [], exam: { questions: 20, minutes: 30, passMark: 10 } },
    modules: [blankModule(1)],
    activities: [],
  };
}
const blankModule = (n: number): Module => ({ id: `M${n}`, number: n, title: E(`Module ${n}`), summary: E(''), objectives: [], topics: [], slides: 0, activityIds: [] });

function L10nField({ label, value, onChange, area, hint }: { label: string; value: L10n; onChange: (v: L10n) => void; area?: boolean; hint?: string }) {
  const F = area ? 'textarea' : 'input';
  return (
    <div className="text-sm font-medium">
      {label}{hint && <span className="ml-1 font-normal text-muted">({hint})</span>}
      <div className="grid gap-2 sm:grid-cols-2">
        <F aria-label={`${label} EN`} placeholder="English" value={value.en} onChange={(e) => onChange({ ...value, en: e.target.value })} className={cx(input, area && 'min-h-[5rem]')} />
        <F aria-label={`${label} FR`} placeholder="Français (facultatif)" value={value.fr ?? ''} onChange={(e) => onChange({ ...value, fr: e.target.value || undefined })} className={cx(input, area && 'min-h-[5rem]')} />
      </div>
    </div>);
}

function Lines({ label, value, onChange, hint }: { label: string; value: L10n[]; onChange: (v: L10n[]) => void; hint?: string }) {
  const [txt, setTxt] = useState(lines(value));
  return <label className="block text-sm font-medium">{label} <span className="font-normal text-muted">({hint})</span>
    <textarea value={txt} onChange={(e) => { setTxt(e.target.value); onChange(unlines(e.target.value)); }} className={cx(input, 'min-h-[5rem]')} /></label>;
}

/** Page text with a live preview (see lib/markup.ts for the format). */
function PageEditor({ value, onChange, label }: { value: string; onChange: (src: string) => void; label: string }) {
  const { pick } = useI18n();
  const [preview, setPreview] = useState(false);
  const blocks = useMemo(() => parseMarkup(value), [value]);
  return (
    <div className="text-sm" data-page-editor>
      <div className="flex flex-wrap items-center gap-2 font-medium">{label}
        <span className="font-normal text-muted">{pick({ en: `${blocks.length} blocks, ${questionCount(blocks)} questions`, fr: `${blocks.length} blocs, ${questionCount(blocks)} questions` })}</span>
        <button type="button" onClick={() => setPreview(!preview)} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-muted hover:bg-raised hover:text-ink" aria-pressed={preview}><Eye size={14} /> {preview ? pick({ en: 'Edit', fr: 'Modifier' }) : pick({ en: 'Preview', fr: 'Aperçu' })}</button>
      </div>
      {preview ? <div className="mt-1 rounded-lg border border-line bg-bg p-4">{blocks.length ? <ContentRenderer blocks={blocks} readOnly /> : <span className="text-muted">—</span>}</div>
        : <textarea value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} className={cx(input, 'min-h-[10rem] font-mono text-xs')} placeholder={'## Goal\nWhat you will do…\n\n?? step 1: Set up\n```bash\nsudo apt update\n```\n> tip: Take a screenshot.\n? long: What did you observe?'} />}
      <details className="mt-1 text-xs text-muted"><summary className="cursor-pointer">{pick({ en: 'How to write a page', fr: 'Comment écrire une page' })}</summary>
        <pre className="mt-1 whitespace-pre-wrap font-mono">{`## Heading            ### Smaller heading
A line of text        (a paragraph)
- item  /  1. item    (a list)
> tip: …              (also warning:, checkpoint:, note:)
\`\`\`bash … \`\`\`        (a command with a copy button; \`\`\`output for its result;
                      \`\`\`bash Kali = the title of the block)
| a | b |             (a table, first row = heading)
![description](https://link-to-picture "caption")
?? step 1: Title      (a numbered step; what follows goes inside)
? long: question      (also short:, evidence:)
? single: question | A | B | C   (multi: several answers)
? table: question     (then a table: its empty cells become answer fields)
? quiz: question | A | *B | C => why   (practice, * = right answer, not graded)
**bold**  \`code\``}</pre></details>
    </div>);
}

function ActivityEditor({ a, onChange, onRemove }: { a: Activity; onChange: (a: Activity) => void; onRemove: () => void }) {
  const { pick } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-line bg-surface" data-activity={a.id}>
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <span className="font-mono text-xs font-semibold text-muted">{a.id.split('.').pop()}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{a.title.en || pick({ en: 'Untitled activity', fr: 'Activité sans titre' })}</span>
        <Chip>{pick(KINDS.find((k) => k.id === a.kind) ?? KINDS[0])}</Chip>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-muted hover:bg-raised hover:text-ink"><Pencil size={14} /> {open ? pick({ en: 'Close', fr: 'Fermer' }) : pick({ en: 'Edit', fr: 'Modifier' })}</button>
      </div>
      {open && <div className="space-y-3 border-t border-line p-3">
        <L10nField label={pick({ en: 'Title', fr: 'Titre' })} value={a.title} onChange={(title) => onChange({ ...a, title })} />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-medium">{pick({ en: 'Type', fr: 'Type' })}
            <select value={a.kind} onChange={(e) => { const kind = e.target.value as ActivityKind; onChange({ ...a, kind, mode: kind === 'reference' ? 'reading' : 'guided-lab' }); }} className={input}>
              {KINDS.map((k) => <option key={k.id} value={k.id}>{pick(k)}</option>)}</select></label>
          <label className="text-sm font-medium">{pick({ en: 'Time', fr: 'Durée' })}<input value={a.time.en} onChange={(e) => onChange({ ...a, time: { ...a.time, en: e.target.value } })} placeholder="45 min" className={input} /></label>
          <label className="text-sm font-medium">{pick({ en: 'Tools', fr: 'Outils' })} <span className="font-normal text-muted">(, )</span><input value={a.tools.join(', ')} onChange={(e) => onChange({ ...a, tools: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} placeholder="Wireshark, nmap" className={input} /></label>
        </div>
        <L10nField label={pick({ en: 'Summary', fr: 'Résumé' })} value={a.summary} onChange={(summary) => onChange({ ...a, summary })} area />
        <PageEditor label={pick({ en: 'Activity page (instructions and questions)', fr: 'Page de l’activité (consignes et questions)' })} value={a.source ?? ''} onChange={(source) => onChange({ ...a, source, content: parseMarkup(source) })} />
        <Button variant="ghost" className="py-1.5 text-red-600" onClick={onRemove}><Trash2 size={15} /> {pick({ en: 'Remove this activity', fr: 'Supprimer cette activité' })}</Button>
      </div>}
    </div>);
}

function ModuleEditor({ cid, m, acts, onUpdate }: { cid: string; m: Module; acts: Activity[]; onUpdate: (m: Module, acts: Activity[]) => void }) {
  const onChange = (x: Module) => onUpdate(x, acts);
  const { pick } = useI18n();
  const [open, setOpen] = useState(false);
  const mine = acts.filter((a) => a.moduleId === m.id);
  const add = () => {
    const k = Math.max(0, ...mine.map((a) => Number(a.id.split('-').pop()) || 0)) + 1;
    const a: Activity = { id: `${cid}.${m.id}-${k}`, moduleId: m.id, kind: 'lab', mode: 'guided-lab', title: E(''), summary: E(''), time: E(''), tools: [], files: [], hasKey: false, content: [], source: '' };
    onUpdate({ ...m, activityIds: [...m.activityIds, a.id] }, [...acts, a]);
  };
  const remove = (a: Activity) => {
    if (!window.confirm(pick({ en: `Remove ${a.id.split('.').pop()} ${a.title.en}? Submissions already made for it stay in the database but are no longer shown.`, fr: `Supprimer ${a.id.split('.').pop()} ${a.title.en} ? Les rendus déjà faits restent dans la base mais ne sont plus affichés.` }))) return;
    onUpdate({ ...m, activityIds: m.activityIds.filter((x) => x !== a.id) }, acts.filter((x) => x.id !== a.id));
  };
  return (
    <Card className="p-4" data-module={m.id}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand font-mono text-xs font-bold text-white">{m.id}</span>
        <span className="min-w-0 flex-1 font-semibold">{m.title.en}</span>
        <span className="text-sm text-muted">{mine.length} {pick({ en: 'activities', fr: 'activités' })}</span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-muted hover:bg-raised hover:text-ink"><Pencil size={14} /> {open ? pick({ en: 'Close', fr: 'Fermer' }) : pick({ en: 'Edit module', fr: 'Modifier le module' })}</button>
      </div>
      {open && <div className="mt-3 space-y-3">
        <L10nField label={pick({ en: 'Title', fr: 'Titre' })} value={m.title} onChange={(title) => onChange({ ...m, title })} />
        <L10nField label={pick({ en: 'Summary', fr: 'Résumé' })} value={m.summary} onChange={(summary) => onChange({ ...m, summary })} area />
        <div className="grid gap-3 sm:grid-cols-2">
          <Lines label={pick({ en: 'Objectives', fr: 'Objectifs' })} hint={pick({ en: 'one per line', fr: 'un par ligne' })} value={m.objectives} onChange={(objectives) => onChange({ ...m, objectives })} />
          <Lines label={pick({ en: 'Topics', fr: 'Thèmes' })} hint={pick({ en: 'one per line', fr: 'un par ligne' })} value={m.topics} onChange={(topics) => onChange({ ...m, topics })} />
        </div>
        <label className="block w-40 text-sm font-medium">{pick({ en: 'Slides in the deck', fr: 'Diapositives du deck' })}<input type="number" min={0} value={m.slides} onChange={(e) => onChange({ ...m, slides: Math.max(0, Number(e.target.value) || 0) })} className={input} /></label>
        <PageEditor label={pick({ en: 'Module page (key ideas)', fr: 'Page du module (idées clés)' })} value={m.source ?? ''} onChange={(source) => onChange({ ...m, source, content: parseMarkup(source) })} />
      </div>}
      <div className="mt-3 space-y-2">
        {mine.map((a) => <ActivityEditor key={a.id} a={a} onChange={(x) => onUpdate(m, acts.map((y) => (y.id === x.id ? x : y)))} onRemove={() => remove(a)} />)}
        <Button variant="secondary" className="py-1.5" onClick={add} data-add-activity={m.id}><Plus size={15} /> {pick({ en: 'Add an activity', fr: 'Ajouter une activité' })}</Button>
      </div>
    </Card>);
}

function ProgramEditor({ d, onChange }: { d: CourseDoc; onChange: (d: CourseDoc) => void }) {
  const { pick } = useI18n();
  const sch = d.course.schedule;
  const set = (schedule: Course['schedule']) => onChange({ ...d, course: { ...d.course, schedule } });
  const upd = (i: number, x: Partial<Course['schedule'][number]>) => set(sch.map((s, k) => (k === i ? { ...s, ...x } : s)));
  const move = (i: number, by: number) => { const s = [...sch]; const [x] = s.splice(i, 1); s.splice(i + by, 0, x); set(s); };
  const toggle = (xs: string[], id: string, on: boolean) => (on ? [...xs, id] : xs.filter((x) => x !== id));
  return (
    <div className="space-y-3" data-program>
      <p className="max-w-read text-sm text-muted">{pick({ en: 'One entry per session (a day, a week, a half-day). Tick the modules taught and the activities done in it. Participants see this on Program and on the course page.', fr: 'Une entrée par séance (un jour, une semaine, une demi-journée). Cochez les modules enseignés et les activités faites. Les participants le voient dans Programme et sur la page du cours.' })}</p>
      {sch.map((s, i) => (
        <Card key={i} className="space-y-3 p-4" data-day={i}>
          <div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span>
            <span className="flex-1 font-semibold">{s.day.en || '—'}</span>
            <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-muted hover:text-ink disabled:opacity-30" aria-label="Up"><ArrowUp size={15} /></button>
            <button type="button" disabled={i === sch.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-muted hover:text-ink disabled:opacity-30" aria-label="Down"><ArrowDown size={15} /></button>
            <button type="button" onClick={() => set(sch.filter((_, k) => k !== i))} className="rounded p-1 text-muted hover:text-red-600" aria-label={pick({ en: 'Remove', fr: 'Supprimer' })}><X size={15} /></button></div>
          <L10nField label={pick({ en: 'Session name', fr: 'Nom de la séance' })} hint={pick({ en: 'for example Week 1 or Day 2', fr: 'par exemple Semaine 1 ou Jour 2' })} value={s.day} onChange={(day) => upd(i, { day })} />
          <L10nField label={pick({ en: 'What happens', fr: 'Contenu' })} value={s.title} onChange={(title) => upd(i, { title })} />
          <fieldset className="text-sm"><legend className="font-medium">{pick({ en: 'Modules', fr: 'Modules' })}</legend>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{d.modules.map((m) => <label key={m.id} className="flex items-center gap-1.5"><input type="checkbox" className="accent-[rgb(var(--accent))]" checked={s.moduleIds.includes(m.id)} onChange={(e) => upd(i, { moduleIds: toggle(s.moduleIds, m.id, e.target.checked) })} />{m.id} {m.title.en}</label>)}</div></fieldset>
          <fieldset className="text-sm"><legend className="font-medium">{pick({ en: 'Activities', fr: 'Activités' })}</legend>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{d.activities.map((a) => <label key={a.id} className="flex items-center gap-1.5"><input type="checkbox" className="accent-[rgb(var(--accent))]" checked={s.activityIds.includes(a.id)} onChange={(e) => upd(i, { activityIds: toggle(s.activityIds, a.id, e.target.checked) })} /><span className="font-mono text-xs">{a.id.split('.').pop()}</span> {a.title.en}</label>)}</div></fieldset>
        </Card>))}
      <Button variant="secondary" className="py-1.5" onClick={() => set([...sch, { day: E(`Session ${sch.length + 1}`), title: E(''), moduleIds: [], activityIds: [] }])} data-add-day><Plus size={15} /> {pick({ en: 'Add a session', fr: 'Ajouter une séance' })}</Button>
    </div>);
}

type Tab = 'overview' | 'modules' | 'program' | 'publish';

function CourseEditor({ cid, onClose }: { cid: string; onClose: () => void }) {
  const { pick } = useI18n();
  const members = useMembers(!DEMO);
  const [d, setD] = useState<CourseDoc | null>(null);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void getDoc(doc(db, 'courses', cid)).then((s) => setD(s.data() as CourseDoc)); }, [cid]);
  if (!d) return <Card className="grid place-items-center p-8"><Loader2 className="animate-spin text-muted" /></Card>;
  const change = (x: CourseDoc) => { setD(x); setDirty(true); setMsg(null); };
  const c = d.course;
  const setC = (x: Partial<CourseDoc['course']>) => change({ ...d, course: { ...c, ...x } });
  const enrolled = members.filter((m) => enrolledCourses(m.courses).some((x) => x.id === cid)).length;
  const save = async (patch?: Partial<CourseDoc>) => {
    const next = { ...d, ...patch };
    next.course = { ...next.course, moduleIds: next.modules.map((m) => m.id) };
    setBusy(true);
    try {
      await setDoc(doc(db, 'courses', cid), { ...clean(next), updatedAt: serverTimestamp() });
      void audit(PROFESSOR_EMAIL, 'course builder', { details: `${cid} saved (${next.status}, ${next.modules.length} modules, ${next.activities.length} activities)` });
      setD(next); setDirty(false); setMsg({ ok: true, t: pick({ en: 'Saved.', fr: 'Enregistré.' }) });
    } catch (e) { setMsg({ ok: false, t: String((e as { code?: string }).code ?? e) }); }
    setBusy(false);
  };
  const exportFile = () => {
    const blob = new Blob([JSON.stringify({ format: 'cdo-course', version: 1, id: cid, ...clean(d) }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `course-${cid}.json`; a.click(); URL.revokeObjectURL(a.href);
  };
  const remove = async () => {
    if (enrolled) return;
    if (window.prompt(pick({ en: `Delete the course ${cid}? Type its short name (${cid}) to confirm. Records already made in it stay in the database.`, fr: `Supprimer le cours ${cid} ? Tapez son nom court (${cid}) pour confirmer. Les données déjà créées dans ce cours restent dans la base.` }))?.trim() !== cid) return;
    await deleteDoc(doc(db, 'courses', cid)); void audit(PROFESSOR_EMAIL, 'course builder', { details: `${cid} deleted` }); onClose();
  };
  const TABS: { id: Tab; en: string; fr: string }[] = [{ id: 'overview', en: 'Overview', fr: 'Présentation' }, { id: 'modules', en: 'Modules and activities', fr: 'Modules et activités' }, { id: 'program', en: 'Program', fr: 'Programme' }, { id: 'publish', en: 'Publish', fr: 'Publication' }];
  return (
    <div data-course-editor={cid}>
      <div className="sticky top-14 z-10 -mx-1 mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface/95 px-3 py-2 backdrop-blur">
        <span className="font-semibold">{c.title.en}</span><Chip className={d.status === 'published' ? 'text-ok' : 'text-warn'}>{d.status === 'published' ? pick({ en: 'Published', fr: 'Publié' }) : pick({ en: 'Draft', fr: 'Brouillon' })}</Chip>
        {dirty && <span className="text-xs text-warn">{pick({ en: 'Not saved', fr: 'Non enregistré' })}</span>}
        <span className="ml-auto flex gap-2">
          <Button className="py-1.5" disabled={!dirty || busy} onClick={() => void save()} data-save>{busy ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} {pick({ en: 'Save', fr: 'Enregistrer' })}</Button>
          <Button variant="ghost" className="py-1.5" onClick={() => { if (!dirty || window.confirm(pick({ en: 'Close without saving?', fr: 'Fermer sans enregistrer ?' }))) onClose(); }}>{pick({ en: 'Close', fr: 'Fermer' })}</Button></span>
        {msg && <span role="status" className={cx('w-full text-sm', msg.ok ? 'text-ok' : 'text-red-600')}>{msg.t}</span>}
      </div>
      <div className="mb-4 flex flex-wrap rounded-lg border border-line bg-surface p-0.5 text-sm" role="tablist">
        {TABS.map((x) => <button key={x.id} role="tab" aria-selected={tab === x.id} onClick={() => setTab(x.id)} className={cx('rounded-md px-3 py-1.5', tab === x.id ? 'bg-brand font-semibold text-white' : 'text-muted hover:text-ink')} data-tab={x.id}>{pick(x)}</button>)}
      </div>
      {tab === 'overview' && <Card className="space-y-4 p-5">
        <L10nField label={pick({ en: 'Course title', fr: 'Titre du cours' })} value={c.title} onChange={(title) => setC({ title })} />
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="text-sm font-medium">{pick({ en: 'Code', fr: 'Code' })}<input value={c.code} maxLength={12} onChange={(e) => setC({ code: e.target.value.toUpperCase() })} className={input} /></label>
          <label className="text-sm font-medium">{pick({ en: 'Sessions (days or weeks)', fr: 'Séances (jours ou semaines)' })}<input type="number" min={0} value={c.days ?? ''} onChange={(e) => setC({ days: e.target.value ? Math.max(0, Number(e.target.value)) : undefined })} className={input} /></label>
        </div>
        <L10nField label={pick({ en: 'Tagline', fr: 'Accroche' })} value={c.tagline} onChange={(tagline) => setC({ tagline })} />
        <L10nField label={pick({ en: 'Description', fr: 'Description' })} value={c.description} onChange={(description) => setC({ description })} area />
        <L10nField label={pick({ en: 'Duration', fr: 'Durée' })} hint={pick({ en: 'for example 11 weeks, 4 hours a week', fr: 'par exemple 11 semaines, 4 heures par semaine' })} value={c.duration} onChange={(duration) => setC({ duration })} />
        <L10nField label={pick({ en: 'Audience', fr: 'Public' })} value={c.audience} onChange={(audience) => setC({ audience })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Lines label={pick({ en: 'Prerequisites', fr: 'Prérequis' })} hint={pick({ en: 'one per line', fr: 'un par ligne' })} value={c.prerequisites} onChange={(prerequisites) => setC({ prerequisites })} />
          <Lines label={pick({ en: 'Learning outcomes', fr: 'Acquis d’apprentissage' })} hint={pick({ en: 'one per line', fr: 'un par ligne' })} value={c.outcomes} onChange={(outcomes) => setC({ outcomes })} />
        </div>
        <fieldset className="grid gap-3 sm:grid-cols-3"><legend className="mb-1 text-sm font-semibold">{pick({ en: 'Final exam (default settings; Exams → Settings can change them)', fr: 'Examen final (réglages par défaut ; Examens → Paramètres peut les changer)' })}</legend>
          {(['questions', 'minutes', 'passMark'] as const).map((k) => <label key={k} className="text-sm font-medium">{pick({ questions: { en: 'Questions', fr: 'Questions' }, minutes: { en: 'Minutes', fr: 'Minutes' }, passMark: { en: 'Pass mark /20', fr: 'Note de passage /20' } }[k])}
            <input type="number" min={0} value={c.exam[k]} onChange={(e) => setC({ exam: { ...c.exam, [k]: Math.max(0, Number(e.target.value) || 0) } })} className={input} /></label>)}
        </fieldset>
      </Card>}
      {tab === 'modules' && <div className="space-y-3">
        <p className="max-w-read text-sm text-muted">{pick({ en: 'Modules are numbered M1, M2… in order; exam questions are drawn per module. Each activity gets its page, with the questions participants answer and submit for grading.', fr: 'Les modules sont numérotés M1, M2… dans l’ordre ; les questions d’examen sont tirées par module. Chaque activité a sa page, avec les questions auxquelles les participants répondent et qu’ils rendent pour la correction.' })}</p>
        {d.modules.map((m) => <ModuleEditor key={m.id} cid={cid} m={m} acts={d.activities} onUpdate={(x, activities) => change({ ...d, activities, modules: d.modules.map((y) => (y.id === x.id ? x : y)) })} />)}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="py-1.5" onClick={() => change({ ...d, modules: [...d.modules, blankModule(d.modules.length + 1)] })} data-add-module><Plus size={15} /> {pick({ en: 'Add a module', fr: 'Ajouter un module' })}</Button>
          {d.modules.length > 1 && <Button variant="ghost" className="py-1.5" onClick={() => {
            const last = d.modules[d.modules.length - 1];
            if (d.activities.some((a) => a.moduleId === last.id)) { window.alert(pick({ en: `Remove the activities of ${last.id} first.`, fr: `Supprimez d’abord les activités de ${last.id}.` })); return; }
            change({ ...d, modules: d.modules.slice(0, -1) });
          }}><Trash2 size={15} /> {pick({ en: 'Remove the last module', fr: 'Supprimer le dernier module' })}</Button>}
        </div>
      </div>}
      {tab === 'program' && <ProgramEditor d={d} onChange={change} />}
      {tab === 'publish' && <Card className="space-y-4 p-5" data-publish>
        <div>
          <div className="font-semibold">{d.status === 'published' ? pick({ en: 'Published', fr: 'Publié' }) : pick({ en: 'Draft', fr: 'Brouillon' })}</div>
          <p className="mt-1 max-w-read text-sm text-muted">{pick({ en: 'A draft is visible only to you: choose it in the Course list to prepare activities, exams and announcements. Once published, participants enrolled in it see it, and it is offered on the sign-up page.', fr: 'Un brouillon n’est visible que par vous : choisissez-le dans la liste Cours pour préparer activités, examens et annonces. Une fois publié, les participants inscrits le voient, et il est proposé sur la page d’inscription.' })}</p>
          <Button className="mt-2" disabled={busy} onClick={() => void save({ status: d.status === 'published' ? 'draft' : 'published' })} data-toggle-publish>{d.status === 'published' ? pick({ en: 'Back to draft', fr: 'Repasser en brouillon' }) : pick({ en: 'Save and publish', fr: 'Enregistrer et publier' })}</Button>
        </div>
        <div className="border-t border-line pt-4">
          <div className="font-semibold">{pick({ en: 'Course file', fr: 'Fichier du cours' })}</div>
          <p className="mt-1 max-w-read text-sm text-muted">{pick({ en: 'Download the whole course (overview, modules, activities, program) as a file: a copy to keep, or to load again on Courses and modules.', fr: 'Téléchargez tout le cours (présentation, modules, activités, programme) dans un fichier : une copie à garder, ou à recharger dans Cours et modules.' })}</p>
          <Button variant="secondary" className="mt-2" onClick={exportFile}><Download size={15} /> {pick({ en: 'Download the course file', fr: 'Télécharger le fichier du cours' })}</Button>
        </div>
        <div className="border-t border-line pt-4">
          <div className="font-semibold text-red-600">{pick({ en: 'Delete the course', fr: 'Supprimer le cours' })}</div>
          <p className="mt-1 max-w-read text-sm text-muted">{enrolled ? pick({ en: `${enrolled} participant(s) are enrolled: remove them on Course enrolment first.`, fr: `${enrolled} participant(s) inscrit(s) : retirez-les d’abord dans Inscriptions aux cours.` }) : pick({ en: 'Removes the course from the platform. Download the course file first if you may need it again.', fr: 'Retire le cours de la plateforme. Téléchargez d’abord le fichier du cours si vous pouvez en avoir besoin.' })}</p>
          <Button variant="ghost" className="mt-2 text-red-600" disabled={!!enrolled} onClick={() => void remove()} data-delete-course><Trash2 size={15} /> {pick({ en: 'Delete the course', fr: 'Supprimer le cours' })}</Button>
        </div>
      </Card>}
    </div>);
}

function NewCourse({ onCreated }: { onCreated: (id: string) => void }) {
  const { pick } = useI18n();
  const [id, setId] = useState('');
  const [title, setTitle] = useState('');
  const [err, setErr] = useState('');
  const taken = (x: string) => ['cdo', ...BUILT_IN].includes(x) || courses.some((c) => c.id === x);
  const create = async (doc0: CourseDoc, cid: string) => {
    if (!/^[a-z][a-z0-9-]{1,29}$/.test(cid)) { setErr(pick({ en: 'Short name: 2 to 30 lower-case letters, digits or hyphens, starting with a letter (for example netsec).', fr: 'Nom court : 2 à 30 lettres minuscules, chiffres ou tirets, commençant par une lettre (par exemple netsec).' })); return; }
    if (taken(cid) || (await getDoc(doc(db, 'courses', cid))).exists()) { setErr(pick({ en: 'This short name is already used.', fr: 'Ce nom court est déjà utilisé.' })); return; }
    try { await setDoc(doc(db, 'courses', cid), { ...clean({ ...doc0, status: 'draft' }), updatedAt: serverTimestamp() }); void audit(PROFESSOR_EMAIL, 'course builder', { details: `${cid} created` }); onCreated(cid); }
    catch (e) { setErr(String((e as { code?: string }).code ?? e)); }
  };
  const fromFile = async (f?: File) => {
    if (!f) return; setErr('');
    try {
      const x = JSON.parse(await f.text()) as CourseDoc & { format?: string; id?: string };
      if (x.format !== 'cdo-course' || !x.course || !Array.isArray(x.modules) || !Array.isArray(x.activities)) throw new Error(pick({ en: 'This is not a course file.', fr: 'Ce n’est pas un fichier de cours.' }));
      const cid = (id || x.id || '').trim();
      // Activity ids carry the course name: rename them if the course is loaded under another name.
      const re = (s: string) => (x.id && cid !== x.id && s.startsWith(`${x.id}.`) ? `${cid}.${s.slice(x.id.length + 1)}` : s);
      const acts = x.activities.map((a) => ({ ...a, id: re(a.id) }));
      await create({ status: 'draft', course: { ...x.course, schedule: (x.course.schedule ?? []).map((s) => ({ ...s, activityIds: s.activityIds.map(re) })) }, modules: x.modules.map((m) => ({ ...m, activityIds: m.activityIds.map(re) })), activities: acts }, cid);
    } catch (e) { setErr((e as Error).message); }
  };
  return (
    <Card className="p-5" data-new-course>
      <div className="font-semibold">{pick({ en: 'New course', fr: 'Nouveau cours' })}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr]">
        <label className="text-sm font-medium">{pick({ en: 'Short name', fr: 'Nom court' })} <span className="font-normal text-muted">(netsec)</span><input value={id} onChange={(e) => { setId(e.target.value.toLowerCase().trim()); setErr(''); }} className={input} data-new-id /></label>
        <label className="text-sm font-medium">{pick({ en: 'Title', fr: 'Titre' })}<input value={title} onChange={(e) => setTitle(e.target.value)} className={input} data-new-title /></label>
      </div>
      <p className="mt-1 text-xs text-muted">{pick({ en: 'The short name is permanent: it names the course’s records in the database.', fr: 'Le nom court est définitif : il nomme les données du cours dans la base.' })}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={!id || title.trim().length < 2} onClick={() => void create(blankCourse(title.trim()), id)} data-create><Plus size={15} /> {pick({ en: 'Create the course (draft)', fr: 'Créer le cours (brouillon)' })}</Button>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-raised"><Upload size={15} /> {pick({ en: 'Load a course file', fr: 'Charger un fichier de cours' })}
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void fromFile(e.target.files?.[0]); e.target.value = ''; }} data-course-file /></label>
      </div>
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
    </Card>);
}

export function AdminCourses() {
  const { pick } = useI18n();
  const { drafts } = useCatalog();
  const { choose } = useCourse();
  const [editing, setEditing] = useState('');
  const built = courses.filter((c) => BUILT_IN.includes(c.id));
  const mine = courses.filter((c) => !BUILT_IN.includes(c.id));
  const Row = ({ c, children }: { c: Course; children?: ReactNode }) => (
    <Card className="flex flex-wrap items-center gap-3 p-4">
      <Chip className="font-mono">{c.code}</Chip>
      <div className="min-w-[12rem] flex-1"><div className="font-semibold">{pick(c.title)}</div>
        <div className="text-sm text-muted">{c.moduleIds.length} {pick({ en: 'modules', fr: 'modules' })} · {c.schedule.length} {pick({ en: 'sessions', fr: 'séances' })} · {pick(c.duration)}</div></div>
      {children}
    </Card>);
  if (editing) return <><PageHeader title={pick({ en: 'Course builder', fr: 'Création de cours' })} /><CourseEditor cid={editing} onClose={() => setEditing('')} /></>;
  return (
    <>
      <PageHeader title={pick({ en: 'Courses and modules', fr: 'Cours et modules' })}>{pick({ en: 'Create a course, its modules, activities and program, then publish it. Then choose it in the Course list to prepare its exam, announcements, calendar and enrolment, like any course.', fr: 'Créez un cours, ses modules, activités et programme, puis publiez-le. Choisissez-le ensuite dans la liste Cours pour préparer son examen, ses annonces, son calendrier et ses inscriptions, comme pour tout cours.' })}</PageHeader>
      <section className="mb-6 space-y-2" data-my-courses>
        <h2 className="text-lg font-semibold">{pick({ en: 'Courses you created', fr: 'Cours que vous avez créés' })}</h2>
        {mine.length === 0 && <Card className="p-5 text-sm text-muted">{pick({ en: 'None yet.', fr: 'Aucun pour le moment.' })}</Card>}
        {mine.map((c) => <Row key={c.id} c={c}>
          <Chip className={drafts.includes(c.id) ? 'text-warn' : 'text-ok'}>{drafts.includes(c.id) ? pick({ en: 'Draft', fr: 'Brouillon' }) : pick({ en: 'Published', fr: 'Publié' })}</Chip>
          <Button variant="secondary" className="py-1.5" onClick={() => setEditing(c.id)} data-edit={c.id}><Pencil size={15} /> {pick({ en: 'Edit', fr: 'Modifier' })}</Button>
          <Button variant="ghost" className="py-1.5" onClick={() => choose(c.id)}>{pick({ en: 'Work on it', fr: 'Travailler dessus' })}</Button>
        </Row>)}
      </section>
      <section className="mb-6"><NewCourse onCreated={setEditing} /></section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{pick({ en: 'Built-in courses', fr: 'Cours intégrés' })}</h2>
        <p className="max-w-read text-sm text-muted">{pick({ en: 'These courses are part of the platform itself. Their content changes are made by Claude; everything else (enrolment, exams, settings) works here as for any course.', fr: 'Ces cours font partie de la plateforme elle-même. Leur contenu est modifié par Claude ; tout le reste (inscriptions, examens, réglages) se gère ici comme pour tout cours.' })}</p>
        {built.map((c) => <Row key={c.id} c={c} />)}
      </section>
    </>
  );
}
