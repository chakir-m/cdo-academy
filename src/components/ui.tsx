import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CircleDashed, Clock, Lock, PlayCircle, Send, FileCheck2, AlertTriangle, Lightbulb, Flag, GraduationCap } from 'lucide-react';
import type { ActivityStatus } from '../data/types';
import { useI18n } from '../lib/i18n';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const btn: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:opacity-90',
  secondary: 'bg-surface text-ink border border-line hover:bg-raised',
  ghost: 'text-ink hover:bg-raised',
  danger: 'bg-bad text-white hover:opacity-90',
};

export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...p}
      className={cx('inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed', btn[variant], className)}
    />
  );
}

export function ButtonLink({ to, variant = 'primary', className, children }: { to: string; variant?: Variant; className?: string; children: ReactNode }) {
  return (
    <Link to={to} className={cx('inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition', btn[variant], className)}>
      {children}
    </Link>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-xl border border-line bg-surface', className)}>{children}</div>;
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6">
      {eyebrow && <div className="mb-1 text-sm text-muted">{eyebrow}</div>}
      <h1 className="text-[30px] font-semibold leading-tight tracking-tight">{title}</h1>
      {children && <div className="mt-3 max-w-read text-muted">{children}</div>}
    </header>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5 text-xs font-medium', className)}>{children}</span>;
}

const statusStyle: Record<ActivityStatus, { cls: string; Icon: typeof Lock }> = {
  locked: { cls: 'bg-raised text-muted border-line', Icon: Lock },
  available: { cls: 'bg-accent-soft text-accent border-accent/40', Icon: PlayCircle },
  'in-progress': { cls: 'bg-surface text-accent border-accent', Icon: CircleDashed },
  submitted: { cls: 'bg-warn-soft text-warn border-warn/40', Icon: Send },
  'under-evaluation': { cls: 'bg-warn-soft text-warn border-warn/40', Icon: Clock },
  corrected: { cls: 'bg-ok-soft text-ok border-ok/40', Icon: FileCheck2 },
  completed: { cls: 'bg-ok-soft text-ok border-ok/40', Icon: CheckCircle2 },
};

export function StatusChip({ status }: { status: ActivityStatus }) {
  const { t } = useI18n();
  const { cls, Icon } = statusStyle[status];
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold', cls)}>
      <Icon size={13} aria-hidden /> {t(`st_${status}` as never)}
    </span>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
      </div>
      <span className="w-10 text-right text-sm tabular-nums text-muted">{value}%</span>
    </div>
  );
}

export function ProgressRing({ value, size = 64 }: { value: number; size?: number }) {
  const r = (size - 8) / 2, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${value}%`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="6" className="stroke-raised" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-accent"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-ink text-[13px] font-semibold">{value}%</text>
    </svg>
  );
}

const calloutStyle = {
  tip: { cls: 'border-accent/40 bg-accent-soft', Icon: Lightbulb, key: 'tip' },
  warning: { cls: 'border-warn/50 bg-warn-soft', Icon: AlertTriangle, key: 'warning' },
  checkpoint: { cls: 'border-accent bg-accent-soft', Icon: Flag, key: 'checkpoint' },
  instructor: { cls: 'border-line bg-raised', Icon: GraduationCap, key: 'instructorNote' },
} as const;

export function Callout({ tone, title, children }: { tone: keyof typeof calloutStyle; title?: string; children: ReactNode }) {
  const { t } = useI18n();
  const { cls, Icon, key } = calloutStyle[tone];
  return (
    <div className={cx('my-4 flex gap-3 rounded-xl border-l-4 border p-4', cls)}>
      <Icon size={20} className="mt-0.5 shrink-0" aria-hidden />
      <div>
        <div className="font-semibold">{title ?? t(key)}</div>
        <div className="text-[15px]">{children}</div>
      </div>
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card className="p-4">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </Card>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">{children}</div>;
}

/** Renders `code` spans written with backticks inside plain text. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return <>{parts.map((p, i) => (p.startsWith('`') && p.endsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : <span key={i}>{p}</span>))}</>;
}
