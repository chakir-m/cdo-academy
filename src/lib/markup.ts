import type { Block, Question } from '../data/types';

// Course builder: the professor writes a module or activity page as plain text, which becomes the same content
// blocks the built-in courses use (components/Content.tsx). One line per element:
//
//   ## Heading                 ### Smaller heading
//   Any other line             a paragraph (lines that follow each other join into one paragraph)
//   - item / 1. item           a list (numbered with "1.")
//   > tip: text                a box: tip, warning, checkpoint or note (note = instructor)
//   ```bash … ```              a command block with a copy button (```output … ``` for command output)
//   | a | b |                  a table (the first row is the heading)
//   ![description](https://…)  a picture
//   ?? step 1: Title           a numbered step: what follows, up to the next step or heading, goes inside
//   ? long: question           a question with a text box (also: short, evidence)
//   ? single: question | A | B | C    one choice among options (multi: several choices)
//
// **bold** and `code` work inside text. Questions get ids q1, q2… in order.

const CALLOUT: Record<string, 'tip' | 'warning' | 'checkpoint' | 'instructor'> = { tip: 'tip', warning: 'warning', checkpoint: 'checkpoint', note: 'instructor', instructor: 'instructor' };
const t = (s: string) => ({ en: s.trim() });

export function parseMarkup(src: string): Block[] {
  const lines = src.replace(/\r/g, '').split('\n');
  const top: Block[] = [];
  let into: Block[] = top; // the current step's blocks, or the page
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let table: string[][] | null = null;
  let q = 0;
  const flush = () => {
    if (para.length) { into.push({ type: 'p', text: t(para.join(' ')) }); para = []; }
    if (list) { into.push({ type: 'list', ordered: list.ordered, items: list.items.map(t) }); list = null; }
    if (table) { const [head, ...rows] = table; into.push({ type: 'table', head: head.map(t), rows: rows.map((r) => r.map((c) => c.trim())) }); table = null; }
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const s = line.trim();
    let m: RegExpMatchArray | null;
    if (s.startsWith('```')) {
      flush();
      const lang = s.slice(3).trim() || 'text';
      const code: string[] = [];
      while (++i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i]);
      into.push(lang === 'output' ? { type: 'output', code: code.join('\n') } : { type: 'code', lang, code: code.join('\n'), copy: true });
      continue;
    }
    if (!s) { flush(); continue; }
    if ((m = s.match(/^\?\?\s*step\s+([^:]+):\s*(.*)$/i))) { flush(); const st: Block = { type: 'step', n: m[1].trim(), title: t(m[2]), blocks: [] }; top.push(st); into = st.blocks; continue; }
    if ((m = s.match(/^(#{1,3})\s+(.*)$/))) { flush(); into = top; top.push({ type: m[1].length === 3 ? 'h3' : 'h2', text: t(m[2]) }); continue; }
    if ((m = s.match(/^[-*]\s+(.*)$/)) || (m = s.match(/^\d+[.)]\s+(.*)$/))) {
      const ordered = /^\d/.test(s);
      if (para.length || table || (list && list.ordered !== ordered)) flush();
      list = list ?? { ordered, items: [] }; list.items.push(m[1]); continue;
    }
    if (s.startsWith('|')) {
      if (para.length || list) flush();
      const cells = s.replace(/^\||\|$/g, '').split('|');
      if (cells.every((c) => /^\s*:?-{2,}:?\s*$/.test(c))) continue; // markdown separator row
      table = table ?? []; table.push(cells); continue;
    }
    if ((m = s.match(/^>\s*(\w+):\s*(.*)$/)) && CALLOUT[m[1].toLowerCase()]) { flush(); into.push({ type: 'callout', tone: CALLOUT[m[1].toLowerCase()], text: t(m[2]) }); continue; }
    if ((m = s.match(/^!\[([^\]]*)\]\((\S+)\)$/))) { flush(); into.push({ type: 'img', src: m[2], alt: t(m[1] || 'Picture') }); continue; }
    if ((m = s.match(/^\?\s*(long|short|evidence|single|multi):\s*(.*)$/i))) {
      flush();
      const kind = m[1].toLowerCase(), [prompt, ...opts] = m[2].split('|').map((x) => x.trim());
      const id = `q${++q}`;
      const qq: Question = kind === 'single' || kind === 'multi' ? { id, kind, prompt: t(prompt), options: opts.filter(Boolean).map(t) }
        : kind === 'short' ? { id, kind: 'short', prompt: t(prompt) } : kind === 'evidence' ? { id, kind: 'evidence', prompt: t(prompt) } : { id, kind: 'long', prompt: t(prompt) };
      into.push({ type: 'question', q: qq });
      continue;
    }
    if (list || table) flush();
    para.push(s);
  }
  flush();
  return top;
}

/** Number of questions (answer fields) in a page. */
export const questionCount = (bs: Block[]): number => bs.reduce((n, b) => n + (b.type === 'question' ? 1 : b.type === 'step' ? questionCount(b.blocks) : 0), 0);
