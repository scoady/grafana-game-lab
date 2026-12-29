import { readFile } from 'node:fs/promises';
import { marked } from 'marked';

// Keep Markdown parsing on the build machine. Only the supported content types
// cross into the static reader. Raw HTML and unknown destinations fail the build.
const repo = 'https://github.com/scoady/grafana-game-lab/blob/main/';
function link(path) {
  if (path.startsWith('../README.md')) return '#build';
  if (/^\.\.\/(tools|src|unreal)\/[\w./-]+$/.test(path)) return repo + path.slice(3);
  if (path.startsWith('https://')) return path;
  throw Error('Unexpected handbook link ' + path);
}
const blocks = (tokens) => tokens.filter((t) => t.type !== 'space').map(block);
function block(t) {
  switch (t.type) {
    case 'text':
      return t.tokens ? blocks(t.tokens) : t.text;
    case 'codespan':
      return { tag: 'code', body: t.text };
    case 'list':
      return { tag: t.ordered ? 'ol' : 'ul', body: blocks(t.items) };
    case 'link':
      return { tag: 'a', href: link(t.href), body: blocks(t.tokens) };
    case 'list_item':
    case 'paragraph':
    case 'strong':
      return {
        tag: { list_item: 'li', paragraph: 'p', strong: 'strong' }[t.type],
        body: blocks(t.tokens),
      };
    case 'code':
      return {
        tag: 'sample',
        label:
          { sh: 'Terminal', json: 'Route JSON', js: 'JavaScript', jsx: 'React' }[t.lang] || 'Code',
        body: t.text,
      };
    case 'blockquote':
      return { tag: 'sample', label: 'Prompt', body: t.text };
    case 'table':
      return {
        tag: 'table',
        body: [t.header, ...t.rows].map((row) => row.map((cell) => blocks(cell.tokens))),
      };
    case 'heading': {
      const text = t.text.replace(/^\d+\. /, '');
      return {
        tag: t.depth === 2 ? 'h3' : 'h4',
        id: text
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/-$/, ''),
        body: text,
      };
    }
    default:
      throw Error('Unsupported Markdown token ' + t.type);
  }
}

export async function handbook() {
  const chapters = {};
  for (const [name, source] of [
    ['art', 'assets'],
    ['assistant', 'assistant'],
    ['deploy', 'deploy'],
  ]) {
    const tokens = marked.lexer(await readFile('docs/' + source + '.md', 'utf8'));
    const title = tokens.find((t) => t.type === 'heading' && t.depth === 1)?.text;
    // The README image and cross-links are already in the site header.
    const nav = tokens.findIndex((t) => t.type === 'paragraph' && t.text.startsWith('[Home]'));
    if (!title || nav < 0) throw Error('Missing heading or navigation in ' + source);
    chapters[name] = { title, body: blocks(tokens.slice(nav + 1)) };
  }
  return chapters;
}
