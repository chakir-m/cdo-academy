import { useEffect, useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CircleDashed, Clock, Lock, PlayCircle, Send, FileCheck2, AlertTriangle, Lightbulb, Flag, GraduationCap } from 'lucide-react';
import type { ActivityStatus } from '../data/types';
import { useI18n } from '../lib/i18n';
import { toneOf } from '../lib/theme';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const btn: Record<Variant, string> = {
  primary: 'bg-brand text-white shadow-[0_8px_20px_-8px_rgb(var(--accent)/.7)] hover:brightness-110 hover:-translate-y-px',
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

export function Card({ className, children, id, ...rest }: { className?: string; children: ReactNode; id?: string } & { [k: `data-${string}`]: string | boolean | undefined }) {
  return <div id={id} {...rest} className={cx('rounded-2xl border border-line bg-surface shadow-soft', className)}>{children}</div>;
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6">
      {eyebrow && <div className="mb-1 text-sm text-muted">{eyebrow}</div>}
      <h1 className="text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">{title}</h1>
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

function useGrow(value: number) {
  const [v, setV] = useState(0);
  useEffect(() => { const id = requestAnimationFrame(() => setV(value)); return () => cancelAnimationFrame(id); }, [value]);
  return v;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const w = useGrow(value);
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="bar-fill h-full rounded-full bg-brand" style={{ width: `${w}%` }} />
      </div>
      <span className="w-10 text-right text-sm tabular-nums text-muted">{value}%</span>
    </div>
  );
}

export function ProgressRing({ value, size = 64, light }: { value: number; size?: number; light?: boolean }) {
  const r = (size - 10) / 2, c = 2 * Math.PI * r;
  const v = useGrow(value);
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${value}%`}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={light ? '#fff' : 'rgb(var(--accent))'} /><stop offset="1" stopColor={light ? '#FFEDD5' : 'rgb(var(--accent2))'} /></linearGradient></defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="8" className={light ? 'stroke-white/20' : 'stroke-raised'} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="8" strokeLinecap="round" stroke={`url(#${id})`}
        strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)' }} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className={cx('text-[15px] font-semibold', light ? 'fill-white' : 'fill-ink')}>{value}%</text>
    </svg>
  );
}

/** Coloured square with the Part number, e.g. P5. */
export function PartTile({ id, size = 'md' }: { id: string; size?: 'sm' | 'md' | 'lg' }) {
  const s = size === 'sm' ? 'h-6 w-6 rounded-md text-[10px]' : size === 'lg' ? 'h-14 w-14 rounded-2xl text-lg' : 'h-11 w-11 rounded-xl text-sm';
  return <span className={cx('grid shrink-0 place-items-center bg-gradient-to-br font-mono font-bold text-white shadow-sm', toneOf(id).grad, s)}>{id}</span>;
}

/** Gradient banner at the top of a page, with a decorative network drawing. */
export function Hero({ tone, children, className }: { tone?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx('relative mb-6 overflow-hidden rounded-3xl p-6 text-white shadow-lift dark:brightness-[.88] sm:p-8', tone ? `bg-gradient-to-br ${toneOf(tone).grad}` : className?.includes('bg-gradient') ? '' : 'bg-brand', className)}>
      <div className="grid-pattern pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
      <NetworkArt className="pointer-events-none absolute -right-4 top-1/2 hidden h-[88%] max-h-64 -translate-y-1/2 text-white/70 sm:block" />
      <div className="relative">{children}</div>
    </section>
  );
}

export function NetworkArt({ className }: { className?: string }) {
  const nodes: [number, number, number][] = [[60, 40, 5], [150, 30, 4], [230, 70, 6], [110, 110, 7], [200, 150, 4], [280, 130, 5], [70, 180, 4], [160, 200, 5], [250, 210, 6]];
  const links = [[0, 1], [1, 2], [0, 3], [1, 3], [3, 4], [2, 5], [4, 5], [3, 6], [6, 7], [4, 7], [7, 8], [5, 8]];
  return (
    <svg viewBox="0 0 320 240" className={className} fill="none" aria-hidden>
      {links.map(([a, b], i) => <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke="currentColor" strokeOpacity=".35" strokeWidth="1.2" />)}
      {nodes.map(([x, y, r], i) => (
        <g key={i} className="animate-glow" style={{ animationDelay: `${i * 0.35}s` }}>
          <circle cx={x} cy={y} r={r + 6} fill="currentColor" fillOpacity=".12" />
          <circle cx={x} cy={y} r={r} fill="currentColor" />
        </g>
      ))}
      <g transform="translate(118 78)"><g className="animate-float">
        <path d="M32 2l26 11v19c0 17-11 31-26 38C17 63 6 49 6 32V13L32 2z" fill="white" fillOpacity=".18" stroke="white" strokeWidth="2" />
        <path d="M21 34l8 8 15-16" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g></g>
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

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <Card className="card-hover p-4">
      <div className="flex items-center justify-between text-sm text-muted">{label}{icon && <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent">{icon}</span>}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </Card>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">{children}</div>;
}

/** Renders `code` spans written with backticks inside plain text. */
/** Text with `code`, **bold** and internal links written [label](/path) (paths inside the site only). */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)\s\\/][^)\s\\]*\))/g);
  return <>{parts.map((p, i) => {
    if (p.startsWith('`') && p.endsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.length > 4 && p.startsWith('**') && p.endsWith('**')) return <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>;
    const m = /^\[([^\]]+)\]\((\/[^)\s\\/][^)\s\\]*)\)$/.exec(p);
    if (m) return <Link key={i} to={m[2]} className="font-semibold text-accent underline underline-offset-2">{m[1]}</Link>;
    return <span key={i}>{p}</span>;
  })}</>;
}

/** View switcher: a row of small icon buttons (with a label from sm up). The current view stays the first and default. */
export function ViewSwitch<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; Icon: typeof Lock }[]; label: string }) {
  return (
    <div className="flex rounded-lg border border-line bg-surface p-0.5 text-sm" role="group" aria-label={label} data-view-switch>
      {options.map(({ id, label: l, Icon }) => (
        <button key={id} type="button" onClick={() => onChange(id)} aria-pressed={value === id} title={l} data-view={id}
          className={cx('flex items-center gap-1.5 rounded-md px-2.5 py-1.5', value === id ? 'bg-brand font-semibold text-white' : 'text-muted hover:text-ink')}>
          <Icon size={15} /><span className="hidden sm:inline">{l}</span></button>))}
    </div>
  );
}
