import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { handbook } from '../tools/handbook.mjs';

test('the site includes each handbook and its copyable examples', async () => {
  const chapters = await handbook();
  assert.deepEqual(Object.keys(chapters), ['art', 'assistant', 'deploy']);
  for (const { title, body } of Object.values(chapters)) {
    assert.ok(title);
    assert.equal(body[0].tag, 'p');
    assert.ok(body.some((n) => n.tag === 'sample' && n.body.length > 10));
    const anchors = body.filter((n) => n.id).map((n) => n.id);
    assert.ok(anchors.length > 0);
    assert.equal(new Set(anchors).size, anchors.length);
  }
});
test('links to reference headings survive edits to the Markdown', async () => {
  const chapters = await handbook();
  const contents = await readFile('src/Guide.jsx', 'utf8');
  const links = [...contents.matchAll(/['"]#?(art|assistant|deploy)\/([a-z-]+)['"]/g)];
  assert.ok(links.length >= 5);
  for (const [, name, id] of links)
    assert.ok(
      chapters[name].body.some((n) => n.id === id),
      name + '/' + id,
    );
});
