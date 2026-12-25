// From tones to pixel art for a whole scene. The view is flat (orthographic) and moves by whole art pixels only, so nothing that stands still ever flickers; what is left over moves the finished picture by whole screen pixels.
import * as THREE from 'three/webgpu';
import { Fn, If, abs, clamp, dot, exp, float, floor, fract, max, min, mix, mod, mrt, mx_noise_float, normalView, output, pass, rtt, sin, smoothstep, step, texture, uniform, uniformArray, uv, vec2, vec3, vec4 } from 'three/tsl';
import { FOE, HERO, ID, LAMPS, RAMPS, SIGNS, STEAM, TANKS, VENTS } from './look.js';

export function createPost(renderer, scene, camera) {
  const rows = Object.values(RAMPS), R = 32, data = new Uint8Array(8 * R * 4); rows.forEach((r, j) => { for (let i = 0; i < 8; i++) data.set([...(i < 7 ? r[i] : r[0].map((v) => v * 0.45)), 255], (j * 8 + i) * 4); }); // the eighth is the outline
  const ramps = new THREE.DataTexture(data, 8, R); ramps.colorSpace = THREE.SRGBColorSpace; ramps.needsUpdate = true;
  const spots = (l) => uniformArray(l.map(() => new THREE.Vector4(-999, -999, 1, 0)), 'vec4');
  const U = { size: uniform(new THREE.Vector2(1, 1)), off: uniform(new THREE.Vector2()), own: uniform(new THREE.Vector2()), grid: uniform(new THREE.Vector2()), unit: uniform(0.03), time: uniform(0), lamp: spots(LAMPS), vent: spots(VENTS), tank: spots(TANKS), sign: spots(SIGNS), burst: spots([0, 0]), hurt: uniform(0), white: uniform(0) }; // off: what the view stands beside the grid, in art pixels; own: the same for the character, who has a grid of its own; grid: where the view is, in whole art pixels; hurt: red from the rim; white: a flash of the whole picture; burst: the two passing lights, mako and fire; the spots: place on the picture, how many art pixels a unit has, strength
  const view = pass(scene, camera, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); view.setMRT(mrt({ output, normal: vec4(normalView, 1) }));
  const T = view.getTextureNode('output'), Nn = view.getTextureNode('normal'), D = view.getTextureNode('depth'), dist = (o) => D.sample(o).r.mul(camera.far - camera.near);
  const colour = (id, i) => texture(ramps, vec2(i.add(0.5).div(8), floor(id).add(0.5).div(R))).rgb;
  const drawn = Fn(() => {
    const at = uv(), px = vec2(1).div(U.size), g = floor(at.mul(U.size)).toVar(), here = T.sample(at).toVar(), c = vec3(0).toVar(), figure = float(0).toVar(), spotOn = g.add(U.grid).toVar(); // spotOn: this art pixel, counted on the world and not on the window
    const cellOf = mod(spotOn, 4).toVar(), a = mod(cellOf.x, 2), b = mod(cellOf.y, 2), a2 = floor(cellOf.x.div(2)), b2 = floor(cellOf.y.div(2)), bayer = abs(a.sub(b)).mul(2).add(b).mul(4).add(abs(a2.sub(b2)).mul(2)).add(b2).add(0.5).div(16).sub(0.5).toVar();
    If(here.a.greaterThan(0.5), () => {
      const n = Nn.sample(at).xyz.toVar(), z = dist(at).toVar(), part = floor(here.b).toVar(), v = here.r.toVar(), behind = float(0).toVar(), edge = float(0).toVar(), ring = float(0).toVar(), mine = float(0).toVar(), hero = step(HERO, part), mist = step(STEAM, part).mul(hero.oneMinus()).toVar(), far = U.unit.mul(3.4).add(0.06);
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const o = at.add(vec2(x, y).mul(px)), q = T.sample(o).toVar(), m = Nn.sample(o).xyz, dz = z.sub(dist(o)).toVar(), other = floor(q.b).toVar(), on = step(0.5, q.a).mul(step(STEAM, other).mul(step(other, HERO - 0.5)).oneMinus()).toVar(), differs = step(0.5, abs(other.sub(part)));
        behind.assign(max(behind, on.mul(max(step(far, dz), differs.mul(step(0.03, dz)))))); const line = on.mul(step(HERO, other)).mul(hero.oneMinus()).mul(step(0, dz)).toVar(); ring.assign(max(ring, line)); mine.assign(max(mine, line.mul(step(other, FOE - 0.5))));
        edge.assign(max(edge, on.mul(step(dot(n, m), 0.86)).mul(step(abs(dz), far)).mul(step(0.05, n.y.sub(m.y).add(n.x.sub(m.x).mul(0.5))))));
      }
      const solid = mist.oneMinus(); v.subAssign(behind.mul(0.15).mul(solid)); v.addAssign(edge.mul(behind.oneMinus()).mul(0.12).mul(solid)); v.addAssign(bayer.mul(0.055).mul(hero.oneMinus()));
      const i = clamp(floor(v.mul(7)), 0, 6).toVar(), green = floor(fract(here.g).div(0.9).add(bayer.mul(0.12)).mul(5)).div(5).max(0), warm = floor(fract(here.b).add(bayer.mul(0.1)).mul(5)).div(5).max(0);
      c.assign(colour(here.g, i)); c.assign(mix(c, colour(float(ID.mako), i), green.mul(0.75))); c.assign(mix(c, colour(float(ID.lamp), i).mul(0.85), warm.mul(0.42)));
      c.assign(mix(c, vec3(0.0015, 0.002, 0.004), ring.mul(solid))); figure.assign(max(hero.mul(step(part, FOE - 0.5)), mine.mul(solid)));
    }).Else(() => { // beyond the street: haze over a drop, and towers far off
      const p = g.add(floor(U.grid.mul(0.35))).toVar(), haze = mx_noise_float(vec3(p.mul(0.011), U.time.mul(0.03))).add(mx_noise_float(vec3(p.mul(0.027), U.time.mul(0.05))).mul(0.5)).toVar(), col = floor(p.x.div(17)), h = fract(sin(col.mul(12.9)).mul(4375.5)), inTower = step(h.mul(110).sub(40), p.y.add(U.size.y.mul(0.4))).mul(step(0.35, h));
      const q = mod(p, vec2(17, 7)), light = step(0.86, fract(sin(dot(floor(p.div(vec2(4, 7))), vec2(12.9, 78.2))).mul(4375.5))).mul(step(mod(p.x, 4), 1.5)).mul(step(q.y, 1.5)).mul(inTower);
      const k = floor(haze.add(bayer.mul(0.3)).mul(3).add(2)).div(5).clamp(0, 1); c.assign(mix(vec3(0.0022, 0.0045, 0.0062), vec3(0.005, 0.0135, 0.0135), k)); c.assign(mix(c, c.mul(0.5), inTower)); c.addAssign(vec3(0.05, 0.075, 0.04).mul(light));
    });
    // light in the air, in whole steps: the cone under the lamp, the breath over the vent, the glass of the tank, the sign
    const steps = (x, n) => floor(x.mul(n).add(bayer.mul(0.9)).add(0.5)).div(n).max(0), to = (s) => g.add(0.5).sub(s.xy).div(s.z);
    const glow = vec3(0).toVar(), mako = vec3(0.1, 0.9, 0.42), each = (u, n, f) => { for (let i = 0; i < n; i++) { const s = u.element(i); f(to(s).toVar(), s.w); } };
    each(U.lamp, LAMPS.length, (l, k) => { const wide = l.y.mul(0.62).add(0.16), cone = smoothstep(wide, wide.mul(0.35), abs(l.x)).mul(step(0, l.y)).mul(smoothstep(4.4, 0, l.y)), halo = exp(dot(l, l).mul(-1.7)); glow.addAssign(vec3(1, 0.6, 0.22).mul(steps(cone.mul(0.42).add(halo.mul(0.9)), 7)).mul(0.13).mul(k)); });
    each(U.vent, VENTS.length, (v, k) => { const plume = exp(v.x.mul(v.x).mul(-0.5)).mul(smoothstep(-3, 0.2, v.y)).mul(smoothstep(1.3, 0.2, v.y)).mul(sin(v.y.mul(3).add(U.time.mul(2))).mul(0.12).add(0.85)); glow.addAssign(mako.mul(steps(plume.mul(0.7), 7)).mul(0.11).mul(k)); });
    each(U.tank, TANKS.length, (v, k) => glow.addAssign(mako.mul(steps(exp(dot(v, v).mul(-0.32)).mul(0.8), 7)).mul(0.085).mul(k)));
    each(U.sign, SIGNS.length, (v, k) => { const s = v.mul(vec2(0.62, 1)).toVar(); glow.addAssign(vec3(1, 0.12, 0.5).mul(steps(exp(dot(s, s).mul(-1.1)).mul(0.8), 7)).mul(0.075).mul(k)); });
    [mako, vec3(1, 0.5, 0.16)].forEach((hue, i) => { const s = U.burst.element(i), v = to(s).toVar(); glow.addAssign(hue.mul(steps(exp(dot(v, v).mul(-0.55)), 6)).mul(0.34).mul(s.w)); });
    c.addAssign(glow);
    const e = at.sub(0.5).toVar(); const rimOf = smoothstep(0.42, 0.78, dot(e, e).mul(2).sqrt()).toVar(); return vec4(c.mul(rimOf.mul(0.45).oneMinus()).add(vec3(0.17, 0.006, 0.016).mul(steps(rimOf.mul(U.hurt), 5))).add(vec3(0.7, 1, 0.85).mul(U.white)), figure);
  });
  const near = { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, front = rtt(drawn(), 4, 4, near);
  // The character is moved by its own rest and lies above the street. Where only the street's rest would show a bit of it, the street beside it is taken.
  const read = (o) => front.sample(floor(uv().mul(U.size).sub(o)).add(0.5).div(U.size)).toVar();
  const pipeline = new THREE.RenderPipeline(renderer, Fn(() => { const a = read(U.own), b = read(U.off); return vec4(mix(b.rgb, a.rgb, max(step(0.5, a.a), step(0.5, b.a))), 1); })());
  return { U, render() { pipeline.render(); }, size(w, h, fine) { U.size.value.set(w, h); view.setResolutionScale(1 / fine + 1e-6); front.setSize(w, h); } };
}
