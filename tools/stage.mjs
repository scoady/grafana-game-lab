// Copy only the selected Page into a fresh local gcx starter. Never upload or publish.
import { lstatSync, readFileSync, writeFileSync, realpathSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const assert = (ok, reason) => {
  if (!ok) throw Error(reason);
};
function text(file) {
  assert(lstatSync(file).isFile(), 'Expected a regular file at ' + file);
  return readFileSync(file, 'utf8');
}
const sha = (t) => createHash('sha256').update(t).digest('hex');
const [kind, path, ...rest] = process.argv.slice(2);
assert(
  ['game', 'guide'].includes(kind) && path && !rest.length,
  'Usage: npm run stage -- guide|game <new-draft>',
);
const draft = realpathSync(path);
const read = (name) => text(join(draft, name));
const info = JSON.parse(read('.gcx-page.json'));
const page = JSON.parse(read('page.json'));
assert(
  info.pageId && !info.publication && page.metadata?.uid === info.pageId,
  'Use a fresh, unpublished draft.',
);
const runtime = page.spec?.runtime;
assert(!runtime || ['streaming', 'react'].includes(runtime), 'Use a React starter.');
const streaming = runtime === 'streaming';
const entry = streaming ? 'src/App.js' : 'src/App.tsx';
const src = join(draft, 'src');
assert(lstatSync(src).isDirectory() && realpathSync(src) === src, 'Unsafe src directory');
const existing = readdirSync(src).map((name) => 'src/' + name);
for (const key of existing) {
  assert(
    [entry, 'src/main.tsx', ...(streaming ? ['src/pages.ready.json'] : [])].includes(key),
    'Unexpected source file ' + key + '. Make a clean draft.',
  );
  assert(sha(read(key)) === info.files?.[key], 'Local edits in ' + key);
}
const starter = read(entry);
assert(starter.includes('PageStarter') && starter.length < 1800, 'Refusing to replace a non-starter.');
const base = resolve('dist', kind);
const app = text(join(base, 'App.js'));
const css = text(join(base, 'App.css'));
const changes = new Map([
  [entry, app],
  ['src/App.css', css],
]);
if (!streaming) {
  // The browser code was bundled from checked JavaScript. Use the typed host mount.
  changes.set('src/game.js', app);
  changes.set(
    'src/game.d.ts',
    "import type {ComponentType} from 'react';\nexport const App: ComponentType;\n",
  );
  changes.set(entry, "export { App, App as default } from './game.js';\n");
  changes.set('src/main.tsx', text(fileURLToPath(new URL('./main.tsx', import.meta.url))));
}
for (const [name, value] of changes) {
  writeFileSync(join(draft, name), value, { flag: existing.includes(name) ? 'w' : 'wx' });
  assert(read(name) === value, 'Copy verification failed for ' + name);
}
console.log('Staged ' + kind + ' in ' + draft);
console.log(
  streaming
    ? 'Streaming starter. Push, run pages ready src/App.js in the Pages workspace, then pull and preview.'
    : 'React starter. Push and preview.',
);
