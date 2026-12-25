// Surfaces of the street. As with the single objects, materials write no colours but a tone (0..1), a ramp and a part number; post.js turns them into pixel art.
// New here: several lights. The share of green light (mako) travels in the fraction of the ramp number, the share of warm light (lamp) in the fraction of the part number, and post.js leans the colour that way.
import * as THREE from 'three/webgpu';
import { Discard, Fn, abs, attribute, clamp, dot, float, floor, fract, length, max, min, mix, mx_noise_float, normalWorld, normalize, positionWorld, screenCoordinate, select, shadow, sin, smoothstep, step, uniform, vec2, vec3 } from 'three/tsl';

const more = (s) => s.split(' ').map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)));
export const RAMPS = {
  steel: more('151a2c 2b3450 4a5876 7486a2 a5b6ca d6e1ea ffffff'), iron: more('0a0d15 151b27 232d3b 36444f 526470 7c919a b4c6c8'), gold: more('2e1520 5e2c25 96522a cc8433 f0b84d ffe08a fff8d6'),
  leather: more('1a090c 34121a 561e22 7c3229 a3533a cc8559 efc497'), mako: more('04261f 0a4a35 12805a 23b877 5fe394 b0fbb8 f3fff0'), sky: more('0a1840 14347a 2160b8 3a97e6 74c8fa b9ecff f6feff'),
  plate: more('080c13 101821 1a2630 283943 3c515a 5b757a 90aaa6'), wall: more('0a0e17 141c28 20303b 304650 47626a 688487 9db5ae'), rust: more('140a10 2a1418 4a2220 73382a a05a38 c98a55 ecc48c'), brick: more('100b14 20151f 35222c 50343a 704c4c 946c62 c09a86'),
  lamp: more('4a1c10 8a3a16 c96a1e f2a032 ffd05c ffeb9c fffbe0'), neon: more('2c0628 5c0d4a 9e1a6c e0368c ff6fae ffb0d2 fff0f8'), hazard: more('17120c 33260f 5e4512 92701a c79c26 ecc944 fff09a'),
  cloth: more('0a0c1a 141930 202a4c 30406c 48608e 6c88ae a4bcd0'), skin: more('3a1a22 6a3230 a05a46 d08a66 efb48c ffd8b4 fff2dc'), hair: more('3a2212 6e4418 a87426 dba63a f7d160 ffec9c fffbe0'), steam: more('0c2a28 164440 2a6a5e 4c9482 7cbca2 b0dcc4 e6fbee'),
};
export const ID = Object.fromEntries(Object.keys(RAMPS).map((k, i) => [k, i]));
export const LAMPS = [[-11.5, -6.6], [-1.5, -6.2], [10.5, -6.6], [-9, 6.2], [2.5, 4.4], [13.5, 5.2]].map(([x, z]) => new THREE.Vector3(x, 4.12, z)); // the bulbs
export const VENTS = [[-6.2, 0.4], [6.4, -1.4], [7.6, 8.2]].map(([x, z]) => new THREE.Vector3(x, 0, z)), VENT_SIZE = [1.3, 0.85];
export const TANKS = [[-17.6, -9.4], [16.6, -9.6]].map(([x, z]) => new THREE.Vector3(x, 0, z)), SIGNS = [[-5.4, 3.35, -11.6], [13, 3.35, -11.6]].map((p) => new THREE.Vector3(...p));
export const STEAM = 95, HERO = 100, FOE = 110; // part numbers from here on: steam is never outlined, the hero (100 to 109) and the foes always
export const AREA = { x0: -20, x1: 20, z0: -12, z1: 12 }; // the platform
const yaw = 0.56, pitch = 0.6; export const EYE = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); // the way to the eye. It never turns
export const MOON = new THREE.Vector3(0.42, 0.8, 0.62).normalize();

export function createLook(moon, lamp) {
  const U = { time: uniform(0), lamp: uniform(1), vent: uniform(1), near: uniform(new THREE.Vector2(0, 1)), self: uniform(new THREE.Vector2()), mako: uniform(new THREE.Vector4()), fire: uniform(new THREE.Vector4()) };
  const tone = attribute('tone', 'vec3'), aux = attribute('aux', 'vec3');
  // where: 'town' what stands on the floor, 'mirror' the same below it, 'rim' what carries the platform
  // where: see above
  const set = (where) => {
  // Below the floor lies the street once more, upside down, and shows in the puddles. It is lit as if it stood above.
  const under = float(where === 'mirror' ? 1 : 0), seen = positionWorld.xz.add(vec2(EYE.x, EYE.z).mul(positionWorld.y.negate().div(EYE.y))), inside = step(AREA.x0, seen.x).mul(step(seen.x, AREA.x1)).mul(step(AREA.z0, seen.y)).mul(step(seen.y, AREA.z1)), P = vec3(positionWorld.x, abs(positionWorld.y), positionWorld.z), N = normalize(normalWorld).mul(vec3(1, under.mul(-2).add(1), 1));
  const moonlit = smoothstep(0.1, 0.9, shadow(moon)), lamplit = smoothstep(0.1, 0.9, shadow(lamp));
  // one light: how strong it is at this place. wrap: how far it reaches round a body
  const from = (at, reach, wrap = 0.25) => { const d = vec3(...at).sub(P).toVar(), l = length(d).toVar(); return max(dot(N, d.div(max(l, 0.01))).add(wrap).div(1 + wrap), 0).mul(smoothstep(reach, 0, l).pow(1.35)); };
  const lights = () => {
    // Every lamp is a cone downwards. Only the one nearest to the hero casts shadows (U.near); the others are far enough away that nobody misses them.
    const warm = float(0).toVar(), green = float(0).toVar();
    LAMPS.forEach((L, i) => { const d = vec3(...L.toArray()).sub(P).toVar(), l = length(d).toVar(), y = d.y.div(max(l, 0.01)); warm.addAssign(max(dot(N, d.div(max(l, 0.01))).add(0.12).div(1.12), 0).mul(smoothstep(0.48, 0.8, y)).mul(smoothstep(10.5, 1.5, l)).mul(select(U.near.x.equal(i), mix(float(1), lamplit, U.near.y), 1))); });
    warm.mulAssign(U.lamp);
    // a vent is a surface, not a point: the nearest place on it shines
    for (const V of VENTS) { const v = vec3(clamp(P.x, V.x - VENT_SIZE[0], V.x + VENT_SIZE[0]), 0.02, clamp(P.z, V.z - VENT_SIZE[1], V.z + VENT_SIZE[1])).sub(P).toVar(), l = length(v).toVar(); green.addAssign(max(dot(N, v.div(max(l, 0.01))).add(0.55).div(1.55), 0).mul(smoothstep(3.7, 0, l).pow(1.5)).mul(U.vent)); }
    for (const T of TANKS) green.addAssign(from([T.x + 1.7, 1.9, T.z + 1.7], 6.6, 0.4).mul(U.vent).mul(0.95));
    // two lights that come and go: blows of mako, and fire. xyz where, w how strong
    for (const [u, to] of [[U.mako, green], [U.fire, warm]]) { const d = u.xyz.sub(P).toVar(), l = length(d).toVar(); to.addAssign(max(dot(N, d.div(max(l, 0.01))).add(0.45).div(1.45), 0).mul(smoothstep(7.5, 0, l).pow(1.4)).mul(u.w)); }
    const sky = max(dot(N, vec3(...MOON.toArray())), 0).mul(moonlit);
    return { warm: min(warm, 1), green: min(green, 1), sky };
  };
  const lit = (l, k = 1) => float(0.155).add(N.y.mul(0.035)).add(N.x.mul(0.03)).add(l.sky.mul(0.2)).add(l.warm.mul(0.52)).add(l.green.mul(0.42)).mul(k);
  const make = (fn) => { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.receivedShadowPositionNode = P; m.colorNode = Fn(() => {
    if (where === 'mirror') Discard(inside.lessThan(0.5)); if (where === 'rim') Discard(inside.greaterThan(0.5)); // the place on the floor through which the eye would see it
    const r = fn(), t = clamp(r.tone.add(r.own ? 0 : tone.y), 0, 1).toVar(), g = clamp(r.green ?? 0, 0, 1), w = clamp(r.warm ?? 0, 0, 1);
    t.assign(mix(t, t.mul(0.62).add(0.13), under)); // water swallows the light and the dark, and shines a little itself
    return vec3(t, floor(r.ramp ?? tone.x).add(g.mul(0.9)).add(0.02), floor(r.part ?? tone.z).add(floor(w.mul(7)).div(8)).add(0.03)); })(); return m; };
  const is = (k) => float(ID[k]), grime = (s) => mx_noise_float(P.mul(vec3(...s)));
  const plain = (extra = () => 0, k = 1) => () => { const l = lights(); return { tone: lit(l, k).add(extra(l)), green: l.green, warm: l.warm }; };
  // where water stands on the floor: above 0 inside
  const water = (p) => mx_noise_float(vec3(p.x.mul(0.42), 4.7, p.y.mul(0.55))).add(mx_noise_float(vec3(p.x.mul(1.7), 9, p.y.mul(1.9))).mul(0.22)).sub(0.36);

  const bodyOf = (mark, k = 1) => { const l = lights(), steel = step(0.25, aux.z).mul(step(aux.z, 0.75)), shine = step(0.75, aux.z); // steel catches more of the sky
    return { tone: mix(lit(l, 1.32 * k).add(0.06 * k).add(steel.mul(0.12 * k)).add(tone.y), tone.y, shine).add(mark.x), green: l.green.mul(shine.oneMinus()).mul(steel.mul(-0.4).add(1)).mul(mark.x.oneMinus().max(0)), warm: l.warm.mul(shine.oneMinus()).mul(steel.mul(-0.4).add(1)).mul(mark.x.oneMinus().max(0)), ramp: select(mark.y.greaterThan(0.5), mark.y, tone.x), own: true }; };
  return {
    // the floor: steel plates two units wide, seams, rivets, tread on some of them, puddles
    floor: make(() => {
      const p = P.xz, top = step(0.5, N.y), wet = water(p).toVar(); const film = wet.sub(0.02).toVar(), wave = mx_noise_float(vec3(p.x.mul(1.1).add(p.y.mul(0.5)), p.y.mul(3.4), U.time.mul(0.22))).toVar(), glint = step(abs(wave.sub(0.26)), 0.035).mul(step(0.06, film)).mul(step(0.1, mx_noise_float(vec3(p.mul(0.9), U.time.mul(0.12).add(7))))).toVar(), pool = step(0, film).mul(top).toVar(); Discard(pool.mul(glint.oneMinus()).greaterThan(0.5)); // through the water one sees what lies below; only thin lines of light stay on it
      const l = lights(), cell = floor(p.div(2)), q = fract(p.div(2)).mul(2).toVar(), h = fract(sin(dot(cell, vec2(12.9, 78.2))).mul(4375.5)).toVar(), rim = min(min(q.x, float(2).sub(q.x)), min(q.y, float(2).sub(q.y))).toVar();
      const seam = step(rim, 0.035), lip = step(rim, 0.075).mul(seam.oneMinus()), corner = vec2(min(q.x, float(2).sub(q.x)), min(q.y, float(2).sub(q.y))), rivet = step(length(corner.sub(0.2)), 0.06);
      const t = fract(vec2(p.x.add(p.y), p.x.sub(p.y)).mul(2.6)), tread = step(abs(t.x.sub(0.5)), 0.12).mul(step(abs(t.y.sub(0.5)), 0.34)).mul(step(0.62, h)).mul(step(0.24, rim));
      const dirt = mx_noise_float(vec3(p.x.mul(1.3), 2, p.y.mul(1.3))), damp = smoothstep(-0.14, 0.02, wet), edge = step(-0.02, wet);
      const v = lit(l).add(h.sub(0.5).mul(0.07)).add(step(0.2, dirt).mul(-0.05)).add(lip.mul(0.07)).add(rivet.mul(0.1)).add(tread.mul(0.08)).sub(seam.mul(0.16)).sub(damp.mul(0.06)).add(edge.mul(0.16));
      return { tone: select(pool.greaterThan(0.5), float(0.5), mix(lit(l, 0.8), v, top)), green: l.green, warm: l.warm, ramp: select(pool.greaterThan(0.5), is('steel'), select(step(0.42, dirt).mul(step(0.6, h)).mul(top).greaterThan(0.5), is('rust'), tone.x)) };
    }),
    // what lies under all water: nothing but a dark sky
    deep: make(() => { const r = fract(length(seen.sub(vec2(VENTS[0].x, VENTS[0].z))).mul(0.8).sub(U.time.mul(0.25))); return { tone: float(0.25).add(step(r, 0.05).mul(0.1)).add(smoothstep(-0.2, 0.5, mx_noise_float(vec3(seen.mul(0.5), U.time.mul(0.05)))).mul(0.14)), ramp: is('steel'), own: true }; }),
    // walls: panels with seams, streaks where water runs down, rust at the lower rim
    panel: make(() => { const l = lights(), s = select(abs(N.x).greaterThan(0.5), P.z, P.x), q = fract(s.div(1.6)).mul(1.6), y = P.y, seam = max(step(min(q, float(1.6).sub(q)), 0.03), step(abs(fract(y.div(1.7)).mul(1.7).sub(0.85)), 0.026)), run = mx_noise_float(vec2(s.mul(4.5), y.mul(0.35))), low = step(y.add(mx_noise_float(vec2(s.mul(2.2), 3)).mul(0.9)), 0.55);
      return { tone: lit(l).add(step(0.22, run).mul(-0.06)).add(step(run, -0.34).mul(0.05)).sub(seam.mul(0.13)), green: l.green, warm: l.warm, ramp: select(low.add(step(0.46, run)).greaterThan(0.5), is('rust'), tone.x) }; }),
    brick: make(() => { const l = lights(), s = select(abs(N.x).greaterThan(0.5), P.z, P.x), row = floor(P.y.div(0.22)), q = fract(s.div(0.52).add(row.mul(0.5))), joint = max(step(q, 0.07), step(fract(P.y.div(0.22)), 0.16)), h = fract(sin(dot(vec2(floor(s.div(0.52).add(row.mul(0.5))), row), vec2(12.9, 78.2))).mul(4375.5));
      return { tone: lit(l).add(h.sub(0.5).mul(0.12)).sub(joint.mul(0.1)), green: l.green, warm: l.warm }; }),
    metal: make(plain(() => step(0.24, grime([2.6, 1.1, 2.6])).mul(-0.05).add(step(0.3, grime([5, 5, 5])).mul(0.04)), 1.12)),
    // aux.x: place along the stripes
    stripes: make(() => { const l = lights(), on = step(fract(aux.x.add(aux.y).mul(1.6)), 0.5); return { tone: lit(l, 1.1).add(on.mul(0.16)).sub(on.oneMinus().mul(0.06)), green: l.green, warm: l.warm, ramp: select(on.greaterThan(0.5), is('hazard'), is('iron')) }; }),
    // what shines by itself: tone is what model gives. aux.z 1: mako that moves, 2: a neon tube that flickers
    glow: make(() => { const swirl = mx_noise_float(vec3(P.x.mul(1.5).add(P.z.mul(1.5)), P.y.mul(1.7).sub(U.time.mul(0.42)), U.time.mul(0.2))), buzz = step(0.965, fract(sin(floor(U.time.mul(11)).mul(12.9)).mul(4375.5))); return { tone: tone.y.add(select(aux.z.equal(1), step(0.08, swirl).mul(0.14).add(step(0.34, swirl).mul(0.14)).add(U.vent.sub(1).mul(0.5)), 0)).sub(select(aux.z.equal(2), buzz.mul(0.4), 0)), own: true }; }),
    // everything that moves: the hero, the foes, crates, bullets. aux.z 1: shines by itself (tone as given); 0.5: polished steel. mark (one for each copy): how white it flashes, and a ramp instead of its own
    body: make(() => bodyOf(U.self)), crowd: make(() => bodyOf(attribute('mark', 'vec2'), 0.8)),
    // light left behind by a blade, and marks on the ground. aux: across (1 the outer rim), age, place along the way; seat: ramp, kind (0 blade, 1 ring, 2 warning on the ground), strength, seed
    arc: make(() => { const s = attribute('seat', 'vec4'), n = mx_noise_float(vec2(aux.z.mul(4).add(s.w), aux.x.mul(15))).toVar(), blade = step(s.y, 0.5), mark = step(1.5, s.y);
      Discard(blade.greaterThan(0.5).and(aux.x.lessThan(aux.y.pow(0.75).mul(0.94).add(n.mul(0.16))).or(aux.y.add(n.mul(0.35)).greaterThan(0.93)))); Discard(s.y.equal(1).and(aux.x.lessThan(aux.y.add(n.mul(0.5)))));
      Discard(mark.greaterThan(0.5).and(aux.x.lessThan(0.9)).and(step(aux.x, aux.y).mul(step(0.5, fract(aux.x.mul(9).sub(U.time.mul(2))))).lessThan(0.5)));
      const swing = float(1.05).sub(aux.y.mul(0.6)).sub(aux.x.oneMinus().mul(0.42)).add(step(0.18, n).mul(0.13)).add(step(0.94, aux.x).mul(0.25));
      return { tone: select(mark.greaterThan(0.5), float(0.5).add(step(0.9, aux.x).mul(0.2)), select(blade.greaterThan(0.5), swing, float(1).sub(aux.y.mul(0.5)).sub(aux.x.oneMinus().mul(0.35)))), ramp: s.x, part: float(STEAM), own: true }; }),
    // puffs of steam and sparks: cards towards the eye. aux: across the card, x and y -1..1, z 0 steam, 1 spark
    puff: (() => { const seat = attribute('seat', 'vec4'), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = Fn(() => { // seat: size, age 0..1, seed, kind (0 steam, -1 smoke, 1 to 4 sparks: mako, fire, neon, sky)
      const p = aux.xy, n = mx_noise_float(vec3(p.x.mul(1.5).add(seat.z), p.y.mul(1.5), seat.y.mul(2).add(seat.z))).toVar(), r = length(p).add(n.mul(0.5)).toVar(), spark = step(0.5, seat.w), kind = floor(seat.w.add(0.5)), hue = select(kind.equal(1), is('mako'), select(kind.equal(2), is('lamp'), select(kind.equal(3), is('neon'), is('sky'))));
      Discard(select(spark.greaterThan(0.5), abs(p.x).add(abs(p.y)).greaterThan(0.9), r.greaterThan(0.72))); const dot2 = floor(screenCoordinate.x).add(floor(screenCoordinate.y)).mod(2); Discard(seat.w.lessThan(-0.5).and(dot2.greaterThan(0.5).or(r.add(seat.y.mul(0.55)).greaterThan(0.8)))); // smoke: every other pixel, and it frays with age
      const near = smoothstep(2.6, 0, positionWorld.y);
      return vec3(select(spark.greaterThan(0.5), float(0.95).sub(seat.y.mul(0.45)), select(seat.w.lessThan(-0.5), float(0.42).sub(seat.y.mul(0.3)).add(step(0.05, p.y.add(n)).mul(0.1)), float(0.2).add(near.mul(0.34)).add(step(0.05, p.y.sub(p.x.mul(0.5)).add(n)).mul(0.13)).sub(seat.y.mul(0.12)))), select(spark.greaterThan(0.5), hue, select(seat.w.lessThan(-0.5), is('iron'), is('steam'))).add(0.02), STEAM + 0.03); })(); return m; })(),
  };
  };
  return { U, ...set('town'), mirror: set('mirror'), rim: set('rim') };
}
