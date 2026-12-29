import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';

for (const runtime of ['streaming', 'react'])
  test('stage ' + runtime + ' only in a fresh draft', (t) => {
    const temp = mkdtempSync(join(tmpdir(), 'flight-test-'));
    t.after(() => rmSync(temp, { recursive: true, force: true }));
    const file = (path, value) => writeFileSync(join(temp, path), value);
    const run = () =>
      spawnSync(process.execPath, [resolve('tools/stage.mjs'), 'game', temp], { cwd: temp });
    mkdirSync(join(temp, 'src'));
    mkdirSync(join(temp, 'dist/game'), { recursive: true });
    const entry = runtime === 'streaming' ? 'src/App.js' : 'src/App.tsx';
    const initial = 'export default function App(){return <PageStarter/>}';
    const uid = 'unit-test';
    const metadata = {
      pageId: uid,
      files: { [entry]: createHash('sha256').update(initial).digest('hex') },
    };
    file('page.json', JSON.stringify({ metadata: { uid }, spec: { runtime } }));
    file('dist/game/App.js', 'export function App(){return null}');
    file('dist/game/App.css', 'body{}');
    file(entry, initial);
    file('.gcx-page.json', JSON.stringify({ ...metadata, publication: { id: uid } }));
    assert.notEqual(run().status, 0);
    file('.gcx-page.json', JSON.stringify(metadata));
    file(entry, initial + '// local edit');
    assert.notEqual(run().status, 0);
    file(entry, initial);
    const result = run();
    assert.equal(result.status, 0, result.stderr.toString());
    assert.match(readFileSync(join(temp, entry), 'utf8'), /App/);
    assert.notEqual(run().status, 0);
  });
