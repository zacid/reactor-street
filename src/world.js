// The street: a wide steel platform over a drop. Houses behind, a wall on the left, a railing in front. The eye looks from +x +z, so only what faces that way is ever seen.
// What stands in the middle is low, so that nothing hides a fight.
import * as THREE from 'three/webgpu';
import { Kit } from './kit.js';
import { AREA, LAMPS, SIGNS, TANKS, VENTS, VENT_SIZE } from './look.js';

const FONT = { B: ['###.', '#..#', '###.', '#..#', '###.'], A: ['.##.', '#..#', '####', '#..#', '#..#'], R: ['###.', '#..#', '###.', '#.#.', '#..#'], I: ['.###', '..#.', '..#.', '..#.', '.###'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'] };

export function buildStreet(look) {
  const { x0, x1, z0, z1 } = AREA, K = new Kit(), F = new Kit(), E = new Kit(40, 50), solids = [], solid = (x, z, w, d) => solids.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lx = x1 - x0, lz = z1 - z0;
  // ---- floor, and the rim of the platform
  F.next().add('floor', new THREE.PlaneGeometry(lx, lz).rotateX(-Math.PI / 2).translate(cx, 0, cz), 'plate').add('floor', new THREE.PlaneGeometry(lx, 0.5).translate(cx, -0.25, z1), 'plate').add('floor', new THREE.PlaneGeometry(lz, 0.5).rotateY(Math.PI / 2).translate(x1, -0.25, cz), 'plate');
  E.box('stripes', 'hazard', cx, -0.42, z1 + 0.06, lx + 0.2, 0.44, 0.12, { aux: (v) => [v.x, v.y, 0] }); E.box('stripes', 'hazard', x1 + 0.06, -0.42, cz, 0.12, 0.44, lz + 0.2, { aux: (v) => [-v.z, v.y, 0] });
  for (let x = x0 + 1; x < x1; x += 3) E.box('metal', 'iron', x, -2.6, z1 - 0.5, 0.3, 2.2, 0.3); for (let z = z0 + 1; z < z1; z += 3) E.box('metal', 'iron', x1 - 0.5, -2.6, z, 0.3, 2.2, 0.3);
  E.bar('metal', 'rust', [x0, -1, z1 - 0.2], [x1, -1, z1 - 0.2], 0.2); E.bar('metal', 'iron', [x1 - 0.2, -1.4, z0], [x1 - 0.2, -1.4, z1], 0.16);

  // ---- houses behind: [from, to, height, what they are made of]
  const HOUSES = [[-20, -10.6, 5.6, 'panel'], [-10.6, -0.4, 5.2, 'brick'], [-0.4, 9.4, 4.4, 'panel'], [9.4, 15.6, 5.2, 'brick'], [15.6, 20, 5.8, 'panel']];
  for (const [a, b, h, kind] of HOUSES) { const m = (a + b) / 2, l = b - a; K.box(kind, kind === 'brick' ? 'brick' : 'wall', m, 0, z0 - 0.25, l, h, 0.5); K.box('metal', 'iron', m, h, z0 - 0.15, l + 0.1, 0.26, 0.8); if (kind === 'brick') K.box('metal', 'iron', m, 0, z0 + 0.04, l, 0.3, 0.12); else K.box('stripes', 'hazard', m, 0, z0 + 0.04, l - 0.5, 0.42, 0.14, { aux: (v) => [v.x, v.y, 0] }); K.box('metal', 'iron', b, 0, z0 + 0.06, 0.42, h, 0.5); }
  K.box('panel', 'wall', x0 - 0.25, 0, cz, 0.5, 5.2, lz); K.box('metal', 'iron', x0 - 0.15, 5.2, cz, 0.8, 0.25, lz); for (const z of [z1 - 0.2, 4, -3]) K.box('metal', 'iron', x0 + 0.1, 0, z, 0.5, 5.2, 0.4);

  // ---- tanks: round bodies with a window full of mako
  for (const { x: tx, z: tz } of TANKS) {
    const cyl = (kind, ramp, r, y, h, o = {}) => K.next().add(kind, new THREE.CylinderGeometry(o.top ?? r, r, h, 40, 1, !!o.open, o.a || 0, o.b || Math.PI * 2).translate(tx, y + h / 2, tz), ramp, o); solid(tx, tz, 2.9, 2.9);
    cyl('stripes', 'hazard', 1.62, 0, 0.34, { aux: (v) => [Math.atan2(v.x - tx, v.z - tz) * 1.6, v.y, 0] }); cyl('metal', 'iron', 1.4, 0.34, 4.1); cyl('metal', 'iron', 1.4, 4.44, 0.5, { top: 0.7 }); cyl('metal', 'wall', 0.7, 4.94, 0.5); cyl('glow', 'mako', 1.44, 0.95, 2.6, { open: true, a: Math.PI / 4 - 0.62, b: 1.24, bias: 0.52, aux: () => [0, 0, 1] });
    for (const y of [0.78, 3.5]) cyl('metal', 'gold', 1.53, y, 0.22); for (const a of [-0.66, 0, 0.66]) { const q = Math.PI / 4 + a; K.box('metal', a ? 'gold' : 'iron', tx + Math.sin(q) * 1.45, 0.95, tz + Math.cos(q) * 1.45, a ? 0.2 : 0.09, 2.6, 0.14, { turn: q }); } K.next().add('metal', new THREE.CylinderGeometry(1.5, 1.5, 0.12, 40).translate(tx, 2.2, tz), 'iron'); K.bar('metal', 'rust', [tx, 5, tz], [tx, 5, z0], 0.3);
  }

  // ---- pipes: along the houses, and down the wall on the left
  for (const [a, b, y] of [[-0.2, 9.2, 3.85], [-15.4, -10.8, 4.6]]) { K.bar('metal', 'rust', [a, y, z0 + 0.34], [b, y, z0 + 0.34], 0.23); K.bar('metal', 'wall', [a, y - 0.5, z0 + 0.22], [b, y - 0.5, z0 + 0.22], 0.12); for (let x = a + 1.2; x < b; x += 2.4) { K.bar('metal', 'iron', [x, y, z0 + 0.34], [x + 0.22, y, z0 + 0.34], 0.31); K.box('metal', 'iron', x + 0.11, y - 0.65, z0 + 0.1, 0.1, 0.9, 0.2); } K.bar('metal', 'wall', [a + 2.4, 0, z0 + 0.3], [a + 2.4, y, z0 + 0.34], 0.17); K.bar('metal', 'iron', [a + 2.4, 1.2, z0 + 0.3], [a + 2.4, 1.4, z0 + 0.3], 0.25); }
  for (const [z, r, top] of [[-5.4, 0.26, 5.2], [-4.6, 0.15, 3.2], [1.2, 0.3, 5.2], [2.1, 0.14, 5.2], [7.4, 0.24, 5.2]]) { K.bar('metal', r > 0.27 ? 'rust' : 'wall', [x0 + 0.42, 0, z], [x0 + 0.42, top, z], r); if (top < 5) K.bar('metal', 'wall', [x0 + 0.42, top, z], [x0 + 0.42, top, z + 1.6], r); for (const y of [0.7, 2.4, 4.1]) if (y < top) K.bar('metal', 'iron', [x0 + 0.42, y, z], [x0 + 0.42, y + 0.2, z], r + 0.08); }
  for (const z of [-4.6, 7.4]) K.next().add('metal', new THREE.TorusGeometry(0.26, 0.05, 8, 20).rotateY(Math.PI / 2).translate(x0 + 0.74, 1.5, z), 'neon', { crease: 1, bias: -0.05 });
  K.bar('metal', 'rust', [x0 + 0.6, 4.6, -8], [x0 + 0.6, 4.6, z1], 0.2);

  // ---- a bar and an inn: shutter, frame, step, awning, sign
  SIGNS.forEach(({ x: dx }, n) => {
    K.box('metal', 'iron', dx, 0, z0 + 0.1, 2.9, 2.75, 0.3); for (let y = 0.1; y < 2.4; y += 0.2) K.box('metal', y > 1.9 ? 'wall' : 'steel', dx, y, z0 + 0.24, 2.4, 0.17, 0.1, { bias: -0.1 }); K.box('metal', 'wall', dx, 0, z0 + 0.45, 3, 0.14, 0.7);
    for (let i = 0; i < 7; i++) K.next().add('metal', new THREE.BoxGeometry(0.44, 0.06, 1.25).rotateX(0.42).translate(dx - 1.32 + i * 0.44, 2.72, z0 + 0.72), i % 2 ? (n ? 'sky' : 'neon') : 'steel', { bias: i % 2 ? 0.05 : 0.04 });
    const hue = n ? 'sky' : 'neon'; K.box('metal', 'iron', dx, 3, z0 + 0.12, 2.9, 1.15, 0.26, { bias: -0.05 }); [...(n ? 'INN' : 'BAR')].forEach((c, k) => FONT[c].forEach((row, j) => [...row].forEach((p, i) => { if (p === '#') K.add('glow', new THREE.BoxGeometry(0.17, 0.17, 0.08).translate(dx - 1.135 + k * 0.88 + i * 0.17, 3.92 - j * 0.17, z0 + 0.3), hue, { bias: 0.68, aux: [0, 0, k === 2 ? 2 : 0] }); }))); for (const y of [3.06, 4.06]) K.box('glow', hue, dx, y, z0 + 0.28, 2.6, 0.05, 0.06, { bias: 0.55 });
  });

  // ---- lit windows, fans, posters, cables
  for (const [x, y] of [[4, 1.75], [5.3, 1.75], [-9.3, 3], [-1.6, 3], [10.4, 1.9], [-13.6, 1.75], [18.6, 3.2]]) { K.box('metal', 'iron', x, y, z0 + 0.06, 1.1, 1.25, 0.18); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) K.box('glow', 'lamp', x - 0.24 + i * 0.48, y + 0.11 + j * 0.54, z0 + 0.13, 0.42, 0.47, 0.08, { bias: (Math.round(x * 7) + i) % 3 ? 0.6 : 0.4 }); K.box('metal', 'wall', x, y - 0.11, z0 + 0.16, 1.24, 0.1, 0.34); }
  for (const x of [7.6, -12]) { K.box('metal', 'wall', x, 1.5, z0 + 0.3, 1.5, 1.5, 0.6); K.next().add('metal', new THREE.CylinderGeometry(0.58, 0.58, 0.06, 24).rotateX(Math.PI / 2).translate(x, 2.25, z0 + 0.62), 'iron', { bias: -0.12 }); for (const y of [1.85, 2.25, 2.65]) K.box('metal', 'iron', x, y - 0.025, z0 + 0.7, 1.2, 0.05, 0.05, { bias: 0.1 }); }
  for (const [x, ramp] of [[-8.6, 'sky'], [-7.7, 'hazard'], [-2.6, 'neon'], [2, 'hazard'], [10.4 + 0.9, 'hazard']]) { K.box('metal', ramp, x, 1.2, z0 + 0.02, 0.7, 1, 0.05, { bias: -0.02 }); K.box('metal', 'steel', x, 1.75, z0 + 0.06, 0.42, 0.3, 0.02); K.box('metal', 'iron', x, 1.35, z0 + 0.06, 0.5, 0.07, 0.02); }
  const cable = (a, b, sag) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), M = A.clone().add(B).multiplyScalar(0.5); M.y -= sag; K.next().add('metal', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, M, B), 24, 0.035, 5), 'iron', { bias: -0.05, crease: 2 }); };
  for (const [a, b, s] of [[-15.8, -6.9, 0.9], [-3.9, -0.6, 0.5], [-0.4, 9.4, 1], [9.4, 11.5, 0.4], [14.5, 16, 0.4]]) cable([a, 4.8, z0 + 0.2], [b, 4.4, z0 + 0.2], s);

  // ---- lamps
  for (const { x, z } of LAMPS) { const p = z - 1.2; K.bar('metal', 'iron', [x, 0, p], [x, 0.4, p], 0.24, { r2: 0.16 }); K.bar('metal', 'iron', [x, 0.4, p], [x, 4.4, p], 0.085); K.bar('metal', 'iron', [x, 4.35, p], [x, 4.35, z], 0.06); K.bar('metal', 'iron', [x, 3.8, p], [x, 4.35, p + 0.6], 0.04); K.bar('metal', 'iron', [x, 4.16, z], [x, 4.42, z], 0.36, { r2: 0.12 }); K.bar('glow', 'lamp', [x, 3.92, z], [x, 4.17, z], 0.17, { r2: 0.27, bias: 0.92 }); solid(x, p, 0.3, 0.3); }

  // ---- vents in the floor: light below, a frame, slats
  const [vw, vd] = VENT_SIZE; for (const { x, z } of VENTS) { K.box('glow', 'mako', x, 0.004, z, vw * 2, 0.02, vd * 2, { bias: 0.6, aux: [0, 0, 1] }); for (const s of [-1, 1]) { K.box('stripes', 'hazard', x, 0, z + s * (vd + 0.09), vw * 2 + 0.36, 0.05, 0.18, { aux: (v) => [v.x, v.z, 0] }); K.box('stripes', 'hazard', x + s * (vw + 0.09), 0, z, 0.18, 0.05, vd * 2, { aux: (v) => [v.z, v.x, 0] }); } for (let i = 0; i < 9; i++) K.box('metal', 'iron', x - vw + 0.16 + (i * (vw * 2 - 0.32)) / 8, 0.02, z, 0.1, 0.03, vd * 2); K.box('metal', 'iron', x, 0.025, z, vw * 2, 0.03, 0.09); }

  // ---- what cannot be broken: two low containers, a generator, heaps in the corners
  const box = (x, z, w, d, h, ramp) => { K.box('panel', ramp, x, 0, z, w, h, d); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box('metal', 'iron', x + (a * (w - 0.14)) / 2, 0, z + (b * (d - 0.14)) / 2, 0.2, h + 0.06, 0.2, { bias: 0.05 }); for (const b of [-1, 1]) { K.box('metal', 'iron', x, h - 0.1, z + (b * (d - 0.1)) / 2, w, 0.16, 0.16, { bias: 0.05 }); K.box('metal', 'iron', x + (b * (w - 0.1)) / 2, h - 0.1, z, 0.16, 0.16, d, { bias: 0.05 }); } solid(x, z, w, d); };
  box(-13.6, 1.6, 1.5, 3.4, 1.15, 'cloth'); box(14.6, -2.4, 3.4, 1.5, 1.15, 'leather'); box(-1.8, 9.6, 3.2, 1.4, 1, 'wall'); K.box('metal', 'gold', 14.6, 1.15, -2.4, 0.8, 0.3, 0.7); K.box('stripes', 'hazard', -13.6, 1.15, 1.6, 0.8, 0.12, 1.6, { aux: (v) => [v.x, v.z, 0] });
  box(-18.6, 10.4, 1.8, 1.8, 1.7, 'rust'); box(-18.8, 8.4, 1.3, 1.3, 1.1, 'wall'); box(18.6, 10.6, 1.5, 1.5, 1.2, 'rust'); box(8.2, z0 + 1, 1.2, 1.2, 1.1, 'rust'); box(1, z0 + 0.9, 1.1, 1.1, 1, 'wall');

  // ---- railing in front, low enough to see over
  const rail = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.round(A.distanceTo(B) / 1.8); for (const y of [0.45, 0.85]) K.bar('metal', 'iron', [A.x, y, A.z], [B.x, y, B.z], 0.04, { n: 6, bias: 0.06 }); for (let i = 0; i <= n; i++) { const p = A.clone().lerp(B, i / n); K.box('metal', 'iron', p.x, 0, p.z, 0.1, 0.92, 0.1, { bias: 0.04 }); } };
  rail([x0 + 0.3, 0, z1 - 0.12], [x1 - 0.12, 0, z1 - 0.12]); rail([x1 - 0.12, 0, z0 + 0.4], [x1 - 0.12, 0, z1 - 0.12]);

  const all = new THREE.Group(), mirror = K.build(look.mirror, false); mirror.scale.y = -1; mirror.position.y = -0.03;
  const D = new Kit(39, 1); D.add('deep', new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2).translate(cx, -7, cz), 'plate');
  all.add(K.build(look), F.build(look), E.build(look.rim), mirror, D.build(look.mirror, false)); all.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); }); return { all, solids };
}
