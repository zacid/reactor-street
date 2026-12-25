// The bodies of the foes and of everything else that is there many times. Each joint is drawn once for all copies, so a crowd costs little more than one.
import * as THREE from 'three/webgpu';
import { Kit } from './kit.js';
import { FOE, ID } from './look.js';
import { ball, block, cone, put, rings, slab, tube } from './shapes.js';

export class Crowd {
  constructor(scene, below, look, geo, max, { shade = true, mirror = true } = {}) {
    this.max = max; this.n = 0; const g = geo.clone ? geo : geo; this.mark = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('mark', this.mark);
    this.mesh = new THREE.InstancedMesh(g, look.crowd, max); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.castShadow = shade; this.mesh.receiveShadow = true; this.all = [this.mesh]; scene.add(this.mesh);
    if (mirror) { const m = new THREE.InstancedMesh(g, look.mirror.crowd, max); m.instanceMatrix = this.mesh.instanceMatrix; below.add(m); this.all.push(m); }
    for (const m of this.all) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; m.visible = false; }
  }
  // flash: how white; hue: a ramp instead of its own
  put(matrix, flash = 0, hue = 0) { if (this.n >= this.max) return; matrix.toArray(this.mesh.instanceMatrix.array, this.n * 16); this.mark.array[this.n * 2] = flash; this.mark.array[this.n * 2 + 1] = hue; this.n++; }
  end() { const n = this.n; for (const m of this.all) { m.count = n; m.visible = n > 0; } if (n) { this.mesh.instanceMatrix.needsUpdate = true; this.mark.needsUpdate = true; } this.n = 0; }
}

// a figure on joints. It is posed once for each foe, and its joints are then handed to the crowds
class Rig {
  constructor(part, joints) { this.root = new THREE.Group(); this.j = {}; this.parts = []; for (const [name, parent, at, fill] of joints) { const g = new THREE.Group(), K = new Kit(part, 1); g.position.set(...at); fill(K); (parent ? this.j[parent] : this.root).add(g); this.j[name] = g; this.parts.push([g, K.one()]); } }
  open(scene, below, look, max) { this.crowds = this.parts.map(([, geo]) => new Crowd(scene, below, look, geo, max)); return this; }
  commit(flash, hue = 0) { this.root.updateMatrixWorld(true); this.parts.forEach(([g], i) => this.crowds[i].put(g.matrixWorld, flash, hue)); }
  end() { for (const c of this.crowds) c.end(); }
}

const man = (part, gun) => {
  const c = gun ? 'leather' : 'brick', arm = gun ? 'hazard' : 'cloth', eye = gun ? 'mako' : 'neon';
  const limb = (s) => [[s > 0 ? 'armL' : 'armR', 'body', [s * 0.27, 0.42, 0], (K) => { put(K, c, rings([[-0.26, 0.055, 0.055], [0, 0.08, 0.08]], 8), 0.05); put(K, arm, ball(0.115, s * 0.02, 0.03, 0, 1, 0.8, 1, 9), 0.08, 0.5, 2); }], [s > 0 ? 'foreL' : 'foreR', s > 0 ? 'armL' : 'armR', [0, -0.26, 0], (K) => {
    put(K, arm, rings([[-0.24, 0.05, 0.05], [-0.04, 0.07, 0.07]], 8), 0.02); put(K, 'leather', ball(0.065, 0, -0.27, 0, 1, 1, 1, 7), 0);
    if (s < 0 && !gun) { put(K, 'iron', tube(0.03, 0.03, 0.2, 0, -0.3, 0.06, 6).rotateX(0), 0.1); put(K, 'neon', block(0.05, 0.05, 0.75, 0, -0.29, 0.44), 0.72, 1); put(K, 'iron', block(0.09, 0.09, 0.12, 0, -0.29, 0.06), 0.1); }
    if (s < 0 && gun) { put(K, 'iron', block(0.08, 0.13, 0.5, 0, -0.28, 0.14), 0.08, 0.5); put(K, 'steel', block(0.045, 0.045, 0.42, 0, -0.26, 0.52), 0, 0.5); put(K, 'neon', block(0.05, 0.03, 0.2, 0, -0.2, 0.16), 0.7, 1); }
  }]], leg = (s) => [[s > 0 ? 'legL' : 'legR', '', [s * 0.11, 0.8, 0], (K) => put(K, c, rings([[-0.4, 0.075, 0.08], [-0.12, 0.11, 0.115], [0.04, 0.1, 0.11]], 8), 0.02)], [s > 0 ? 'shinL' : 'shinR', s > 0 ? 'legL' : 'legR', [0, -0.38, 0], (K) => { put(K, 'leather', rings([[-0.34, 0.07, 0.08], [0, 0.095, 0.1]], 8), -0.02); put(K, arm, block(0.12, 0.2, 0.05, 0, -0.13, 0.08), 0.06, 0.5); put(K, 'leather', block(0.14, 0.1, 0.27, 0, -0.37, 0.05), -0.05); }]];
  return new Rig(part, [
    ['body', '', [0, 0.82, 0], (K) => { put(K, c, rings([[-0.08, 0.18, 0.13], [0.1, 0.17, 0.12], [0.34, 0.25, 0.16], [0.47, 0.13, 0.1]], 12), 0.05); put(K, arm, rings([[0.16, 0.215, 0.155, 0.015], [0.38, 0.25, 0.17, 0.015], [0.43, 0.2, 0.13, 0.01]], 10, 3), 0.06, 0.5); put(K, 'leather', rings([[-0.02, 0.2, 0.15], [0.06, 0.2, 0.15]], 10), 0.05); put(K, 'iron', block(0.28, 0.32, 0.14, 0, 0.25, -0.2), 0.02); put(K, eye, block(0.16, 0.05, 0.03, 0, 0.3, 0.175), 0.7, 1); for (const s of [-1, 1]) put(K, eye, block(0.03, 0.16, 0.03, s * 0.1, 0.24, -0.275), 0.6, 1); }],
    ['head', 'body', [0, 0.48, 0], (K) => { put(K, 'leather', rings([[-0.03, 0.08, 0.08], [0.05, 0.08, 0.08]], 8), -0.05); put(K, arm, rings([[0.03, 0.11, 0.13, 0.02], [0.1, 0.16, 0.17], [0.23, 0.165, 0.175], [0.33, 0.1, 0.11]], 12), 0.1, 0.5); put(K, 'iron', block(0.27, 0.1, 0.06, 0, 0.17, 0.15), -0.2); if (gun) put(K, eye, ball(0.05, 0.05, 0.17, 0.18, 1, 1, 0.5, 8), 0.85, 1); else for (const x of [-0.075, 0, 0.075]) put(K, eye, block(0.045, 0.045, 0.03, x, 0.17 + (x ? 0 : 0.03), 0.18), 0.8, 1); put(K, gun ? 'mako' : 'neon', block(0.05, 0.08, 0.3, 0, 0.32, -0.02), 0.6, 1); }],
    ...limb(-1), ...limb(1), ...leg(-1), ...leg(1)]);
};
const hound = (part) => new Rig(part, [
  ['body', '', [0, 0.62, 0], (K) => { put(K, 'leather', rings([[-0.45, 0.1, 0.12], [-0.25, 0.17, 0.18], [0.1, 0.15, 0.16], [0.32, 0.22, 0.25], [0.48, 0.14, 0.16]], 10).rotateX(Math.PI / 2), 0.03, 0, 1.2); for (let i = 0; i < 6; i++) put(K, 'iron', cone(0.05, 0.2 - Math.abs(i - 3) * 0.02, [0, 0.13 + (i > 3 ? 0.06 : 0), -0.35 + i * 0.14], [0, 1, -0.7], 4), 0.1); put(K, 'neon', block(0.36, 0.03, 0.05, 0, 0.02, 0.3), 0.6, 1); }],
  ['head', 'body', [0, 0.1, 0.46], (K) => { put(K, 'leather', rings([[-0.05, 0.12, 0.12], [0.12, 0.13, 0.12], [0.3, 0.08, 0.07, 0.03], [0.4, 0.05, 0.045, 0.04]], 9).rotateX(Math.PI / 2), 0.08, 0, 1.2); put(K, 'steel', block(0.1, 0.03, 0.18, 0, -0.085, 0.28), 0.25); for (const s of [-1, 1]) { put(K, 'lamp', block(0.05, 0.035, 0.04, s * 0.085, 0.05, 0.14), 0.85, 1); put(K, 'leather', cone(0.05, 0.22, [s * 0.09, 0.07, 0], [s * 0.4, 1, -0.6], 4), 0); } }],
  ['tail', 'body', [0, 0.08, -0.42], (K) => { put(K, 'leather', tube(0.045, 0.015, 0.7, 0, 0.35, 0, 6), 0.06); put(K, 'neon', ball(0.06, 0, 0.72, 0, 1, 1.4, 1, 7), 0.75, 1); }],
  ...[[-1, 0.3, 'fR'], [1, 0.3, 'fL'], [-1, -0.32, 'bR'], [1, -0.32, 'bL']].map(([s, z, n]) => [n, '', [s * 0.15, 0.6, z], (K) => { put(K, 'leather', rings([[-0.3, 0.045, 0.05], [0.05, 0.085, 0.12]], 7), 0); put(K, 'leather', tube(0.035, 0.045, 0.32, 0, -0.42, -0.03, 6), -0.04); put(K, 'steel', block(0.09, 0.05, 0.16, 0, -0.575, 0.03), 0.05); }])]);
const brute = (part, boss) => { const a = boss ? 'cloth' : 'iron', b = boss ? 'neon' : 'hazard', core = boss ? 'mako' : 'lamp';
  return new Rig(part, [
    ['body', '', [0, 1.05, 0], (K) => { put(K, a, rings([[-0.2, 0.3, 0.26], [0.1, 0.36, 0.3], [0.5, 0.6, 0.42], [0.78, 0.5, 0.36], [0.9, 0.3, 0.24]], 12, 3.2), 0.02, 0.5, 0.5); put(K, 'iron', rings([[-0.3, 0.26, 0.22], [-0.12, 0.3, 0.26]], 10), 0); put(K, 'iron', new THREE.TorusGeometry(0.17, 0.05, 6, 16).translate(0, 0.42, 0.42), 0.1); put(K, core, ball(0.14, 0, 0.42, 0.4, 1, 1, 0.5, 10), 0.75, 1); for (const s of [-1, 1]) { put(K, b, block(0.16, 0.34, 0.05, s * 0.36, 0.45, 0.38, 0, s * 0.35), 0.05); put(K, 'iron', tube(0.08, 0.06, 0.4, s * 0.26, 0.95, -0.3, 8), 0.05); put(K, 'lamp', tube(0.045, 0.045, 0.03, s * 0.26, 1.155, -0.3, 8), 0.7, 1); }
      if (boss) for (const s of [-1, 1]) { put(K, 'iron', block(0.26, 0.28, 0.6, s * 0.62, 0.98, 0.05), 0.05, 0.5); put(K, 'steel', new THREE.CylinderGeometry(0.08, 0.1, 0.55, 8).rotateX(Math.PI / 2).translate(s * 0.62, 0.98, 0.55), 0, 0.5); put(K, 'mako', ball(0.07, s * 0.62, 0.98, 0.82, 1, 1, 0.6, 7), 0.8, 1); put(K, 'gold', block(0.3, 0.05, 0.4, s * 0.62, 1.14, 0), 0.05); } }],
    ['head', 'body', [0, 0.86, 0.14], (K) => { put(K, 'iron', rings([[0, 0.17, 0.17], [0.14, 0.19, 0.2], [0.26, 0.12, 0.13]], 10, 3), 0.1, 0.5); put(K, boss ? 'mako' : 'neon', block(0.24, 0.055, 0.06, 0, 0.13, 0.18), 0.85, 1); if (boss) for (const s of [-1, 1]) put(K, 'gold', cone(0.06, 0.36, [s * 0.14, 0.18, 0], [s * 0.9, 1, -0.2], 5), 0.1); }],
    ...[-1, 1].flatMap((s) => { const n = s > 0 ? 'L' : 'R'; return [['arm' + n, 'body', [s * 0.62, 0.6, 0], (K) => { put(K, a, ball(0.25, s * 0.04, 0.04, 0, 1, 0.9, 1, 10), 0.08, 0.5, 2); put(K, b, new THREE.TorusGeometry(0.225, 0.035, 5, 16).rotateX(Math.PI / 2).translate(s * 0.04, -0.02, 0), 0.05); put(K, 'iron', rings([[-0.45, 0.09, 0.09], [0, 0.12, 0.12]], 8), 0); }], ['fist' + n, 'arm' + n, [0, -0.45, 0], (K) => { put(K, a, rings([[-0.42, 0.2, 0.2], [-0.12, 0.17, 0.17], [0.02, 0.1, 0.1]], 10, 3), 0.04, 0.5); put(K, b, rings([[-0.2, 0.2, 0.2], [-0.13, 0.195, 0.195]], 10, 3), 0.05); put(K, 'iron', block(0.4, 0.26, 0.42, 0, -0.5, 0.02), 0.06, 0.5); for (const x of [-0.13, 0, 0.13]) put(K, 'steel', block(0.1, 0.12, 0.06, x, -0.55, 0.24), 0.1, 0.5); }]]; }),
    ...[-1, 1].flatMap((s) => { const n = s > 0 ? 'L' : 'R'; return [['leg' + n, '', [s * 0.24, 0.84, 0], (K) => { put(K, 'iron', rings([[-0.4, 0.11, 0.12], [0.05, 0.16, 0.17]], 8), 0.02); put(K, a, block(0.24, 0.26, 0.1, 0, -0.16, 0.13), 0.04, 0.5); }], ['shin' + n, 'leg' + n, [0, -0.4, 0], (K) => { put(K, a, rings([[-0.32, 0.18, 0.2], [0.04, 0.12, 0.13]], 8, 3), 0.02, 0.5); put(K, 'iron', block(0.34, 0.14, 0.46, 0, -0.37, 0.05), 0.02); }]]; })]); };

export function createBodies(scene, below, look) {
  const one = (part, fill) => { const K = new Kit(part, 1); fill(K); return K.one(); }, crowd = (geo, max, o) => new Crowd(scene, below, look, geo, max, o);
  const rigs = { trooper: man(FOE, false).open(scene, below, look, 28), gunner: man(FOE + 1, true).open(scene, below, look, 16), hound: hound(FOE + 2).open(scene, below, look, 28), brute: brute(FOE + 3, false).open(scene, below, look, 8), boss: brute(FOE + 4, true).open(scene, below, look, 2) };
  const crate = crowd(one(50, (K) => { put(K, 'rust', block(0.86, 0.9, 0.86, 0, 0.46, 0), -0.02); for (const a of [-1, 1]) for (const b of [-1, 1]) { put(K, 'rust', block(0.13, 0.94, 0.13, a * 0.41, 0.47, b * 0.41), 0.08); put(K, 'rust', block(0.92, 0.12, 0.12, 0, 0.47 + a * 0.41, b * 0.42), 0.08); put(K, 'rust', block(0.12, 0.12, 0.92, a * 0.42, 0.47 + b * 0.41, 0), 0.08); } put(K, 'iron', block(0.3, 0.3, 0.02, 0, 0.47, 0.435), 0.1); put(K, 'mako', block(0.12, 0.12, 0.02, 0, 0.47, 0.445), 0.6, 1); }), 20);
  const barrel = crowd(one(51, (K) => { put(K, 'rust', tube(0.35, 0.35, 1.05, 0, 0.53, 0, 16), 0.12); for (const y of [0.04, 0.38, 0.7, 1.03]) put(K, 'hazard', tube(0.385, 0.385, 0.06, 0, y, 0, 16), 0.05); put(K, 'iron', tube(0.28, 0.28, 0.02, 0, 1.065, 0, 12), -0.05); put(K, 'lamp', block(0.18, 0.18, 0.02, 0, 0.54, 0.35), 0.8, 1); put(K, 'lamp', block(0.02, 0.18, 0.18, 0.35, 0.54, 0), 0.8, 1); }), 16);
  const bullet = crowd(one(FOE + 5, (K) => { put(K, 'neon', ball(0.15, 0, 0, 0, 1, 1, 1.5, 8), 0.6, 1, 3); put(K, 'neon', ball(0.09, 0, 0.04, 0.02, 1.1, 1.4, 1.7, 6), 0.98, 1, 3); }), 90, { shade: false });
  const orb = crowd(one(FOE + 6, (K) => { put(K, 'mako', ball(0.17, 0, 0, 0, 1, 1, 1, 10), 0.62, 1, 3); put(K, 'mako', ball(0.07, 0.03, 0.08, 0.1, 1, 1, 1, 6), 1, 1, 3); }), 40, { shade: false });
  const chunk = crowd(one(FOE + 7, (K) => put(K, 'iron', slab([[-0.5, -0.4], [0.5, -0.5], [0.4, 0.35], [-0.3, 0.5]], 0.45), 0.06, 0.5)), 110);
  return { rigs, crate, barrel, bullet, orb, chunk, all: [crate, barrel, bullet, orb, chunk], hue: (name) => (name ? ID[name] + 0.3 : 0) };
}
