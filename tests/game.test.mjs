import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, newRun, course, proposal, checkLook } from '../src/rules.js';
import { pack } from '../tools/pack.mjs';

const gates = course(JSON.parse(readFileSync('assets/course.json')));
test('convert centimeters, axes and lane indices once', () => {
  const data = course({
    gatesCm: [
      [1600, 0, 200],
      [3400, -400, 200],
      [5200, 400, 200],
      [7000, 0, 200],
    ],
  });
  assert.deepEqual(data[1], { x: -4, y: 2, z: -34, lane: -1 });
  assert.throws(() => course({ gatesCm: [[100, 300, 0]] }));
  for (const invalid of [
    [200, 0, 200],
    [1400, 1, 200],
    [1250, 400, 30],
  ]) {
    assert.throws(() => course({ gatesCm: Array(4).fill(invalid) }));
  }
});
test('a complete run can hit every gate, once', () => {
  const run = newRun();
  let hits = 0;
  for (let frame = 0; frame < 8000 && run.next < gates.length; frame++) {
    run.lane = gates[run.next].lane;
    if (advance(run, gates, 1 / 60)?.hit) hits++;
  }
  assert.equal(hits, gates.length);
  advance(run, gates, 1);
  assert.equal(run.score, hits);
});
test('no time jump after tab suspension, missed gates still advance', () => {
  const run = newRun();
  advance(run, gates, 30);
  assert.ok(run.distance <= 0.81);
  run.lane = gates[0].lane === 0 ? 1 : 0;
  for (let i = 0; i < 60 && !run.next; i++) advance(run, gates, 0.08);
  assert.equal(run.result, 'Missed');
  assert.equal(run.score, 0);
});
test('accept lane data only, preserve all distances and heights', () => {
  const a = gates.map((_, i) => i % 2);
  if (gates.every((g, i) => g.lane === a[i])) a[1] = -1;
  const p = proposal(JSON.stringify({ lanes: a }), gates);
  assert.deepEqual(
    p.map((g) => g.z),
    gates.map((g) => g.z),
  );
  assert.equal(p[1].x, a[1] * 4);
  for (const msg of [
    'not JSON',
    '{}',
    '{"lanes":[0,1]}',
    JSON.stringify({ lanes: a.map(() => 2) }),
    JSON.stringify({ lanes: gates.map((g) => g.lane) }),
    JSON.stringify({ lanes: a.map(() => 0) }),
  ])
    assert.throws(() => proposal(msg, gates));
});
test('solid colors and finite triangle positions survive packing', async () => {
  checkLook(JSON.parse(readFileSync('assets/look.json')));
  assert.throws(() => checkLook({ paint: 'transparent', engine: 'bad' }));
  const batches = await pack('assets/kestrel.glb');
  assert.ok(
    Object.keys(batches).length >= 2,
    'Expected contrasting materials. Check the Base Color input of the shader.',
  );
  for (const points of Object.values(batches)) {
    assert.ok(points.length > 0 && points.length % 9 === 0);
    assert.ok(points.every(Number.isFinite));
  }
});
