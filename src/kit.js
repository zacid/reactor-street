// Pieces of the world: simple bodies with a surface, a ramp and a part number, put together into one mesh for each surface.
import * as THREE from 'three/webgpu';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { ID } from './look.js';

export class Kit {
  constructor(first = 1, room = 90) { this.kinds = {}; this.first = first; this.room = room; this.part = 0; }
  next() { this.part++; return this; }
  add(kind, geo, ramp, { bias = 0, aux = null, crease = 0.6 } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); const p = g.attributes.position, uv = g.attributes.uv, n = p.count, A = new Float32Array(n * 3), O = new Float32Array(n * 3), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); O.set([ID[ramp], bias, this.first + (this.part % this.room)], i * 3); A.set(typeof aux === 'function' ? aux(v, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0, i) : aux || [v.x, v.y, 0], i * 3); }
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g = toCreasedNormals(g, crease); g.setAttribute('aux', new THREE.BufferAttribute(A, 3)); g.setAttribute('tone', new THREE.BufferAttribute(O, 3)); (this.kinds[kind] ||= []).push(g); return this;
  }
  // a box that stands on y
  box(kind, ramp, x, y, z, w, h, d, o = {}) { const g = new THREE.BoxGeometry(w, h, d); if (o.turn) g.rotateY(o.turn); return this.next().add(kind, g.translate(x, y + h / 2, z), ramp, o); }
  // a round bar from a to b
  bar(kind, ramp, a, b, r, o = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(o.r2 ?? r, r, A.distanceTo(B), o.n || 14, 1, !!o.open); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray()); if (!o.same) this.next(); return this.add(kind, g, ramp, o); }
  // one body of everything that was added, for what is drawn many times
  one() { return mergeGeometries(Object.values(this.kinds).flat()); }
  build(look, shade = true) { const all = new THREE.Group(); for (const [k, list] of Object.entries(this.kinds)) { const m = new THREE.Mesh(mergeGeometries(list), look[k]); m.castShadow = shade && k !== 'glow'; m.receiveShadow = true; m.frustumCulled = false; all.add(m); } return all; }
}
