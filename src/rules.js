export const lanes = ['Left', 'Center', 'Right'];

// snippet:coordinates
export function course({ gatesCm }) {
  if (!Array.isArray(gatesCm) || gatesCm.length < 4 || gatesCm.length > 32)
    throw Error('A flight needs 4 to 32 gates.');
  let previous = 0;
  return gatesCm.map(([x, y, z]) => {
    if (
      !Number.isInteger(x) ||
      x - previous < 1200 ||
      x - previous > 3600 ||
      ![-400, 0, 400].includes(y) ||
      z !== 200
    )
      throw Error('Check the spacing, lane and height of your Unreal markers.');
    previous = x;
    return { x: y / 100, y: z / 100, z: -x / 100, lane: y / 400 };
  });
}
// end:coordinates

export const newRun = () => ({ distance: 0, lane: 0, x: 0, next: 0, score: 0, result: '' });

// snippet:tick
export function advance(run, gates, dt) {
  if (run.next >= gates.length) return;
  const step = Math.min(0.08, Math.max(0, dt));
  run.distance += 10 * step;
  run.x += (4 * run.lane - run.x) * (1 - Math.exp(-11 * step));
  const gate = gates[run.next];
  if (run.distance >= -gate.z) {
    const hit = Math.abs(run.x - gate.x) < 1.55;
    if (hit) run.score++;
    run.next++;
    run.result = hit ? 'Through!' : 'Missed';
    return { hit };
  }
}
// end:tick

// Accept data only. A model can rearrange this course, never change its length or timing.
export function proposal(output, original) {
  if (typeof output !== 'string' || output.length > 600) throw Error('Unexpected response');
  const data = JSON.parse(output.trim().replace(/^```(?:json)?\s*|\s*```$/gi, ''));
  const plan = data?.lanes;
  if (
    !Array.isArray(plan) ||
    Object.keys(data).length !== 1 ||
    plan.length !== original.length ||
    !plan.every((n) => [-1, 0, 1].includes(n)) ||
    plan[0] !== 0 ||
    !plan.some((n, i) => n !== original[i].lane) ||
    new Set(plan).size < 2
  )
    throw Error('Invalid lanes');
  return original.map((gate, i) => ({ ...gate, x: plan[i] * 4, lane: plan[i] }));
}
export function checkLook(look) {
  if (!['paint', 'engine'].every((k) => /^#[0-9a-f]{6}$/i.test(look[k])))
    throw Error('Use six-digit hex colors.');
  return { paint: look.paint, engine: look.engine };
}
