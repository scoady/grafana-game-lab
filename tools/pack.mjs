import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Vector3 } from 'three';

// Keep the loader and binary parsing on the developer's machine.
export async function pack(file) {
  const raw = await readFile(file);
  if (
    raw.length > 12e6 ||
    raw.toString('ascii', 0, 4) !== 'glTF' ||
    raw.readUInt32LE(4) !== 2 ||
    raw.readUInt32LE(8) !== raw.length
  )
    throw Error('Expected a GLB 2 file up to 12 MB.');
  const doc = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
  if (
    doc.images?.length ||
    doc.skins?.length ||
    doc.animations?.length ||
    doc.extensionsRequired?.length ||
    doc.buffers?.length !== 1 ||
    doc.buffers[0].uri ||
    doc.meshes?.some((m) =>
      m.primitives.some((p) => p.targets || (p.mode !== undefined && p.mode !== 4)),
    )
  )
    throw Error(
      'Export a static, uncompressed triangle mesh with solid materials and no external files.',
    );
  const bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const { scene } = await new GLTFLoader().parseAsync(bytes, '');
  const box = new Box3().setFromObject(scene);
  const width = box.getSize(new Vector3()).x;
  const center = box.getCenter(new Vector3());
  if (!Number.isFinite(width) || width <= 0) throw Error('Empty model.');
  const batches = new Map();
  let triangles = 0;
  // snippet:pack
  scene.traverse((node) => {
    if (!node.isMesh) return;
    const material = node.material;
    const tint = material.color.getHexString();
    const slot = ['paint', 'ion', 'ember'].includes(material.name) ? material.name : tint;
    if (!batches.has(slot)) batches.set(slot, []);
    const mesh = node.geometry.clone().applyMatrix4(node.matrixWorld);
    const points = mesh.getAttribute('position');
    const order = mesh.getIndex();
    const count = order?.count ?? points.count;
    triangles += count / 3;
    if (triangles > 12000) throw Error('Reduce the mesh to 12,000 triangles or fewer.');
    for (let i = 0; i < count; i++) {
      const p = new Vector3().fromBufferAttribute(points, order ? order.getX(i) : i);
      p.sub(center).multiplyScalar(4.3 / width);
      if (![p.x, p.y, p.z].every(Number.isFinite)) throw Error('Invalid mesh position.');
      batches.get(slot).push(...p.toArray().map((n) => +n.toFixed(4)));
    }
  });
  // end:pack
  if (!triangles || batches.size > 32) throw Error('Use 1–32 solid material groups.');
  return Object.fromEntries(batches);
}
