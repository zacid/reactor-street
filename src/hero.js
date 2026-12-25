// The hero: a body on joints, about 1.95 high with the hair, looks along +z. His right hand is at -x. The sword hangs on his back or lies in both hands, which follow the grip.
import * as THREE from 'three/webgpu';
import { Kit } from './kit.js';
import { HERO } from './look.js';
import { V, Y, clamp } from './math.js';
import { ball, block, cone, put, rings, slab, tube } from './shapes.js';

const THIGH = 0.41, SHIN = 0.37, SOLE = 0.1, UPPER = 0.27, LOWER = 0.27, CHEST = 0.13;

// the sword: the right hand at 0, the blade along +y, its edge at +x
function forgeSword(K) {
  put(K, 'steel', slab([[-0.15, 0.24], [0.1, 0.24], [0.1, 1.62], [-0.15, 1.44]], 0.05), 0, 0.5, 0.2); put(K, 'steel', slab([[0.1, 0.24], [0.2, 0.24], [0.2, 1.7], [0.1, 1.62]], 0.03), 0.22, 0.5, 0.2); put(K, 'steel', slab([[-0.15, 0.24], [-0.11, 0.24], [-0.11, 1.47], [-0.15, 1.44]], 0.07), -0.12, 0.5, 0.2);
  put(K, 'mako', ball(0.05, -0.02, 0.42, 0, 1, 1, 0.9), 0.74, 1, 3); put(K, 'sky', ball(0.05, -0.02, 0.56, 0, 1, 1, 0.9), 0.74, 1, 3); for (const y of [0.42, 0.56]) put(K, 'gold', new THREE.TorusGeometry(0.06, 0.016, 5, 14).translate(-0.02, y, 0), 0, 0, 2);
  put(K, 'iron', block(0.46, 0.11, 0.13, 0.02, 0.19, 0), 0.08, 0.5); put(K, 'gold', block(0.48, 0.035, 0.14, 0.02, 0.14, 0), 0.1); put(K, 'leather', tube(0.034, 0.034, 0.46, 0, -0.09, 0, 8), 0.12); for (const y of [-0.24, -0.12, 0, 0.09]) put(K, 'leather', tube(0.04, 0.04, 0.03, 0, y, 0, 8), 0); put(K, 'gold', tube(0.05, 0.045, 0.06, 0, -0.34, 0, 8), 0.05);
}

export function createHero(look) {
  let n = 0; const list = [], joint = (parent, x, y, z, fill) => { const g = new THREE.Group(), K = new Kit(HERO + (n++ % 10), 1); g.position.set(x, y, z); fill?.(K); if (fill) { const m = new THREE.Mesh(K.one(), look.body); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); list.push(m); } parent.add(g); return g; };
  const all = new THREE.Group(), hips = joint(all, 0, 0.9, 0, (K) => {
    put(K, 'cloth', rings([[-0.12, 0.13, 0.12], [-0.03, 0.2, 0.15], [0.08, 0.185, 0.135]]), 0.02); put(K, 'leather', rings([[0.06, 0.2, 0.15], [0.15, 0.195, 0.145]]), 0.1); put(K, 'gold', block(0.11, 0.1, 0.04, 0, 0.105, 0.145), 0.12); put(K, 'iron', block(0.05, 0.045, 0.05, 0, 0.105, 0.15), -0.05);
    for (const s of [-1, 1]) { put(K, 'leather', block(0.09, 0.13, 0.08, s * 0.19, 0.05, 0.05, 0, s * 0.5), 0.02); put(K, 'gold', block(0.03, 0.03, 0.03, s * 0.215, 0.06, 0.09, 0, s * 0.5), 0.1); }
    put(K, 'cloth', slab([[-0.13, 0.08], [0.02, 0.08], [0.06, -0.3], [-0.05, -0.36], [-0.16, -0.27]], 0.03, 0.17, 0, 0).rotateY(1.35).translate(0.03, 0, 0), -0.03); // a half skirt over the left hip
  });
  const chest = joint(hips, 0, CHEST, 0, (K) => {
    put(K, 'cloth', rings([[0, 0.17, 0.125], [0.1, 0.165, 0.12], [0.22, 0.2, 0.14, 0.01], [0.33, 0.235, 0.155, 0.015], [0.42, 0.225, 0.135], [0.475, 0.14, 0.1]], 16), 0.06); // ribs, chest, shoulders
    for (const s of [-1, 1]) put(K, 'cloth', ball(0.105, s * 0.095, 0.32, 0.085, 1, 0.72, 0.7), 0.1, 0, 2); put(K, 'cloth', block(0.018, 0.2, 0.03, 0, 0.13, 0.118), -0.12);
    put(K, 'cloth', rings([[0.44, 0.1, 0.095, 0], [0.56, 0.085, 0.085, 0.005]]), 0.14); // high collar
  });
  joint(chest, 0, 0, 0, (K) => { for (const s of [-1, 1]) put(K, 'leather', new THREE.TorusGeometry(0.235, 0.026, 5, 26).scale(1, 0.72, 1).rotateX(Math.PI / 2).rotateZ(s * 0.95).translate(0, 0.27, 0.005), 0.12, 0, 2); put(K, 'gold', block(0.075, 0.075, 0.03, 0, 0.27, 0.178, 0, 0, 0.78), 0.12); put(K, 'iron', block(0.16, 0.12, 0.05, 0.02, 0.32, -0.17, 0, 0, 0.6), 0.05, 0.5); });
  const head = joint(chest, 0, 0.555, 0.01, (K) => {
    put(K, 'skin', rings([[-0.06, 0.07, 0.07, -0.005], [0.02, 0.075, 0.08, 0]]), -0.16); // neck in the shade of the chin
    put(K, 'skin', rings([[0.005, 0.045, 0.045, 0.075], [0.03, 0.09, 0.09, 0.05], [0.09, 0.14, 0.135, 0.02], [0.17, 0.165, 0.16, 0.01], [0.27, 0.165, 0.165, 0], [0.34, 0.12, 0.12, 0]], 16, 2.2), 0.07, 0, 1.2);
    put(K, 'skin', slab([[0, 0], [0.045, 0], [0, 0.085]], 0.035).rotateY(-Math.PI / 2).translate(0, 0.105, 0.16), 0.14); put(K, 'leather', block(0.06, 0.014, 0.02, 0, 0.062, 0.137), 0.05); // nose, mouth
    for (const s of [-1, 1]) {
      put(K, 'steel', block(0.078, 0.066, 0.02, s * 0.07, 0.17, 0.156, 0, s * 0.28), 0.92, 1); put(K, 'sky', block(0.044, 0.066, 0.02, s * 0.062, 0.17, 0.163, 0, s * 0.28), 0.42, 1); put(K, 'mako', block(0.02, 0.026, 0.02, s * 0.062, 0.162, 0.168, 0, s * 0.28), 0.95, 1);
      put(K, 'hair', block(0.095, 0.022, 0.03, s * 0.073, 0.243, 0.156, 0, s * 0.28, s * 0.2), -0.12); put(K, 'cloth', block(0.09, 0.018, 0.026, s * 0.072, 0.207, 0.16, 0, s * 0.28), 0.02, 1); // brow, lashes
      put(K, 'skin', ball(0.04, s * 0.168, 0.155, -0.01, 0.5, 1.1, 0.8, 8), 0.02);
    }
    put(K, 'steel', ball(0.018, 0.182, 0.105, 0, 1, 1, 1, 6), 0.9, 1);
  });
  head.scale.setScalar(1.12);
  const hair = joint(head, 0, 0.2, -0.02, (K) => {
    put(K, 'hair', ball(0.182, 0, 0.075, -0.035, 1, 0.82, 0.98, 14), 0, 0, 2);
    const spike = (x, y, z, l, r = 0.09, bias = 0.06) => { const d = V(x, y, z).normalize(); put(K, 'hair', cone(r, l, [d.x * 0.1, 0.05 + d.y * 0.09, -0.03 + d.z * 0.1], [x, y, z]), bias, 0, 0.35); };
    // the crown sweeps up and to the left, the back falls in long points, the front in locks beside the face
    for (const s of [[0.25, 1, 0.3, 0.4, 0.1, 0.1], [-0.5, 1, 0.15, 0.36, 0.1], [0.85, 0.95, 0.05, 0.38, 0.1, 0.09], [-0.95, 0.6, -0.1, 0.32], [1.1, 0.35, -0.2, 0.33], [0.15, 0.95, -0.55, 0.4, 0.1], [-0.5, 0.55, -0.9, 0.36], [0.6, 0.45, -0.9, 0.36], [0, 0.1, -1, 0.33, 0.1, 0], [-0.8, -0.05, -0.7, 0.28, 0.08, -0.02], [0.8, -0.05, -0.7, 0.28, 0.08, -0.02], [0.35, -0.35, -0.9, 0.24, 0.07, -0.05], [-0.35, -0.35, -0.9, 0.24, 0.07, -0.05]]) spike(...s);
    for (const [x, y, z, dx, dy, dz, l, r] of [[-0.1, 0.12, 0.12, -0.9, -0.25, 0.45, 0.17, 0.05], [0.01, 0.15, 0.13, 0.25, 0.35, 0.8, 0.14, 0.05], [0.09, 0.13, 0.12, 0.9, -0.2, 0.45, 0.2, 0.055], [-0.172, 0.06, 0.03, -0.3, -1, 0.05, 0.22, 0.045], [0.172, 0.06, 0.03, 0.3, -1, 0.05, 0.22, 0.045]]) put(K, 'hair', cone(r, l, [x, y, z], [dx, dy, dz]), 0.12, 0, 0.35);
  });
  const arm = (s) => {
    const up = joint(chest, s * 0.255, 0.395, 0, (K) => {
      put(K, 'skin', rings([[-UPPER, 0.05, 0.05], [-0.17, 0.066, 0.068], [-0.06, 0.074, 0.076], [0.02, 0.07, 0.07]], 12), 0.02, 0, 1.4);
      if (s > 0) { put(K, 'iron', ball(0.15, 0.035, 0.03, 0, 1, 0.82, 1, 14), 0.1, 0.5, 2); put(K, 'gold', new THREE.TorusGeometry(0.142, 0.02, 5, 20).rotateX(Math.PI / 2).translate(0.035, 0.005, 0), 0.08, 0, 2); for (const a of [0.2, 1.2, 2.2]) put(K, 'steel', ball(0.028, 0.035 + Math.sin(a) * 0.13, 0.085, Math.cos(a) * 0.12, 1, 1, 1, 6), 0.2); } else put(K, 'cloth', ball(0.088, -0.005, 0.01, 0, 1, 0.8, 1.05), 0.1, 0, 2);
    });
    const low = joint(up, 0, -UPPER, 0, (K) => { put(K, 'skin', rings([[-0.12, 0.05, 0.05], [-0.03, 0.058, 0.058], [0.02, 0.05, 0.05]], 12), 0.02, 0, 1.4); put(K, 'leather', rings([[-LOWER, 0.045, 0.05], [-0.2, 0.056, 0.058], [-0.09, 0.07, 0.07]], 12), 0.06); for (const y of [-0.11, -0.17]) put(K, s > 0 ? 'steel' : 'gold', tube(0.072, 0.072, 0.022, 0, y, 0, 10), 0.08); put(K, 'leather', ball(0.068, 0, -LOWER - 0.035, 0.008, 0.85, 1.1, 1, 9), 0, 0, 2); });
    return [up, low];
  };
  const leg = (s) => {
    const up = joint(hips, s * 0.105, -0.04, 0, (K) => { put(K, 'cloth', rings([[-THIGH - 0.03, 0.09, 0.095], [-0.28, 0.12, 0.125], [-0.1, 0.128, 0.13], [0.03, 0.105, 0.115]], 12), 0.02, 0, 1.4); put(K, 'leather', tube(0.141, 0.141, 0.035, 0, -0.17, 0, 14), 0.04); });
    const low = joint(up, 0, -THIGH, 0, (K) => { put(K, 'cloth', rings([[-0.18, 0.115, 0.12], [-0.1, 0.12, 0.125], [0.02, 0.088, 0.095]], 12), 0.04, 0, 1.4); put(K, 'leather', rings([[-SHIN - 0.02, 0.075, 0.085], [-0.26, 0.085, 0.09], [-0.16, 0.105, 0.11]], 12), 0.02); put(K, 'gold', tube(0.104, 0.108, 0.025, 0, -0.165, 0, 12), 0.05); put(K, 'iron', block(0.09, 0.13, 0.03, 0, -0.24, 0.092, -0.08), 0.12, 0.5);
      put(K, 'leather', rings([[-SHIN - SOLE + 0.03, 0.085, 0.16, 0.045], [-SHIN - 0.01, 0.075, 0.13, 0.035]], 12, 3), -0.02); put(K, 'iron', rings([[-SHIN - SOLE, 0.092, 0.17, 0.048], [-SHIN - SOLE + 0.035, 0.092, 0.17, 0.048]], 12, 3), 0.02); put(K, 'iron', ball(0.075, 0, -SHIN - 0.045, 0.15, 1, 0.6, 0.8, 8), 0.12, 0.5); });
    return [up, low];
  };
  const arms = [arm(-1), arm(1)], legs = [leg(-1), leg(1)], blade = joint(all, 0, 1, 0, forgeSword);
  // the same meshes once more below the floor, for the puddles
  const twin = new THREE.Group(), copies = list.map((m) => { const c = new THREE.Mesh(m.geometry, look.mirror.body); c.matrixAutoUpdate = false; c.frustumCulled = false; twin.add(c); return c; }); twin.scale.y = -1; twin.position.y = -0.03;

  const M = new THREE.Matrix4(), I = new THREE.Matrix4(), S = V(), T = V(), D = V(), El = V(), Pole = V(), Q = new THREE.Quaternion(), DOWN = V(0, -1), G = V(), BACK_P = V(-0.23, 1.68, -0.2), BACK_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, Math.PI, Math.PI - 0.62, 'XYZ'));
  // a hand to a place given in the space of the chest: shoulder and elbow by the law of cosines
  function reach([up, low], s, to) {
    S.copy(up.position); D.copy(to).sub(S); let l = D.length(); const max = UPPER + LOWER - 0.004; if (l > max) { D.multiplyScalar(max / l); l = max; } l = Math.max(l, 0.12); const a = Math.acos(clamp((UPPER * UPPER + l * l - LOWER * LOWER) / (2 * UPPER * l), -1, 1));
    D.normalize(); Pole.set(s * 0.8, -0.7, -0.45).addScaledVector(D, -Pole.dot(D)).normalize(); El.copy(D).multiplyScalar(Math.cos(a) * UPPER).addScaledVector(Pole, Math.sin(a) * UPPER); T.copy(D).multiplyScalar(l).sub(El).normalize();
    up.quaternion.setFromUnitVectors(DOWN, El.normalize()); low.quaternion.copy(up.quaternion).invert().multiply(Q.setFromUnitVectors(DOWN, T));
  }
  return {
    all, twin, head, blade, BACK_P, BACK_Q,
    // phase: where in the step; go: 0 stands, 1 runs; way: which way the feet go beside the way he looks; lean, dip: bent forward, knees bent; two: how much both hands are on the grip; held: the sword is in the hand; p, q: place of the grip and how the sword lies, in his own space
    pose({ phase, go, t, way = 0, lean = 0, dip = 0, yaw = 0, look = 0, held = 1, two = 0, p, q, down = 0 }) {
      const back = Math.abs(way) > 1.9, legWay = back ? way - Math.sign(way) * Math.PI : way, w = legWay * Math.min(1, go * 2) * 0.8, sgn = back ? -1 : 1, stride = 0.86 * go ** 0.75, breath = Math.sin(t * 2.1) * (1 - Math.min(1, go * 3)), stand = 1 - Math.min(1, go * 2); let high = 0;
      legs.forEach(([up, low], i) => { const f = phase * sgn + i * Math.PI, out = i ? 1 : -1, a = -Math.sin(f) * stride + stand * (out * 0.2 - 0.12) - dip * 0.75, b = Math.max(0, Math.cos(f) * sgn) * 1.2 * Math.min(1, go * 3) + 0.12 + go * 0.16 + stand * 0.16 + dip * 1.35; up.rotation.set(a, 0, out * (0.06 + stand * 0.12 + dip * 0.1)); low.rotation.x = b; high = Math.max(high, THIGH * Math.cos(a) + SHIN * Math.cos(a + b)); });
      hips.position.y = high + SOLE + 0.04 + go * 0.07 * Math.abs(Math.cos(phase)); hips.rotation.set(0.03 + go * 0.16 + lean * 0.5, w + Math.sin(phase) * 0.1 * go, 0); chest.rotation.set(breath * 0.015 + lean * 0.5 + 0.03, yaw - w - Math.sin(phase) * 0.18 * go * (1 - two), 0); chest.scale.setScalar(1 + breath * 0.008); head.rotation.set(-go * 0.12 - lean * 0.7 - 0.14 - look * 0.3, -yaw * 0.75, 0); hair.rotation.x = -go * 0.05 + Math.sin(phase * 2) * 0.03 * go + breath * 0.01;
      all.rotation.x = -down * 1.5; if (down) hips.position.y = hips.position.y * (1 - down * 0.8) + 0.02;
      hips.updateMatrix(); chest.updateMatrix();
      if (held) { blade.position.copy(p); blade.quaternion.copy(q); } else { M.multiplyMatrices(hips.matrix, chest.matrix); blade.position.set(-0.27, 0.86, -0.12).applyMatrix4(M); blade.quaternion.setFromRotationMatrix(M).multiply(BACK_Q); }
      arms.forEach(([up, low], i) => { const s = i ? 1 : -1, f = Math.sin(phase + i * Math.PI); up.rotation.set(f * stride * 0.85 + 0.05, 0, s * (0.17 + breath * 0.012)); low.rotation.set(-0.3 - go * 0.95 - Math.max(0, -f) * 0.35 * go, 0, 0); });
      if (held) { I.copy(M.multiplyMatrices(hips.matrix, chest.matrix)).invert(); G.copy(p).applyMatrix4(I); reach(arms[0], -1, G); if (two > 0.5) { G.set(0, -0.2, 0).applyQuaternion(q).add(p).applyMatrix4(I); reach(arms[1], 1, G); } }
    },
    mirror() { all.updateMatrixWorld(true); list.forEach((m, i) => { copies[i].matrix.copy(m.matrixWorld); copies[i].matrixWorldNeedsUpdate = true; }); },
  };
}
