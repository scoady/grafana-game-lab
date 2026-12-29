import * as T from 'three';

function lightMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  [
    [0, 1],
    [0.12, 0.68],
    [0.3, 0.25],
    [0.6, 0.065],
    [1, 0],
  ].forEach(([at, alpha]) => g.addColorStop(at, 'rgba(255,255,255,' + alpha + ')'));
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}

function halo(map, color, size) {
  const material = new T.SpriteMaterial({
    color,
    map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const glow = new T.Sprite(material);
  glow.scale.setScalar(size);
  return glow;
}

// snippet:ship
function ship(batches, look, wire, map, cover) {
  const craft = new T.Group();
  for (const [slot, positions] of Object.entries(batches)) {
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    shape.computeVertexNormals();
    const palette = { paint: look.paint, ion: look.engine, ember: '#ff440b' };
    const color = palette[slot] ?? '#' + slot;
    const material =
      slot === 'ion' || slot === 'ember' || wire
        ? new T.MeshBasicMaterial({ color, wireframe: wire, side: T.DoubleSide })
        : new T.MeshStandardMaterial({ color, metalness: 0.22, roughness: 0.45, side: T.DoubleSide });
    craft.add(new T.Mesh(shape, material));
  }
  // end:ship
  if (!wire)
    for (const sign of [-1, 1]) {
      const x = 0.695 * sign;
      const fire = halo(map, look.engine, 1.8);
      fire.position.set(x, -0.235, 1.95);
      craft.add(fire);
      for (const [length, radius, color, opacity] of [
        [0.95, 0.125, 0xffffff, 0.96],
        [cover ? 1.75 : 2.1, 0.19, look.engine, 0.44],
      ]) {
        const exhaust = new T.Mesh(
          new T.ConeGeometry(radius, length, 12),
          new T.MeshBasicMaterial({
            color,
            transparent: true,
            opacity,
            blending: T.AdditiveBlending,
            depthWrite: false,
          }),
        );
        exhaust.rotation.x = Math.PI / 2;
        exhaust.position.set(x, -0.235, 1.8 + length / 2);
        craft.add(exhaust);
      }
    }
  return craft;
}

function canyon(scene) {
  // Tile two copies of the same valley along the flight path.
  const land = new T.Group();
  for (const sign of [-1, 1]) {
    const vs = [],
      faces = [];
    for (let k = 0; k <= 68; k++)
      for (let j = 0; j < 17; j++) {
        const noise = Math.sin((k % 68) * 734.3 + j * 582.1 + sign) * 0.5 + 0.5;
        const x = 6.6 + j * 2.6;
        const y = -1.5 + j * (0.54 + 0.54 * Math.sin(k * 0.46 + j * 0.13 + sign) + noise * 0.58);
        vs.push(sign * (x + noise * 0.8), y, -2 * k);
        if (k > 0 && j > 0) {
          const a = k * 17 + j;
          faces.push(a - 18, a - 1, a, a - 18, a, a - 17);
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vs, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    land.add(
      new T.Mesh(
        geo,
        new T.MeshStandardMaterial({ color: 0x2d1d32, side: T.DoubleSide, flatShading: true }),
      ),
    );
    land.add(
      new T.Mesh(
        geo,
        new T.MeshBasicMaterial({ color: 0xff6a36, transparent: true, opacity: 0.13, wireframe: true }),
      ),
    );
  }
  const grid = new T.GridHelper(136, 68, 0x78503d, 0x633138);
  grid.position.set(0, -1.52, -68);
  land.add(grid);
  for (const x of [-6, -2, 2, 6]) {
    const rail = new T.Mesh(
      new T.BoxGeometry(0.04, 0.04, 136),
      new T.MeshBasicMaterial({ color: Math.abs(x) === 6 ? 0xf89856 : 0x7182b2 }),
    );
    rail.position.set(x, -1.42, -68);
    land.add(rail);
  }
  const tiles = [land, land.clone()];
  scene.add(...tiles);
  return tiles;
}

function sky(scene, map) {
  scene.fog = new T.FogExp2(0x572430, 0.027);
  const dome = new T.Group();
  const haze = halo(map, 0xff4510, 204);
  haze.position.set(0, 9, -86);
  haze.material.fog = false;
  dome.add(haze);
  const sun = new T.Mesh(
    new T.CircleGeometry(10, 64),
    new T.MeshBasicMaterial({ color: 0xffad62, fog: false }),
  );
  sun.position.set(0, 9, -85);
  dome.add(sun);
  for (let i = 0; i < 9; i++) {
    const stripe = new T.Mesh(
      new T.PlaneGeometry(20, 0.08 + i * 0.08),
      new T.MeshBasicMaterial({ color: 0x9e362b, fog: false }),
    );
    stripe.position.set(0, 10 - i * 1.14, -84.95);
    dome.add(stripe);
  }
  const points = [];
  for (let i = 1; i <= 700; i++)
    points.push(Math.sin(i * 901) * 110, Math.abs(Math.sin(i * 858)) * 55, -96);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  dome.add(new T.Points(geo, new T.PointsMaterial({ color: 0xffdbbf, size: 0.18, fog: false })));
  scene.add(dome);
  return dome;
}

function gate(item, map) {
  const group = new T.Group();
  group.position.set(item.x, item.y, item.z);
  const frame = new T.Mesh(
    new T.TorusGeometry(2.11, 0.16, 6, 48),
    new T.MeshStandardMaterial({ color: 0x524357, metalness: 0.5, roughness: 0.3 }),
  );
  const tube = new T.Mesh(
    new T.TorusGeometry(1.94, 0.079, 6, 48),
    new T.MeshBasicMaterial({ color: 0xffae45 }),
  );
  const fill = halo(map, 0xff5616, 6.3);
  fill.material.opacity = 0.46;
  group.add(frame, tube, fill);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const tip = new T.Mesh(
      new T.BoxGeometry(0.34, 0.19, 0.36),
      new T.MeshBasicMaterial({ color: 0xff7841 }),
    );
    tip.position.set(2.16 * Math.cos(a), 2.16 * Math.sin(a), 0);
    tip.rotation.z = a;
    group.add(tip);
  }
  return group;
}

export function createWorld(canvas, mesh, { mode, look, wire, gates }) {
  const playing = mode === 'race',
    shop = mode === 'studio',
    cover = mode === 'cover';
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.08, 180);
  const map = lightMap(),
    craft = ship(mesh, look, wire, map, cover);
  const sun = new T.DirectionalLight(0xffe3ce, 3.2);
  sun.position.set(-5, 10, 6);
  const rim = new T.DirectionalLight(0xff7833, 5);
  rim.position.set(3, 4, -4);
  scene.add(craft, sun, rim, new T.HemisphereLight(0xe3ecff, 0xc0a1fc, 1.7));
  const tiles = playing ? canyon(scene) : [];
  const dome = playing ? sky(scene, map) : null;
  const rings = playing ? gates.map((g) => gate(g, map)) : [];
  if (playing) {
    scene.add(...rings);
    craft.scale.setScalar(0.6);
  }
  if (shop) {
    const grid = new T.GridHelper(16, 32, 0xef722d, 0x402d2b);
    grid.position.y = -1.45;
    scene.add(grid);
    scene.fog = new T.Fog(0x110f14, 7, 15);
  }
  let width = 0,
    height = 0;
  function draw(run, t, angle) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7, 1750 / w));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = playing ? Math.max(51, Math.min(86, 73 / camera.aspect)) : 40;
      camera.updateProjectionMatrix();
    }
    if (playing) {
      const z = -run.distance;
      // Keep the seam behind the camera even on very long custom routes.
      const offset = 40 - Math.floor((run.distance + 4) / 136) * 136;
      tiles[0].position.z = offset;
      tiles[1].position.z = offset - 136;
      dome.position.z = z;
      const lean = 4 * run.lane - run.x;
      craft.position.set(run.x, 1.93 + 0.07 * Math.sin(4 * t), z);
      craft.rotation.set(0.06, -0.047 * lean, -0.095 * lean);
      camera.position.set(run.x * 0.48, 4.2, z + 7 + Math.max(0, 1.5 - camera.aspect) * 3.7);
      camera.lookAt(run.x * 0.26, 1.92, z - 9);
      rings.forEach((ring, i) => {
        ring.visible = i >= run.next && i < run.next + 4;
        ring.rotation.z = -t * 0.38;
        ring.children[1].material.color.setHex(i === run.next ? 0x7fffee : 0xff9944);
        ring.children[2].material.color.setHex(i === run.next ? 0x39ffd8 : 0xff5511);
      });
    } else {
      camera.position.set(0, cover ? 2.75 : 2.2, Math.max(cover ? 7.3 : 7.6, 8.7 / camera.aspect));
      camera.lookAt(0, 0, 0);
      craft.rotation.set(cover ? 0.23 : 0.06, cover ? -1.13 : angle, cover ? -0.18 : 0.09);
      craft.position.y = (cover ? 0.2 : 0) + 0.055 * Math.sin(t * 1.6);
      if (cover) craft.position.x = -0.19;
    }
    renderer.render(scene, camera);
  }
  function close() {
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    map.dispose();
    renderer.dispose();
  }
  return { draw, close };
}
