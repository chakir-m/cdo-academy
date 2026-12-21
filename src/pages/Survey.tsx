import { bare, cfgId, cfgPath, inSpace, rid } from '../lib/space';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, doc, onSnapshot, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { Download, MessageSquareHeart, Printer, Send } from 'lucide-react';
import { db } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { useDoc } from '../lib/data';
import { Button, Card, PageHeader, Stat, cx } from '../components/ui';
import { downloadCsv } from './admin/Admin';

// End-of-course feedback survey (rules in firestore.rules):
// - config/survey     { open }                           the professor opens and closes it
// - surveys/{uid}     { ratings: { key: 1..5 }, nps: 0..10, text: { key: string }, submittedAt }
//   one answer per participant, written once; only the professor and its author can read it.
//   The professor's results page shows averages and comments without names.

type L = { en: string; fr: string };
export const RATINGS: { id: string; q: L }[] = [
  { id: 'overall', q: { en: 'Overall, how satisfied are you with the program?', fr: 'Globalement, êtes-vous satisfait(e) du programme ?' } },
  { id: 'objectives', q: { en: 'The learning objectives were clear and met.', fr: 'Les objectifs pédagogiques étaient clairs et atteints.' } },
  { id: 'content', q: { en: 'The content was relevant to my work.', fr: 'Le contenu était pertinent pour mon travail.' } },
  { id: 'labs', q: { en: 'The labs and exercises helped me understand.', fr: 'Les labs et exercices m’ont aidé(e) à comprendre.' } },
  { id: 'trainer', q: { en: 'The trainer explained clearly and answered questions well.', fr: 'Le formateur expliquait clairement et répondait bien aux questions.' } },
  { id: 'pace', q: { en: 'The pace and the time per topic were right.', fr: 'Le rythme et le temps par thème étaient adaptés.' } },
  { id: 'organisation', q: { en: 'The organisation (rooms, schedule, logistics) was good.', fr: 'L’organisation (salles, horaires, logistique) était bonne.' } },
  { id: 'platform', q: { en: 'The CDO platform was easy to use.', fr: 'La plateforme CDO était facile à utiliser.' } },
];
export const TEXTS: { id: string; q: L }[] = [
  { id: 'best', q: { en: 'What was the most useful part for you?', fr: 'Quelle partie vous a été la plus utile ?' } },
  { id: 'improve', q: { en: 'What should be improved?', fr: 'Que faudrait-il améliorer ?' } },
  { id: 'topics', q: { en: 'Which topics would you like in a next course?', fr: 'Quels thèmes aimeriez-vous dans une prochaine formation ?' } },
  { id: 'comments', q: { en: 'Any other comment', fr: 'Autre commentaire' } },
];
const SCALE: L[] = [
  { en: 'Strongly disagree', fr: 'Pas du tout d’accord' }, { en: 'Disagree', fr: 'Pas d’accord' }, { en: 'Neutral', fr: 'Neutre' },
  { en: 'Agree', fr: 'D’accord' }, { en: 'Strongly agree', fr: 'Tout à fait d’accord' },
];
export interface SurveyAnswer { id: string; ratings: Record<string, number>; nps: number; text: Record<string, string>; submittedAt?: Timestamp }
export const useSurveyOpen = (live: boolean) => !!useDoc<{ open?: boolean }>(cfgPath('survey'), live)?.open;

/** Participant: the survey form, answered once. */
export function SurveyPage() {
  const { pick } = useI18n();
  const { uid, role } = useSession();
  const live = role === 'participant' && !!uid;
  const open = useSurveyOpen(live);
  const mine = useDoc<Partial<SurveyAnswer>>(`surveys/${rid(uid ?? '_')}`, live);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [nps, setNps] = useState<number | null>(null);
  const [text, setText] = useState<Record<string, string>>({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const done = !!mine?.submittedAt;
  const missing = RATINGS.filter((r) => !ratings[r.id]).length + (nps === null ? 1 : 0);
  const submit = async () => {
    if (!uid || missing) return;
    setBusy(true); setErr('');
    try { await setDoc(doc(db, 'surveys', rid(uid)), { ratings, nps, text: Object.fromEntries(TEXTS.map((t) => [t.id, (text[t.id] ?? '').slice(0, 2000)])), submittedAt: serverTimestamp() }); }
    catch (e) { setErr(String((e as { code?: string }).code ?? e)); }
    setBusy(false);
  };
  return (
    <>
      <PageHeader title={pick({ en: 'Course feedback', fr: 'Évaluation de la formation' })}>{pick({ en: 'Your opinion helps improve the next sessions. It takes about 3 minutes. The trainer sees the results without your name.', fr: 'Votre avis aide à améliorer les prochaines sessions. Comptez environ 3 minutes. Le formateur voit les résultats sans votre nom.' })}</PageHeader>
      {done ? <Card className="max-w-read p-6"><div className="flex items-center gap-3 font-semibold"><MessageSquareHeart className="text-accent" /> {pick({ en: 'Thank you, your feedback is recorded.', fr: 'Merci, votre avis est enregistré.' })}</div></Card>
      : !open ? <Card className="max-w-read p-6 text-muted">{pick({ en: 'The survey is not open yet. The trainer opens it at the end of the course.', fr: 'L’évaluation n’est pas encore ouverte. Le formateur l’ouvre à la fin de la formation.' })}</Card>
      : <div className="max-w-read space-y-4">
          <Card className="divide-y divide-line">{RATINGS.map((r, i) => (
            <fieldset key={r.id} className="p-4"><legend className="mb-2 font-medium">{i + 1}. {pick(r.q)}</legend>
              <div className="flex flex-wrap gap-1.5">{SCALE.map((s, k) => (
                <button key={k} type="button" aria-pressed={ratings[r.id] === k + 1} onClick={() => setRatings((p) => ({ ...p, [r.id]: k + 1 }))}
                  className={cx('rounded-lg border px-3 py-1.5 text-sm', ratings[r.id] === k + 1 ? 'border-accent bg-accent font-semibold text-white' : 'border-line text-muted hover:bg-raised hover:text-ink')}>{k + 1} · {pick(s)}</button>))}</div>
            </fieldset>))}</Card>
          <Card className="p-4"><div className="mb-2 font-medium">{RATINGS.length + 1}. {pick({ en: 'How likely are you to recommend this course to a colleague? (0 = not at all, 10 = certainly)', fr: 'Recommanderiez-vous cette formation à un collègue ? (0 = pas du tout, 10 = certainement)' })}</div>
            <div className="flex flex-wrap gap-1">{Array.from({ length: 11 }, (_, k) => (
              <button key={k} type="button" aria-pressed={nps === k} onClick={() => setNps(k)} className={cx('h-9 w-9 rounded-lg border text-sm tabular-nums', nps === k ? 'border-accent bg-accent font-semibold text-white' : 'border-line text-muted hover:bg-raised')}>{k}</button>))}</div>
          </Card>
          <Card className="space-y-4 p-4">{TEXTS.map((t) => (
            <label key={t.id} className="block"><span className="mb-1 block font-medium">{pick(t.q)} <span className="text-xs font-normal text-muted">({pick({ en: 'optional', fr: 'facultatif' })})</span></span>
              <textarea value={text[t.id] ?? ''} onChange={(e) => setText((p) => ({ ...p, [t.id]: e.target.value }))} maxLength={2000} rows={3} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm" /></label>))}</Card>
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          <div className="flex items-center gap-3"><Button disabled={!!missing || busy} onClick={() => void submit()}><Send size={16} /> {pick({ en: 'Send my feedback', fr: 'Envoyer mon avis' })}</Button>
            {missing > 0 && <span className="text-sm text-muted">{pick({ en: `${missing} question(s) left`, fr: `${missing} question(s) restante(s)` })}</span>}</div>
        </div>}
    </>
  );
}

export function useAnswers(enabled: boolean) {
  const [v, setV] = useState<SurveyAnswer[]>([]);
  useEffect(() => {
    if (!enabled) { setV([]); return; }
    return onSnapshot(collection(db, 'surveys'), (s) => setV(s.docs.filter((d) => inSpace(d.id)).map((d) => ({ id: bare(d.id), ...(d.data() as Omit<SurveyAnswer, 'id'>) }))), () => setV([]));
  }, [enabled]);
  return v;
}
const mean = (xs: number[]) => xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0;
const shuffle = <T,>(xs: T[]) => [...xs].sort((a, b) => String(a).localeCompare(String(b)));

/** Professor: open/close the survey and read the anonymous results. */
export function AdminSurvey() {
  const { pick } = useI18n();
  const { role, members, hiddenMenus } = useSession();
  const live = role === 'professor';
  const open = useSurveyOpen(live);
  const all = useAnswers(live);
  const ans = all.filter((a) => members.some((m) => m.id === a.id));
  const [err, setErr] = useState('');
  const npsScore = ans.length ? Math.round(((ans.filter((a) => a.nps >= 9).length - ans.filter((a) => a.nps <= 6).length) / ans.length) * 100) : 0;
  const toggle = () => { setErr(''); setDoc(doc(db, 'config', cfgId('survey')), { open: !open, ...(open ? {} : { openedAt: serverTimestamp() }) }, { merge: true }).catch((e) => setErr(String(e.code ?? e))); };
  const exportCsv = () => downloadCsv('cdo-survey-anonymous.csv', [
    ['#', ...RATINGS.map((r) => r.q.en), 'Recommend (0-10)', ...TEXTS.map((t) => t.q.en)],
    ...shuffle(ans.map((a) => a.id)).map((id, i) => { const a = ans.find((x) => x.id === id)!; return [i + 1, ...RATINGS.map((r) => a.ratings?.[r.id] ?? ''), a.nps, ...TEXTS.map((t) => a.text?.[t.id] ?? '')]; }),
  ]);
  return (
    <>
      <PageHeader title={pick({ en: 'Course feedback survey', fr: 'Questionnaire d’évaluation' })}>{pick({ en: 'Open the survey at the end of the course. Participants see it in their menu and on their dashboard. Results are shown without names.', fr: 'Ouvrez le questionnaire à la fin de la formation. Les participants le voient dans leur menu et sur leur tableau de bord. Les résultats sont affichés sans les noms.' })}</PageHeader>
      <Card className="mb-4 flex flex-wrap items-center gap-3 p-4">
        <span className={cx('rounded-full px-3 py-1 text-sm font-semibold', open ? 'bg-ok-soft text-ok' : 'bg-raised text-muted')}>{open ? pick({ en: 'Open', fr: 'Ouvert' }) : pick({ en: 'Closed', fr: 'Fermé' })}</span>
        <Button variant={open ? 'secondary' : 'primary'} onClick={toggle}>{open ? pick({ en: 'Close the survey', fr: 'Fermer le questionnaire' }) : pick({ en: 'Open the survey', fr: 'Ouvrir le questionnaire' })}</Button>
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" disabled={!ans.length} onClick={exportCsv}><Download size={16} /> {pick({ en: 'Export (CSV)', fr: 'Exporter (CSV)' })}</Button>
          <Button variant="secondary" disabled={!ans.length} onClick={() => window.print()}><Printer size={16} /> {pick({ en: 'Print', fr: 'Imprimer' })}</Button>
        </div>
      </Card>
      {hiddenMenus.survey && <Card className="mb-4 p-4 text-sm"><span role="status">{pick({ en: 'The Course feedback menu is switched off in Settings, so participants cannot see the survey even when it is open. Switch it on in ', fr: 'Le menu Évaluation du cours est désactivé dans les Paramètres : les participants ne voient pas le questionnaire même ouvert. Activez-le dans ' })}<Link to="/admin/settings" className="font-semibold text-accent underline">{pick({ en: 'Settings', fr: 'Paramètres' })}</Link>.</span></Card>}
      {err && <Card className="mb-4 p-4 text-sm text-red-600"><span role="alert">{err}</span></Card>}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={pick({ en: 'Responses', fr: 'Réponses' })} value={`${ans.length} / ${members.length}`} />
        <Stat label={pick({ en: 'Overall satisfaction', fr: 'Satisfaction globale' })} value={ans.length ? `${mean(ans.map((a) => a.ratings?.overall ?? 0))} / 5` : '—'} />
        <Stat label={pick({ en: 'Average of all ratings', fr: 'Moyenne des notes' })} value={ans.length ? `${mean(ans.flatMap((a) => Object.values(a.ratings ?? {})))} / 5` : '—'} />
        <Stat label="NPS" value={ans.length ? String(npsScore) : '—'} hint={pick({ en: '% promoters (9-10) minus % detractors (0-6)', fr: '% promoteurs (9-10) moins % détracteurs (0-6)' })} />
      </div>
      {ans.length === 0 ? <Card className="p-8 text-center text-muted">{pick({ en: 'No response yet.', fr: 'Aucune réponse pour le moment.' })}</Card> : <>
        <Card className="mb-4 p-5"><div className="mb-3 font-semibold">{pick({ en: 'Ratings (1 to 5)', fr: 'Notes (1 à 5)' })}</div>
          <div className="space-y-3">{RATINGS.map((r) => { const xs = ans.map((a) => a.ratings?.[r.id]).filter((x): x is number => !!x); const m = mean(xs); return (
            <div key={r.id} className="grid items-center gap-2 sm:grid-cols-[1fr_14rem_3rem]"><span className="text-sm">{pick(r.q)}</span>
              <div className="h-2.5 overflow-hidden rounded-full bg-raised"><div className={cx('h-full rounded-full', m >= 4 ? 'bg-ok' : m >= 3 ? 'bg-amber-500' : 'bg-red-600')} style={{ width: `${(m / 5) * 100}%` }} /></div>
              <span className="text-right text-sm font-semibold tabular-nums">{m}</span></div>); })}</div>
        </Card>
        {TEXTS.map((t) => { const xs = shuffle(ans.map((a) => (a.text?.[t.id] ?? '').trim()).filter(Boolean)); return (
          <Card key={t.id} className="mb-4 p-5"><div className="mb-2 font-semibold">{pick(t.q)} <span className="text-sm font-normal text-muted">({xs.length})</span></div>
            {xs.length ? <ul className="space-y-2">{xs.map((x, i) => <li key={i} className="whitespace-pre-line rounded-lg bg-raised/60 px-3 py-2 text-sm">{x}</li>)}</ul> : <p className="text-sm text-muted">—</p>}
          </Card>); })}
      </>}
      <p className="no-print text-xs text-muted">{pick({ en: 'Participants answer once. Comments are listed in alphabetical order, not by person.', fr: 'Les participants répondent une seule fois. Les commentaires sont classés par ordre alphabétique, pas par personne.' })} <Link to="/admin/participants" className="underline">{pick({ en: 'Participants', fr: 'Participants' })}</Link></p>
    </>
  );
}
