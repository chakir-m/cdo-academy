import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { useI18n } from '../lib/i18n';

const LABELS: Record<string, string> = {
  bash: 'Bash', powershell: 'PowerShell', yaml: 'YAML', json: 'JSON', xml: 'XML', text: 'Text',
  suricata: 'Suricata rule', wireshark: 'Wireshark filter', python: 'Python',
};

/** Text that the Copy button puts on the clipboard: prompts and comment lines removed. */
export function copyText(code: string): string {
  return code
    .split('\n')
    .filter((l) => !/^\s*#(\s|$)/.test(l) || /^#!/.test(l))
    .map((l) => l.replace(/^\s*[$#>] /, ''))
    .join('\n')
    .trim();
}

function highlight(line: string, lang: string): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = line;
  let k = 0;
  const prompt = rest.match(/^(\s*[$>] )/);
  if (prompt && lang !== 'json') { out.push(<span key={k++} className="tok-prompt">{prompt[1]}</span>); rest = rest.slice(prompt[1].length); }
  if (/^\s*#/.test(rest) && lang !== 'json') return [...out, <span key={k++} className="tok-comment">{rest}</span>];
  // strings, placeholders <LIKE_THIS>, and --flags / keys
  const keyRe = lang === 'yaml' || lang === 'suricata' ? String.raw`|\b[a-z_]+(?=:)` : '';
  const re = new RegExp(String.raw`(<[A-Z][A-Z0-9_]*>)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\s--?[a-zA-Z][\w-]*|\b[A-Za-z_]+(?==)` + keyRe + ')', 'g');
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rest))) {
    if (m.index > last) out.push(rest.slice(last, m.index));
    const [tok] = m;
    if (m[1]) out.push(<span key={k++} className="tok-ph">{tok}</span>);
    else if (m[2]) out.push(<span key={k++} className="tok-string">{highlightPlaceholders(tok, () => k++)}</span>);
    else out.push(<span key={k++} className="tok-key">{tok}</span>);
    last = m.index + tok.length;
  }
  if (last < rest.length) out.push(rest.slice(last));
  return out;
}

function highlightPlaceholders(s: string, key: () => number): ReactNode[] {
  return s.split(/(<[A-Z][A-Z0-9_]*>)/g).map((p) => (/^<[A-Z]/.test(p) ? <span key={key()} className="tok-ph">{p}</span> : p));
}

export function CodeBlock({ code, lang = 'bash', title, copy = true }: { code: string; lang?: string; title?: string; copy?: boolean }) {
  const { t, pickS } = useI18n();
  const [done, setDone] = useState(false);
  const lines = code.split('\n');
  const numbered = !!title && /\S\/\S/.test(title) && lines.length > 3;

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyText(code));
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch { /* clipboard blocked */ }
  };

  return (
    <figure className="my-4 overflow-hidden rounded-xl border border-line bg-code text-code-ink dark:border-line">
      <figcaption className="flex items-center justify-between gap-3 bg-code-head px-4 py-2 text-xs text-code-muted">
        <span className="truncate font-mono">{pickS(title ?? LABELS[lang] ?? lang)}</span>
        {copy && (
          <button onClick={onCopy} className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 font-sans font-semibold text-code-ink hover:bg-white/10" aria-label={t('copy')}>
            {done ? <Check size={14} /> : <Copy size={14} />} {done ? t('copied') : t('copy')}
          </button>
        )}
      </figcaption>
      <pre className="overflow-x-auto px-4 py-3 font-mono text-[14px] leading-[1.55]">
        <code>
          {lines.map((l, i) => (
            <div key={i} className="whitespace-pre">
              {numbered && <span className="mr-4 inline-block w-6 select-none text-right text-code-muted">{i + 1}</span>}
              {highlight(l, lang)}
              {l === '' && ' '}
            </div>
          ))}
        </code>
      </pre>
    </figure>
  );
}

export function OutputBlock({ code }: { code: string }) {
  const { t } = useI18n();
  return (
    <figure className="my-3 overflow-hidden rounded-xl border border-line bg-[#292524] text-code-ink">
      <figcaption className="px-4 pt-2 text-xs font-semibold uppercase tracking-wide text-code-muted">{t('output')}</figcaption>
      <pre className="overflow-x-auto px-4 pb-3 pt-1 font-mono text-[14px] leading-[1.55]"><code>{code}</code></pre>
    </figure>
  );
}
