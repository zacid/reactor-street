// The two bosses: what each of them can do, and when. Pink marks can be parried, orange ones must be left. game.js runs the clock: wind-up, blow, rest.
import * as THREE from 'three/webgpu';
import { TAU, V, Y, clamp, lerp, near, rand, smooth, wrap } from './math.js';

export function createBossMoves({ H, S, fx, land, shoot, wound, stun, push, sound, jolt, props, smash, quake, bomb, crescent }) {
  const A = V(), Q = new THREE.Quaternion(), yaw = (a) => Q.setFromAxisAngle(Y, a), away = (f) => Math.hypot(H.at.x - f.at.x, H.at.z - f.at.z), go = (f, v) => { f.v.x = Math.sin(f.aim) * v; f.v.z = Math.cos(f.aim) * v; }, brake = (f, dt, k = 9) => f.v.multiplyScalar(Math.exp(-dt * k));
  const plough = (f) => { for (const c of [...props]) if (Math.hypot(c.x - f.at.x, c.z - f.at.z) < f.k.r + 0.6) { if (c.barrel) c.fuse ||= 0.05; else smash(c, 0, 0); } };
  const slash = (f, a0, a1, reach) => { fx.arc({ c: A.set(f.at.x, 1.25, f.at.z), q: yaw(f.aim), a0, a1, r0: 1, r1: reach, time: 0.13, lag: 0.12, ramp: 'neon', follow: f.at }); sound.play('swing3', { vol: 0.8, rate: 1.15 }); };
  const swing = (reach, half, harm, step) => ({ track: true, parry: true, begin: (f, to) => { f.arm = -(f.arm || 1); f.warn = fx.fan({ c: A.set(f.at.x, 0.05, f.at.z), q: yaw(to), r1: reach, a0: half, life: f.wind, ramp: 'neon', follow: f.at, turn: f }); }, hit: (f) => { go(f, step * clamp((away(f) - 1.2) / 1.5)); slash(f, -f.arm * 1.7, f.arm * 1.5, reach); }, act: (f, dt, to) => { brake(f, dt, 7); if (!f.did && f.t < 0.16 && away(f) < reach && Math.abs(wrap(to - f.aim)) < half + 0.15) f.did = wound(harm, f.at.x, f.at.z, { by: f }) ? 1 : 0; return 0.24; } });
  // wind: seconds before the blow; parry: may be parried; track: turns after the hero while winding up; act gives back how long the blow lasts
  const T = {
    // ---- the Warden: heavy, shoots, and runs into walls
    slam: { wind: 0.8, parry: true, begin: (f, to) => { f.sx = f.at.x + Math.sin(to) * 1.5; f.sz = f.at.z + Math.cos(to) * 1.5; f.warn = fx.warn({ c: A.set(f.sx, 0.05, f.sz), r1: 3.9, life: f.wind + 0.05, ramp: 'neon' }); }, hit: (f) => land(f.sx, f.sz, 3.9, f.k.harm, { by: f, ramp: 'neon' }), act: () => 0.35 },
    charge: { wind: 0.7, parry: true, begin: (f, to) => { f.warn = fx.lane({ c: A.set(f.at.x, 0.05, f.at.z), q: yaw(to), r0: 1.1, r1: 11, life: f.wind, ramp: 'neon' }); }, hit: () => sound.play('dash', { rate: 0.6 }), act: (f) => {
      go(f, 15); if (!f.did && away(f) < f.k.r + 0.65) f.did = wound(f.k.harm, f.at.x, f.at.z, { by: f }) ? 1 : 0; if (f.state !== 'act') return 9; plough(f); A.set(f.at.x, 0.2, f.at.z); fx.smoke(A, 1, 2, 0.4);
      if (f.wall && f.t > 0.12) { A.set(f.at.x, 1.2, f.at.z); fx.chunks(A, 8, 0.3, 'wall', 6); fx.sparks(A, 16, 2, 8); jolt(0.8); sound.play('boom', { vol: 0.7, rate: 1.2 }); stun(f, 2); } return 0.72; } },
    spray: { wind: 0.6, begin() {}, hit() {}, act: (f, dt, to) => { brake(f, dt); if (f.t > f.did * 0.1) { f.did++; f.face += wrap(to - f.face) * 0.2; for (const s of [-0.16, 0.16]) shoot(f, f.face + s + Math.sin(f.did * 0.9) * 0.35, 8, 1.3, 1.5); sound.play('shot', { rate: 0.8 }); } return 1.1; } },
    ring: { wind: 0.6, begin() {}, hit() {}, act: (f, dt) => { brake(f, dt); if (f.t > f.did * 0.3 && f.did < 3) { f.did++; for (let i = 0; i < 14; i++) shoot(f, (i / 14) * TAU + f.did * 0.22, 6, 1.1, 1.4); sound.play('shot', { rate: 0.6 }); } return 0.9; } },
    // bombs that come down where the hero is going
    bombs: { wind: 0.5, begin() {}, hit() {}, act: (f, dt) => { brake(f, dt); const n = f.rage ? 8 : 5; if (f.did < n && f.t > f.did * 0.17) { f.did++; const s = f.did % 2 ? 1 : -1, first = f.did === 1 ? 0 : 1.7; A.set(f.at.x + Math.cos(f.face) * s, 2.6, f.at.z - Math.sin(f.face) * s); fx.smoke(A, 4, 1.6, 0.35); fx.sparks(A, 4, 2, 5); sound.play('shot', { rate: 0.45 }); bomb(H.at.x + H.v.x * 0.4 + rand(-first, first), H.at.z + H.v.z * 0.4 + rand(-first, first), 1.7, 13, 0.95); } return n * 0.17 + 0.25; } },
    // a wave runs out over the ground: only a dash or a jump gets through it
    stomp: { wind: 0.85, begin: (f) => { f.warn = fx.warn({ c: A.set(f.at.x, 0.05, f.at.z), r1: 2.4, life: f.wind, ramp: 'lamp', follow: f.at }); }, hit: (f) => { land(f.at.x, f.at.z, 2.2, 16); quake(f.at.x, f.at.z, 10, 8.5, 13); }, act: () => 0.5 },
    // ---- the Reaver: quick, two blades, made to be parried
    cut: { wind: 0.52, ...swing(3.5, 1.15, 13, 13) }, quick: { wind: 0.36, ...swing(3.5, 1.15, 13, 13) },
    cross: { wind: 0.66, ...swing(4.1, 1.7, 20, 15) },
    lunge: { wind: 0.5, parry: true, begin: (f, to) => { f.warn = fx.lane({ c: A.set(f.at.x, 0.05, f.at.z), q: yaw(to), r0: 0.7, r1: 8.6, life: f.wind, ramp: 'neon' }); }, hit: (f) => { sound.play('thrust', { rate: 0.8 }); fx.lance({ c: A.set(f.at.x, 1.2, f.at.z), q: yaw(f.aim), r0: 0.6, a0: -1.5, r1: 3.6, life: 0.36, ramp: 'neon', follow: f.at }); }, act: (f, dt) => { if (f.t < 0.3) go(f, 27); else brake(f, dt, 14); if (!f.did && f.t < 0.34 && away(f) < f.k.r + 0.75) f.did = wound(20, f.at.x, f.at.z, { by: f }) ? 1 : 0; if (f.state === 'act') plough(f); return 0.46; } },
    waves: { wind: 0.5, track: true, begin() {}, hit(f) { f.arm = 1; }, act: (f, dt, to) => { brake(f, dt); if (f.did < 3 && f.t > f.did * 0.3) { f.did++; f.arm = -f.arm; f.aim = to; f.face = to; for (const s of f.rage ? [-0.42, 0, 0.42] : [0]) crescent(f, to + s, 11.5, 14); sound.play('whirl', { rate: 1.3, vol: 0.8 }); } return 0.95; } },
    // up out of sight; the mark follows the hero, then stands still for a moment
    leap: { wind: 0.4, begin() {}, hit(f) { (f.mark ||= V()).copy(f.at); sound.play('rise', { rate: 0.7 }); A.set(f.at.x, 0.2, f.at.z); fx.smoke(A, 10, 4, 0.5); f.warn = fx.warn({ c: f.mark, r1: 2.4, life: 1.3, ramp: 'lamp', follow: f.mark }); }, act: (f, dt) => {
      const t = f.t; f.v.set(0, 0, 0); if (t < 0.62) { f.mark.x = lerp(f.mark.x, H.at.x, near(dt, 7)); f.mark.z = lerp(f.mark.z, H.at.z, near(dt, 7)); push(f.mark, f.k.r); } if (t < 0.25) f.y = 10 * smooth(0, 0.25, t); else { f.at.x = f.mark.x; f.at.z = f.mark.z; f.y = 10 * (1 - smooth(1.16, 1.3, t)); }
      if (t > 1.3 && !f.did) { f.did = 1; f.y = 0; f.vy = 0; f.warn = null; land(f.at.x, f.at.z, 2.4, 26); } return 1.75; } },
  };
  // which blows follow; near or far, before and after half of the health is gone
  const PLAN = {
    warden: [{ near: [['slam'], ['charge'], ['slam'], ['spray']], far: [['charge'], ['bombs'], ['spray']] }, { near: [['stomp'], ['slam', 'slam'], ['charge', 'charge'], ['ring']], far: [['charge', 'charge'], ['bombs'], ['ring'], ['stomp']] }],
    reaver: [{ near: [['cut', 'quick', 'cross'], ['cut', 'cross'], ['lunge'], ['cross']], far: [['lunge'], ['waves'], ['lunge', 'cut']] }, { near: [['cut', 'quick', 'quick', 'cross'], ['leap'], ['lunge', 'lunge'], ['cross', 'cross']], far: [['lunge', 'lunge', 'lunge'], ['waves'], ['leap'], ['lunge', 'cross']] }],
  };
  function begin(f, to) { const m = T[(f.mode = f.chain.shift())], first = f.state !== 'act'; f.state = 'wind'; f.t = 0; f.did = 0; f.aim = to; f.glint = false; f.wind = m.wind * (f.rage ? 0.85 : 1) * (first ? 1 : 0.8); sound.play('charge', { vol: 0.6, rate: rand(0.95, 1.1) * (0.7 / f.wind) ** 0.5 }); m.begin(f, to); }
  return { T, begin, choose(f, d, to) { const p = PLAN[f.kind][f.rage ? 1 : 0], l = d < f.k.range + 0.4 ? p.near : p.far, key = l === p.near ? 'blowN' : 'blowF'; f[key] = (f[key] || 0) + 1; f.chain = [...l[f[key] % l.length]]; begin(f, to); } };
}
