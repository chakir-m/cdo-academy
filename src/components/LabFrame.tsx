import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useSession } from '../lib/session';
import { saveSubmission, startNewAttempt, useCol, type Allowance, type Submission } from '../lib/data';
import type { Activity } from '../data/types';
import { Button } from './ui';

/**
 * Plays one of the professor's interactive game labs (public/labs/<space>/<lab>/), unchanged, in a frame of the same site.
 * The lab talks to this page through window.__cdoLab (see public/labs/fund/assets/bridge.js):
 * - the signed-in account; the trainer dashboard only for the professor;
 * - a participant's result is their submission of the activity (submissions/{uid}__{activityId}, answersJson = the lab's record);
 * - a retake is a new attempt the professor allowed (allowance), and the earlier one goes to history as for any activity;
 * - the professor's dashboard lists every participant's latest result for this activity.
 */
export interface LabHost {
  lab: string;
  role: string;
  user: { uid: string; displayName: string };
  isOpen: () => boolean;
  list: () => Promise<{ keys: string[] }>;
  get: (key: string) => Promise<{ value: string } | null>;
  set: (key: string, value: string) => Promise<{ key: string; value: string }>;
  retakes: () => Promise<number>;
  done: () => void;
}
declare global { interface Window { __cdoLab?: LabHost } }

export function labSrc(a: Activity) {
  const space = a.id.includes('.') ? a.id.split('.')[0] : 'cdo';
  return `${import.meta.env.BASE_URL}labs/${space}/${a.lab}/index.html`;
}

export default function LabFrame({ a, courseId, locked }: { a: Activity; courseId: string; locked: boolean }) {
  const { pick } = useI18n();
  const { uid, role, userName, submissions } = useSession();
  const navigate = useNavigate();
  const allowances = useCol<Allowance>('allowance', role === 'participant' && !!uid, uid);
  const [full, setFull] = useState(false);
  const live = useRef({ submissions, allowances, locked });
  live.current = { submissions, allowances, locked };

  useEffect(() => {
    if (!uid || !role || !a.lab) return;
    const prof = role === 'professor';
    const mine = (): Submission | undefined => live.current.submissions.find((s) => s.uid === uid && s.activityId === a.id);
    const host: LabHost = {
      lab: a.lab, role, user: { uid, displayName: userName || 'Participant' },
      isOpen: () => !live.current.locked,
      list: async () => ({
        keys: live.current.submissions.filter((s) => s.activityId === a.id && s.status === 'submitted' && (prof || s.uid === uid)).map((s) => `resp:${s.uid}`),
      }),
      get: async (key) => {
        const s = live.current.submissions.find((x) => x.activityId === a.id && x.uid === key.slice(5) && (prof || x.uid === uid));
        return s ? { value: s.answersJson } : null;
      },
      set: async (key, value) => {
        if (prof) return { key, value }; // professor preview: not saved
        const record = JSON.parse(value) as Record<string, unknown>;
        let s = mine();
        let attempt = s?.attempt ?? 1;
        // Playing again after a result: the platform's new attempt (the earlier result is kept in history).
        if (s?.status === 'submitted') { await startNewAttempt(s); attempt += 1; s = undefined; }
        await saveSubmission(uid, a.id, record, true, attempt);
        return { key, value };
      },
      retakes: async () => {
        if (prof) return 0;
        const al = live.current.allowances.find((x) => x.activityId === a.id);
        if (!al) return 0;
        if (al.max === 0) return -1;
        return Math.max(0, al.max - (mine()?.attempt ?? 1));
      },
      done: () => navigate(`/course/${courseId}/module/${a.moduleId}`),
    };
    window.__cdoLab = host;
    return () => { if (window.__cdoLab === host) delete window.__cdoLab; };
  }, [uid, role, userName, a, courseId, navigate]);

  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [full]);

  if (!uid || !role) return null;
  return (
    <div data-lab-frame className={full ? 'fixed inset-0 z-50 flex flex-col bg-bg' : 'mb-6 overflow-hidden rounded-2xl border border-line'}>
      <div className="flex items-center gap-2 border-b border-line bg-raised px-3 py-1.5 text-xs text-muted">
        <span className="min-w-0 flex-1 truncate">{pick({ en: 'Interactive lab (in French)', fr: 'Lab interactif' })}</span>
        <Button variant="ghost" className="py-1 text-xs" onClick={() => setFull(!full)} aria-label={full ? pick({ en: 'Exit full screen', fr: 'Quitter le plein écran' }) : pick({ en: 'Full screen', fr: 'Plein écran' })}>
          {full ? <Minimize2 size={14} /> : <Maximize2 size={14} />} {full ? pick({ en: 'Exit full screen', fr: 'Quitter le plein écran' }) : pick({ en: 'Full screen', fr: 'Plein écran' })}
        </Button>
      </div>
      <iframe key={`${a.id}|${uid}`} title={pick(a.title)} src={labSrc(a)} className={full ? 'w-full flex-1' : 'block h-[calc(100dvh-7rem)] min-h-[540px] w-full'} />
    </div>
  );
}
