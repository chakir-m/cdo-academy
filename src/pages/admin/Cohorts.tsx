import { useState } from 'react';
import { Archive, Download, History, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { DEMO } from '../../lib/session';
import { downloadJson } from '../../lib/backup';
import { cohortBackup, deleteCohort, markClosed, recordCohort, restoreCohort, useCohorts, useUnrecorded, type Cohort } from '../../lib/cohorts';
import { Button, Card, Chip, cx } from '../../components/ui';

/** Past cohorts of the course in use: restore, download, delete. */
export function PastCohorts({ currentName }: { currentName: string }) {
  const { pick, lang } = useI18n();
  const cohorts = useCohorts(!DEMO);
  const unrecorded = useUnrecorded(!DEMO, cohorts);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [legacyName, setLegacyName] = useState('');
  const fmt = (c: Cohort) => c.closedAt?.toDate().toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium' }) ?? '';
  const run = async (id: string, f: () => Promise<string>) => {
    setBusy(id); setMsg(null);
    try { setMsg({ ok: true, t: await f() }); } catch (e) { setMsg({ ok: false, t: String((e as { code?: string }).code ?? e) }); }
    setBusy('');
  };
  const file = (c: Cohort) => `cohort-${c.course}-${c.name.replace(/[^\w-]+/g, '_').slice(0, 40)}-${new Date().toISOString().slice(0, 10)}.json`;
  const download = (c: Cohort) => run(c.id, async () => { const b = await cohortBackup(c); downloadJson(file(c), b); return pick({ en: `Downloaded: ${Object.values(b.counts).reduce((s, n) => s + n, 0)} records.`, fr: `Téléchargé : ${Object.values(b.counts).reduce((s, n) => s + n, 0)} enregistrements.` }); });
  const restore = (c: Cohort) => {
    const withSettings = !!c.settings && window.confirm(pick({ en: `Restore “${c.name}”: its ${c.members.length} participant(s) follow this course again and find all their work, grades and results.\n\nOK = also put back the course settings of that time (open activities, released corrections, exam settings, cohort name), replacing the current ones.\nCancel = participants only, keep the current settings.`, fr: `Restaurer « ${c.name} » : ses ${c.members.length} participant(s) suivent à nouveau ce cours et retrouvent tous leurs travaux, notes et résultats.\n\nOK = remettre aussi les réglages du cours de l’époque (activités ouvertes, corrections publiées, réglages d’examen, nom du groupe), à la place des réglages actuels.\nAnnuler = les participants seulement, garder les réglages actuels.` }));
    if (!window.confirm(pick({ en: `Restore “${c.name}” now${withSettings ? ', with its settings' : ', participants only'}?`, fr: `Restaurer « ${c.name} » maintenant${withSettings ? ', avec ses réglages' : ', participants seulement'} ?` }))) return;
    void run(c.id, async () => { const n = await restoreCohort(c, withSettings); return pick({ en: `${n} participant(s) restored. They are on Participants again.`, fr: `${n} participant(s) restauré(s). Ils sont à nouveau dans Participants.` }); });
  };
  const remove = (c: Cohort) => {
    if (window.prompt(pick({ en: `Delete “${c.name}” permanently?\n\nAll its records in this course (submissions, grades, exams, results, certificates, survey answers) are erased. A file with everything is downloaded first. Accounts are kept, and so is the work of anyone who follows this course again.\n\nType DELETE to confirm.`, fr: `Supprimer définitivement « ${c.name} » ?\n\nToutes ses données dans ce cours (rendus, notes, examens, résultats, certificats, réponses à l’évaluation) sont effacées. Un fichier avec tout est d’abord téléchargé. Les comptes sont conservés, ainsi que le travail de toute personne qui suit à nouveau ce cours.\n\nTapez DELETE pour confirmer.` }))?.trim().toUpperCase() !== 'DELETE') return;
    void run(c.id, async () => {
      const b = await cohortBackup(c); downloadJson(file(c), b); // the copy first, then the erase
      const n = await deleteCohort(c);
      return pick({ en: `Deleted: ${n} records erased. The downloaded file keeps a copy.`, fr: `Supprimé : ${n} enregistrements effacés. Le fichier téléchargé en garde une copie.` });
    });
  };
  return (
    <section className="mt-6 max-w-read" data-past-cohorts>
      <h2 className="flex items-center gap-2 text-lg font-semibold"><History size={18} /> {pick({ en: 'Past cohorts of this course', fr: 'Anciens groupes de ce cours' })}</h2>
      <p className="mt-1 text-sm text-muted">{pick({ en: 'Closed cohorts keep everything in the database. Restore brings the participants back with all their work; Download saves a file; Delete erases the cohort’s records after downloading them.', fr: 'Les groupes fermés gardent tout dans la base. Restaurer fait revenir les participants avec tout leur travail ; Télécharger enregistre un fichier ; Supprimer efface les données du groupe après les avoir téléchargées.' })}</p>
      {msg && <p role="status" className={cx('mt-3 rounded-lg px-4 py-2 text-sm', msg.ok ? 'bg-ok-soft text-ok' : 'bg-red-500/10 text-red-700 dark:text-red-300')}>{msg.t}</p>}
      {unrecorded.length > 0 && <Card className="mt-3 border-warn/40 p-4 text-sm" data-unrecorded>
        <div className="font-semibold">{pick({ en: `${unrecorded.length} past participant(s) not in a cohort yet`, fr: `${unrecorded.length} ancien(s) participant(s) pas encore dans un groupe` })}</div>
        <p className="mt-1 text-muted">{pick({ en: 'They were moved to Past cohorts before cohorts were recorded. Record them as one cohort so you can restore, download or delete it like the others. Nothing else changes.', fr: 'Ils ont été déplacés vers les anciens groupes avant l’enregistrement des groupes. Enregistrez-les comme un groupe pour pouvoir le restaurer, le télécharger ou le supprimer comme les autres. Rien d’autre ne change.' })}</p>
        <div className="mt-1 text-xs text-muted">{unrecorded.slice(0, 8).map((m) => m.name).join(', ')}{unrecorded.length > 8 ? '…' : ''}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <input value={legacyName} onChange={(e) => setLegacyName(e.target.value)} placeholder={pick({ en: 'Cohort name, e.g. December 2026', fr: 'Nom du groupe, ex. décembre 2026' })} className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5" />
          <Button variant="secondary" className="py-1.5" disabled={legacyName.trim().length < 3 || busy === 'legacy'} onClick={() => void run('legacy', async () => { await recordCohort(unrecorded, legacyName.trim()); setLegacyName(''); return pick({ en: 'Cohort recorded.', fr: 'Groupe enregistré.' }); })} data-record><Archive size={15} /> {pick({ en: 'Record as a cohort', fr: 'Enregistrer comme groupe' })}</Button>
        </div>
      </Card>}
      {cohorts.length === 0 ? <Card className="mt-3 p-5 text-sm text-muted">{pick({ en: `None yet. Closing “${currentName}” below records it here.`, fr: `Aucun pour le moment. Fermer « ${currentName} » ci-dessous l’enregistre ici.` })}</Card> : (
        <Card className="mt-3 overflow-hidden"><ul className="divide-y divide-line">{cohorts.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3" data-cohort={c.id}>
            <div className="min-w-[12rem] flex-1">
              <div className="font-semibold">{c.name}</div>
              <div className="text-sm text-muted">{c.members.length} {pick({ en: 'participants', fr: 'participants' })} · {pick({ en: 'closed', fr: 'fermé le' })} {fmt(c)}{c.legacy ? ` · ${pick({ en: 'recorded later', fr: 'enregistré après coup' })}` : ''}</div>
            </div>
            {c.state === 'restored' && <Chip className="text-ok">{pick({ en: 'Restored', fr: 'Restauré' })}</Chip>}
            {busy === c.id ? <Loader2 size={18} className="animate-spin text-muted" /> : <div className="flex flex-wrap gap-2">
              {c.state === 'closed' ? <Button variant="secondary" className="py-1.5" onClick={() => restore(c)} data-restore={c.id}><RotateCcw size={15} /> {pick({ en: 'Restore', fr: 'Restaurer' })}</Button>
                : <Button variant="ghost" className="py-1.5" onClick={() => void run(c.id, async () => { await markClosed(c); return pick({ en: 'Marked as closed. Close the current cohort to take its participants out again.', fr: 'Marqué comme fermé. Fermez le groupe actuel pour retirer à nouveau ses participants.' }); })}>{pick({ en: 'Mark as closed', fr: 'Marquer comme fermé' })}</Button>}
              <Button variant="ghost" className="py-1.5" onClick={() => void download(c)} data-download={c.id}><Download size={15} /> {pick({ en: 'Download', fr: 'Télécharger' })}</Button>
              <Button variant="ghost" className="py-1.5 text-red-600" disabled={c.state !== 'closed'} title={c.state !== 'closed' ? pick({ en: 'A restored cohort cannot be deleted', fr: 'Un groupe restauré ne peut pas être supprimé' }) : undefined} onClick={() => remove(c)} data-delete-cohort={c.id}><Trash2 size={15} /> {pick({ en: 'Delete', fr: 'Supprimer' })}</Button>
            </div>}
          </li>))}</ul></Card>)}
    </section>
  );
}
