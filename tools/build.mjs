import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { course, checkLook } from '../src/rules.js';
import { pack } from './pack.mjs';
import { handbook } from './handbook.mjs';

const site = process.argv.includes('--site');
const chapters = site ? await handbook() : null;

const read = (name) => readFile(name, 'utf8');
const checksum = (bytes) => createHash('sha256').update(bytes).digest('hex');
const write = async (path, data) => {
  await writeFile(path, data);
  if (checksum(await readFile(path)) !== checksum(data)) throw Error('Readback failed for ' + path);
};
const track = course(JSON.parse(await read('assets/course.json')));
checkLook(JSON.parse(await read('assets/look.json')));
const model = await pack('assets/kestrel.glb');
const mesh = JSON.stringify(model);
const digest = checksum(mesh);
const asset = digest + '.json';
const triangles = Object.values(model).reduce((sum, positions) => sum + positions.length / 9, 0);
const uri = process.env.GAME_SHIP_URL || '';
if (uri) {
  const url = new URL(uri);
  if (
    url.protocol !== 'https:' ||
    url.search ||
    url.hash ||
    url.username ||
    url.password ||
    !url.pathname.endsWith('/' + asset)
  )
    throw Error(
      'Use a public HTTPS URL ending in /' + asset + ' with no credentials or query string.',
    );
}
const samples = { provider: await read('tools/main.tsx') };
for (const file of [
  'src/Page.jsx',
  'src/Coach.jsx',
  'src/rules.js',
  'src/world.js',
  'tools/pack.mjs',
  'unreal/course.py',
  'src/assets.js',
  'tools/ship.py',
]) {
  const source = (await read(file)).replace(/\r\n/g, '\n');
  for (const match of source.matchAll(
    /^[ \t]*(?:\/\/|#) snippet:(\w+)\n([\s\S]+?)^[ \t]*(?:\/\/|#) end:\1/gm,
  )) {
    const lines = match[2].trimEnd().split('\n');
    const indent = Math.min(...lines.filter((s) => s.trim()).map((s) => s.search(/\S/)));
    samples[match[1]] = lines.map((s) => s.slice(indent)).join('\n');
  }
}
if (Object.keys(samples).length !== 10) throw Error('An inline example lost its source marker.');
await mkdir('dist', { recursive: true });
await write('dist/' + asset, mesh);
const css = await read('src/style.css');
const notices = (
  await Promise.all(
    ['react', 'react-dom', 'scheduler', 'three'].map(
      async (name) => name + '\n' + (await read('node_modules/' + name + '/LICENSE')),
    ),
  )
).join('\n');
for (const kind of site ? ['guide'] : ['game', 'guide']) {
  const dir = 'dist/' + kind;
  await mkdir(dir, { recursive: true });
  for (const local of site ? [true] : [false, true]) {
    const remote = !local && uri;
    const args = {
      SHIP_MESH: remote ? null : model,
      SHIP_SIZE: Buffer.byteLength(mesh),
      SHIP_URL: remote || '',
      SHIP_HASH: digest,
      SHIP_TRIANGLES: triangles,
      'process.env.NODE_ENV': 'production',
    };
    const result = await build({
      entryPoints: [local ? 'src/local.jsx' : 'src/Page.jsx'],
      platform: 'browser',
      target: 'es2022',
      format: local ? 'iife' : 'esm',
      bundle: true,
      write: false,
      minify: local,
      charset: 'utf8',
      external: local ? [] : ['react', 'three', '@grafana/pages'],
      legalComments: 'inline',
      define: Object.fromEntries(Object.entries(args).map(([k, v]) => [k, JSON.stringify(v)])),
      plugins: [
        {
          name: 'walkthrough',
          setup(b) {
            if (kind === 'game')
              b.onResolve({ filter: /^\.\/Lab\.jsx$/ }, (args) => ({
                path: args.resolveDir + '/Arcade.jsx',
              }));
            b.onResolve({ filter: /^guide-excerpts$/ }, () => ({
              path: 'snippets',
              namespace: 'guide',
            }));
            b.onLoad({ filter: /.*/, namespace: 'guide' }, () => ({
              contents:
                'export const examples = ' +
                JSON.stringify(samples) +
                '; export const chapters = ' +
                JSON.stringify(chapters),
            }));
          },
        },
      ],
    });
    const code = result.outputFiles[0].text;
    if (local) {
      const doc =
        '<!doctype html><!--\n' +
        notices +
        '\n--><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        (site ? await read('tools/site-head.html') : '<title>Game Lab · ' + kind + '</title>') +
        '<style>body{margin:0;background:#09090c}' +
        css +
        '</style><div id="root"></div><script>' +
        code.replace(/<\/script/gi, '<\\/script') +
        '</script></html>';
      await write(site ? 'docs/index.html' : dir + '.html', doc);
    } else {
      await write(dir + '/App.js', code);
      await write(dir + '/App.css', css);
      console.log(kind + ' Page · ' + Buffer.byteLength(code + css) + ' bytes');
    }
  }
}
console.log(
  track.length +
    ' gates · ' +
    triangles +
    ' triangles · ' +
    Object.keys(model).length +
    ' material groups',
);
console.log('Mesh · dist/' + asset + ' · ' + (uri ? 'external' : 'bundled'));
console.log(site ? 'GitHub Pages · docs/index.html' : 'Local · dist/guide.html and dist/game.html');
