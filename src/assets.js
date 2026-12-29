import { course, checkLook } from './rules.js';
import track from '../assets/course.json';
import finish from '../assets/look.json';

export const original = course(track);
export const colors = checkLook(finish);
export const triangleCount = SHIP_TRIANGLES;

export async function loadMesh(signal) {
  if (!SHIP_URL) return SHIP_MESH;
  // snippet:remote
  const response = await fetch(SHIP_URL, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal,
  });
  if (!response.ok) throw Error('Ship download failed.');
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== SHIP_SIZE) throw Error('Ship size mismatch.');
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  if (hex !== SHIP_HASH) throw Error('Ship checksum mismatch.');
  return JSON.parse(new TextDecoder().decode(bytes));
  // end:remote
}
