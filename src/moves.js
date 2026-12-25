// The blows. Angles are measured round him, 0 straight ahead, + to his left (or upwards when the plane stands upright). The edge always goes ahead.
import * as THREE from 'three/webgpu';
import { TAU, V, X, Z, turn } from './math.js';

const flat = (roll, pitch = 0) => turn(Z, roll).multiply(turn(X, pitch)), upright = (lean = 0) => turn(Z, Math.PI / 2 + lean);
// wind, cut, rest: seconds; half: how wide it reaches to each side of the way he looks; push: how far foes are thrown; lunge: how fast he goes ahead; stop: how long the picture holds still on a hit
export const MOVES = {
  slash: { from: -2.1, to: 1.9, plane: flat(-0.4), wind: 0.06, cut: 0.12, rest: 0.13, dmg: 12, light: true, half: 1.6, reach: 2.5, push: 5, lunge: 4.5, stop: 0.035, sound: 'swing1' },
  back: { from: 2.1, to: -1.9, plane: flat(0.42), wind: 0.05, cut: 0.12, rest: 0.13, dmg: 13, light: true, half: 1.6, reach: 2.5, push: 5, lunge: 4.5, stop: 0.035, sound: 'swing2' },
  cleave: { from: 2.7, to: -0.5, plane: upright(0.12), wind: 0.09, cut: 0.11, rest: 0.18, dmg: 28, half: 0.75, reach: 2.9, push: 8, lunge: 6, stop: 0.06, sound: 'swing3', slam: true },
  whirl: { from: -1.9, to: -1.9 + TAU * 1.2, plane: flat(-0.1), wind: 0.08, cut: 0.27, rest: 0.2, dmg: 22, half: 4, reach: 2.9, push: 13, lunge: 3, stop: 0.06, sound: 'whirl', spin: true },
  rising: { from: -0.75, to: 2.7, plane: upright(-0.25), wind: 0.07, cut: 0.13, rest: 0.2, dmg: 24, half: 0.95, reach: 2.8, push: 4, lunge: 5, stop: 0.06, sound: 'swing3', lift: 8.5 },
  thrust: { from: 0, to: 0, plane: flat(0), wind: 0.11, cut: 0.15, rest: 0.2, dmg: 30, half: 0.5, reach: 3.4, push: 10, lunge: 19, stop: 0.05, sound: 'thrust', lance: true },
  dashcut: { from: 2.4, to: -2.4, plane: flat(0.12), wind: 0.02, cut: 0.13, rest: 0.16, dmg: 20, half: 2.4, reach: 2.9, push: 8, lunge: 14, stop: 0.05, sound: 'swing2' },
};
export const CHAIN = ['slash', 'back', 'cleave', 'whirl'];
const A = V(), B = V(), C = V(), M = new THREE.Matrix4();
// how the sword lies at an angle: q the turn, p the place of the right hand. way: +1 or -1, whither the angle grows
export function lay(m, an, way, q, p) {
  A.set(Math.sin(an), 0, Math.cos(an)).applyQuaternion(m.plane); B.set(Math.cos(an) * way, 0, -Math.sin(an) * way).applyQuaternion(m.plane); C.crossVectors(B, A); q.setFromRotationMatrix(M.makeBasis(B, A, C)); p.copy(A).multiplyScalar(0.42); p.y = p.y * 0.8 + 1.2; p.z += 0.06;
}
export const READY = (() => { const y = V(-0.42, -0.36, -0.83).normalize(), z = V(0.9, 0, -0.45).normalize(), x = V().crossVectors(y, z).normalize(); z.crossVectors(x, y); return { q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.negate(), y, z.negate())), p: V(-0.36, 0.95, -0.02) }; })(); // low behind him while he runs
