// What flashes and flies: trails of blades, rings, warnings on the ground, sparks, steam, chunks. All of it lies in a few buffers of fixed size, so nothing is created during a fight.
import * as THREE from 'three/webgpu';
import { EYE, ID, VENTS, VENT_SIZE } from './look.js';
import { TAU, V, clamp, rand, smooth } from './math.js';

export const RIGHT = V(EYE.z, 0, -EYE.x).normalize(), UP = V().crossVectors(EYE, RIGHT).normalize(), DEEP = V(EYE.x, 0, EYE.z).normalize(); // the axes of the picture in the world; DEEP: along the floor towards the eye
const SLOTS = 40, ROWS = 30, ACROSS = 4, CARDS = 420;
const UPWARD = V(0, 1);
const dyn = (n, k) => new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage);

export function createFx(scene, look, bodies) {
  // ---- arcs, rings, discs, lances
  const per = ROWS * ACROSS, geo = new THREE.BufferGeometry(), pos = dyn(SLOTS * per, 3), aux = dyn(SLOTS * per, 3), seat = dyn(SLOTS * per, 4), idx = [], tris = (ROWS - 1) * (ACROSS - 1) * 6; const nor = new Float32Array(SLOTS * per * 3); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  for (let s = 0; s < SLOTS; s++) for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < ACROSS - 1; i++) { const k = s * per + j * ACROSS + i; idx.push(k, k + ACROSS, k + 1, k + 1, k + ACROSS, k + ACROSS + 1); }
  geo.setAttribute('position', pos); geo.setAttribute('aux', aux); geo.setAttribute('seat', seat); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx); const arcs = new THREE.Mesh(geo, look.arc); arcs.frustumCulled = false; scene.add(arcs);
  const slots = Array.from({ length: SLOTS }, () => ({ on: false, c: V(), q: new THREE.Quaternion(), v: V(), t: 0, kind: 'arc', r0: 1, r1: 2, a0: 0, a1: 1, time: 0.1, lag: 0.1, life: 0.3, ramp: 0, seed: 0, follow: null }));
  const take = () => slots.find((s) => !s.on) || slots.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b)), T = V();
  const spawn = (kind, o) => { const s = take(); s.on = true; s.t = 0; s.kind = kind; s.follow = s.turn = null; s.even = false; s.wide = 0; s.lag = 0.1; s.v.set(0, 0, 0); s.q.identity(); s.seed = rand(0, 50); s.ramp = ID.mako; for (const k in o) if (k === 'c' || k === 'q' || k === 'v') s[k].copy(o[k]); else if (k === 'ramp') s.ramp = ID[o.ramp]; else s[k] = o[k]; return s; };
  const fx = {
    // a blade from angle a0 to a1 in the plane q round c, between the radii r0 and r1
    arc: (o) => spawn('arc', { life: o.time + (o.lag || 0.1) + 0.05, ...o }), ring: (o) => spawn('ring', { life: 0.45, ...o }), warn: (o) => spawn('warn', o), lance: (o) => spawn('lance', { life: 0.24, ...o }), lane: (o) => spawn('lane', o), fan: (o) => spawn('fan', o), glint: (o) => spawn('glint', o),
    clear() { slots.forEach((s) => { s.on = false; }); cards.length = 0; chunks.length = 0; },
  };
  const ease = (u) => smooth(0, 1, clamp(u) ** 0.85);
  function drawArcs(dt) {
    let n = 0;
    for (const s of slots) {
      if (!s.on) continue; s.t += dt; if (s.t > s.life) { s.on = false; continue; } s.c.addScaledVector(s.v, dt); if (s.follow) { s.c.x = s.follow.x; s.c.z = s.follow.z; } if (s.turn) s.q.setFromAxisAngle(UPWARD, s.turn.aim); const u = s.t / s.life, base = n * per; let kind = 1;
      for (let j = 0; j < ROWS; j++) {
        const f = j / (ROWS - 1);
        for (let i = 0; i < ACROSS; i++) {
          const e = i / (ACROSS - 1), k = base + j * ACROSS + i; let a = e, b = u, c = f;
          if (s.kind === 'arc') { kind = 0; const head = ease(s.t / s.time), tail = ease((s.t - s.lag) / s.time), g = head + (tail - head) * f, an = s.a0 + (s.a1 - s.a0) * g, r = s.r0 + (s.r1 - s.r0) * e; T.set(Math.sin(an) * r, 0, Math.cos(an) * r); b = f; c = g * Math.abs(s.a1 - s.a0); }
          else if (s.kind === 'ring') { const w = s.even ? u : 1 - (1 - u) ** 3, an = f * TAU, outer = s.r0 + (s.r1 - s.r0) * w, r = outer - (s.wide || 0.9) * (1 - u * 0.6) * (1 - e); if (s.even) b = 0.15; T.set(Math.sin(an) * Math.max(r, 0), 0, Math.cos(an) * Math.max(r, 0)); c = f * 5; }
          else if (s.kind === 'warn') { kind = 2; const an = f * TAU; T.set(Math.sin(an) * s.r1 * e, 0, Math.cos(an) * s.r1 * e); }
          else if (s.kind === 'fan') { kind = 2; const an = (f * 2 - 1) * s.a0; T.set(Math.sin(an) * s.r1 * e, 0, Math.cos(an) * s.r1 * e); }
          // a star with four points that faces the eye and turns a little
          else if (s.kind === 'glint') { const an = (Math.min(j, 28) / 28) * TAU, r = s.r1 * e * (0.09 + 0.91 * Math.abs(Math.cos(an * 2)) ** 7) * smooth(0, 0.25, u) * smooth(1, 0.35, u), g = an + 0.3 + u * 0.5; a = 1; b = e * 0.5; T.copy(RIGHT).multiplyScalar(Math.cos(g) * r).addScaledVector(UP, Math.sin(g) * r).addScaledVector(EYE, 1.2); }
          else if (s.kind === 'lane') { kind = 2; T.set((f < 0.5 ? -1 : 1) * s.r0 * (Math.abs(f - 0.5) * 2) , 0, e * s.r1); }
          else { const x = e * 2 - 1; T.set(x * s.r0 * (1 - f) * (1 - u * 0.7), 0, s.a0 + (s.r1 - s.a0) * f); a = 1 - Math.abs(x) * 0.8; c = f * 3; }
          T.applyQuaternion(s.q).add(s.c); pos.setXYZ(k, T.x, T.y, T.z); aux.setXYZ(k, a, b, c); seat.setXYZW(k, s.ramp + 0.3, kind, 1, s.seed);
        }
      }
      n++;
    }
    arcs.visible = n > 0; if (n) { geo.setDrawRange(0, n * tris); pos.clearUpdateRanges(); for (const a of [pos, aux, seat]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * per * a.itemSize); a.needsUpdate = true; } }
  }

  // ---- sparks, steam and smoke: cards that face the eye. kind: 0 steam, -1 smoke, 1 to 4 sparks (mako, fire, neon, sky)
  const cg = new THREE.BufferGeometry(), cp = dyn(CARDS * 4, 3), ca = new THREE.BufferAttribute(new Float32Array(CARDS * 12), 3), cs = dyn(CARDS * 4, 4), ci = []; for (let i = 0; i < CARDS; i++) { ca.array.set([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], i * 12); const n = i * 4; ci.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  cg.setAttribute('position', cp); cg.setAttribute('aux', ca); cg.setAttribute('seat', cs); cg.setIndex(ci); const air = new THREE.Mesh(cg, look.puff); air.frustumCulled = false; scene.add(air);
  const cards = [], spare = [];
  const card = (x, y, z, vx, vy, vz, s, life, kind, drag = 1.5, fall = 0) => { if (cards.length >= CARDS) return; const f = spare.pop() || {}; Object.assign(f, { x, y, z, vx, vy, vz, s, life, kind, drag, fall, age: 0, seed: Math.random() * 90 }); cards.push(f); };
  fx.sparks = (p, n, kind, speed = 5, dx = 0, dz = 0) => { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = speed * rand(0.25, 1); card(p.x, p.y, p.z, Math.sin(a) * v + dx * speed * 0.6, rand(0, speed * 0.8), Math.cos(a) * v + dz * speed * 0.6, rand(0.03, 0.09), rand(0.2, 0.6), kind, 2.5, 9); } };
  fx.smoke = (p, n, speed = 2, size = 0.4) => { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(0.2, 1) * speed; card(p.x, p.y, p.z, Math.sin(a) * v, rand(0.2, 1.4), Math.cos(a) * v, size * rand(0.6, 1.2), rand(0.4, 0.9), -1, 3); } };
  fx.wisps = (p, n) => { for (let i = 0; i < n; i++) card(p.x + rand(-0.35, 0.35), p.y + rand(0, 1.3), p.z + rand(-0.35, 0.35), rand(-0.4, 0.4), rand(1, 3), rand(-0.4, 0.4), rand(0.04, 0.09), rand(0.5, 1.1), 1, 0.6); }; // the mako that leaves a beaten foe
  let due = 0, spark = 0; const inView = (p, eye) => Math.abs(p.x - eye.x) + Math.abs(p.z - eye.z) < 22;
  function drawCards(dt, t, eye) {
    due += dt * 6; spark += dt * 6; const vents = VENTS.filter((v) => inView(v, eye)); if (due > 1) { due %= 1; for (const v of vents) card(v.x + rand(-0.8, 0.8) * VENT_SIZE[0], 0.1, v.z + rand(-0.7, 0.7) * VENT_SIZE[1], 0.1, rand(0.55, 0.85), 0, rand(0.18, 0.32), rand(1.6, 2.8), 0, 0); } if (spark > 1) { spark %= 1; for (const v of vents) card(v.x + rand(-1, 1) * VENT_SIZE[0], 0.1, v.z + rand(-1, 1) * VENT_SIZE[1], rand(-0.15, 0.15), rand(0.5, 1.1), rand(-0.15, 0.15), rand(0.03, 0.055), rand(2, 3.5), 1, 0); }
    for (let i = cards.length - 1; i >= 0; i--) { const f = cards[i]; f.age += dt; if (f.age >= f.life) { spare.push(f); cards[i] = cards.at(-1); cards.pop(); continue; } const k = Math.exp(-f.drag * dt); f.vx *= k; f.vz *= k; f.vy = f.vy * (f.fall ? 1 : k) - f.fall * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.y < 0.03) { f.y = 0.03; f.vy *= -0.4; } }
    const P = cp.array, S = cs.array, A = ca.array;
    cards.forEach((f, i) => { const u = f.age / f.life, soft = f.kind <= 0, s = soft ? f.s * (0.5 + 1.1 * u) * smooth(0, 0.12, u) * smooth(1, 0.5, u) : f.s * smooth(1, 0.6, u); for (let k = 0; k < 4; k++) { const n = i * 12 + k * 3, a = A[n] * s, b = A[n + 1] * s; P[n] = f.x + RIGHT.x * a + UP.x * b; P[n + 1] = f.y + UP.y * b; P[n + 2] = f.z + RIGHT.z * a + UP.z * b; const m = i * 16 + k * 4; S[m] = s; S[m + 1] = u; S[m + 2] = f.seed; S[m + 3] = f.kind; } });
    air.visible = cards.length > 0; cg.setDrawRange(0, cards.length * 6); for (const a of [cp, cs]) { a.clearUpdateRanges(); a.addUpdateRange(0, cards.length * 4 * a.itemSize); a.needsUpdate = true; }
  }

  // ---- chunks of what was broken
  const chunks = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V();
  fx.chunks = (p, n, size, hue, speed = 5, dx = 0, dz = 0) => { for (let i = 0; i < n; i++) { if (chunks.length > 105) chunks.shift(); chunks.push({ x: p.x + rand(-0.2, 0.2), y: p.y + rand(-0.2, 0.3), z: p.z + rand(-0.2, 0.2), vx: rand(-1, 1) * speed * 0.7 + dx * speed, vy: rand(0.3, 1) * speed * 0.9, vz: rand(-1, 1) * speed * 0.7 + dz * speed, a: rand(0, 6), b: rand(0, 6), w: rand(-14, 14), s: size * rand(0.5, 1.1), age: 0, life: rand(1.2, 2.4), hue: bodies.hue(hue) }); } };
  function drawChunks(dt) { for (let i = chunks.length - 1; i >= 0; i--) { const c = chunks[i]; c.age += dt; if (c.age > c.life) { chunks[i] = chunks.at(-1); chunks.pop(); continue; } c.vy -= 20 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const floor = c.s * 0.3; if (c.y < floor) { c.y = floor; c.vy *= -0.35; c.vx *= 0.6; c.vz *= 0.6; c.w *= 0.5; } c.a += c.w * dt; c.b += c.w * 0.6 * dt; S.setScalar(c.s * smooth(0, 0.3, c.life - c.age)); bodies.chunk.put(M.compose(T.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.a, c.b, 0)), S), 0, c.hue); } }
  fx.draw = (dt, t, eye) => { drawArcs(dt); drawCards(dt, t, eye); drawChunks(dt); };
  fx.count = () => ({ cards: cards.length, chunks: chunks.length });
  return fx;
}
