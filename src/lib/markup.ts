import type { Block, Question } from '../data/types';

// Course builder: the professor writes a module or activity page as plain text, which becomes the same content
// blocks the built-in courses use (components/Content.tsx). One line per element:
//
//   ## Heading                 ### Smaller heading
//   Any other line             a paragraph (lines that follow each other join into one paragraph)
//   - item / 1. item           a list (numbered with "1.")
//   > tip: text                a box: tip, warning, checkpoint or note (note = instructor)
//   ```bash … ```              a command block with a copy button (```output … ``` for command output);
//                              words after the language are its title: ```bash Kali - terminal 1
//   | a | b |                  a table (the first row is the heading; write \| for a bar inside a cell)
//   ![description](https://…)  a picture; ![description](https://… "caption") adds a caption
//   ?? step 1: Title           a numbered step: what follows, up to the next step or heading, goes inside
//   ? long: question           a question with a text box (also: short, evidence)
//   ? single: question | A | B | C    one choice among options (multi: several choices)
//   ? table: question          a table to fill in: the table that follows; empty cells become answer fields
//   ? quiz: question | A | *B | C => why    practice question with an immediate answer (* = right), not graded
//
// **bold** and `code` work inside text. Questions get ids q1, q2… in order.

const CALLOUT: Record<string, 'tip' | 'warning' | 'checkpoint' | 'instructor'> = { tip: 'tip', warning: 'warning', checkpoint: 'checkpoint', note: 'instructor', instructor: 'instructor' };
const t = (s: string) => ({ en: s.trim() });
const cellsOf = (s: string) => s.split(/(?<!\\)\|/).map((x) => x.replace(/\\\|/g, '|').trim());
const plain = (s: string) => s.replace(/\*\*/g, '');
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function parseMarkup(src: string): Block[] {
  const lines = src.replace(/\r/g, '').split('\n');
  const top: Block[] = [];
  let into: Block[] = top; // the current step's blocks, or the page
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let table: string[][] | null = null;
  let ask: string | null = null; // a "? table:" question waiting for its table
  let q = 0;
  const ids = new Set<string>();
  const anchor = (s: string) => { const base = slug(s) || 'section'; let id = base; for (let n = 2; ids.has(id); n++) id = `${base}-${n}`; ids.add(id); return id; };
  const flush = () => {
    if (para.length) { into.push({ type: 'p', text: t(para.join(' ')) }); para = []; }
    if (list) { into.push({ type: 'list', ordered: list.ordered, items: list.items.map(t) }); list = null; }
    if (table) {
      const [head, ...rows] = table;
      if (ask !== null) {
        const labels = rows.map((r) => plain(r[0] ?? ''));
        into.push({ type: 'question', q: { id: `q${++q}`, kind: 'table', prompt: t(ask), columns: head.map((h) => t(plain(h))), rows: rows.length, ...(labels.every(Boolean) ? { rowLabels: labels } : {}), given: rows } });
        ask = null;
      } else into.push({ type: 'table', head: head.map((h) => t(plain(h))), rows });
      table = null;
    }
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const s = line.trim();
    let m: RegExpMatchArray | null;
    if (s.startsWith('```')) {
      flush();
      const [, lang = 'text', title] = s.match(/^```\s*(\S+)?\s*(.*)$/) ?? [];
      const code: string[] = [];
      while (++i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i]);
      into.push(lang === 'output' ? { type: 'output', code: code.join('\n') } : { type: 'code', lang, code: code.join('\n'), copy: true, ...(title ? { title } : {}) });
      continue;
    }
    if (!s) { if (ask === null || table) flush(); continue; }
    if ((m = s.match(/^\?\?\s*step\s+([^:]+):\s*(.*)$/i))) { flush(); const st: Block = { type: 'step', n: m[1].trim(), title: t(m[2]), blocks: [] }; top.push(st); into = st.blocks; continue; }
    if ((m = s.match(/^(#{1,3})\s+(.*)$/))) { flush(); into = top; top.push(m[1].length === 3 ? { type: 'h3', text: t(m[2]) } : { type: 'h2', text: t(m[2]), id: anchor(m[2]) }); continue; }
    if ((m = s.match(/^[-*]\s+(.*)$/)) || (m = s.match(/^\d+[.)]\s+(.*)$/))) {
      const ordered = /^\d/.test(s);
      if (para.length || table || (list && list.ordered !== ordered)) flush();
      list = list ?? { ordered, items: [] }; list.items.push(m[1]); continue;
    }
    if (s.startsWith('|')) {
      if (para.length || list) flush();
      const cells = cellsOf(s.replace(/^\||(?<!\\)\|$/g, ''));
      if (cells.every((c) => /^\s*:?-{2,}:?\s*$/.test(c))) continue; // markdown separator row
      table = table ?? []; table.push(cells); continue;
    }
    if ((m = s.match(/^>\s*(\w+):\s*(.*)$/)) && CALLOUT[m[1].toLowerCase()]) { flush(); into.push({ type: 'callout', tone: CALLOUT[m[1].toLowerCase()], text: t(m[2]) }); continue; }
    if ((m = s.match(/^!\[([^\]]*)\]\((\S+)(?:\s+"(.*)")?\)$/))) { flush(); into.push({ type: 'img', src: m[2], alt: t(m[1] || 'Picture'), ...(m[3] ? { caption: t(m[3]) } : {}) }); continue; }
    if ((m = s.match(/^\?\s*table:\s*(.*)$/i))) { flush(); ask = m[1]; continue; }
    if ((m = s.match(/^\?\s*quiz:\s*(.*)$/i))) {
      flush();
      const [body, why] = m[1].split(/\s=>\s/);
      const [prompt, ...opts] = cellsOf(body);
      into.push({ type: 'quiz', prompt: t(prompt), options: opts.map((o) => t(o.replace(/^\*/, ''))), answer: Math.max(0, opts.findIndex((o) => o.startsWith('*'))), ...(why ? { why: t(why) } : {}) });
      continue;
    }
    if ((m = s.match(/^\?\s*(long|short|evidence|single|multi):\s*(.*)$/i))) {
      flush();
      const kind = m[1].toLowerCase(), choice = kind === 'single' || kind === 'multi', [prompt, ...opts] = choice ? cellsOf(m[2]) : [m[2]];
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

type Written = { content?: Block[]; source?: string };
/** The database keeps only the text of a page (its blocks would double the size, and Firestore refuses table rows): */
export const withoutBlocks = <T extends Written>(x: T): T => (x.source ? { ...x, content: undefined } : x);
/** …the blocks are made again when the course is read. */
export const withBlocks = <T extends Written>(x: T): T => (x.source ? { ...x, content: parseMarkup(x.source) } : x);
