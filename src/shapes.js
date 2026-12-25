// Shapes for figures. A body part is a stack of oval rings from the bottom up; everything goes into the one surface 'body'.
import * as THREE from 'three/webgpu';
import { TAU } from './math.js';

// rings: [height, half width, half depth, shift forward, shift sideways]; e: 2 round, more is squarer
export function rings(list, n = 14, e = 2.3) {
  const pos = [], idx = []; const ring = ([y, a, b, z = 0, x = 0]) => { for (let i = 0; i < n; i++) { const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t); pos.push(x + Math.sign(c) * Math.abs(c) ** (2 / e) * a, y, z + Math.sign(s) * Math.abs(s) ** (2 / e) * b); } };
  const l = [[list[0][0], 0.001, 0.001, list[0][3], list[0][4]], ...list, [list.at(-1)[0], 0.001, 0.001, list.at(-1)[3], list.at(-1)[4]]]; l.forEach(ring);
  for (let j = 0; j < l.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); idx.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
export const ball = (r, x, y, z, a = 1, b = 1, c = 1, n = 12) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(a, b, c).translate(x, y, z);
export const block = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
export const tube = (r, r2, h, x, y, z, n = 12) => new THREE.CylinderGeometry(r2, r, h, n).translate(x, y, z);
export const cone = (r, l, from, dir, n = 5) => new THREE.ConeGeometry(r, l, n).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize())).translate(...from);
export const slab = (pts, d, x = 0, y = 0, z = 0) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth: d, bevelEnabled: false }).translate(x, y, z - d / 2);
// put a shape into a kit. shine: 0 plain, 0.5 polished steel, 1 shines by itself
export const put = (K, ramp, geo, bias = 0, shine = 0, crease = 0.7) => K.add('body', geo, ramp, { bias, aux: [0, 0, shine], crease });
