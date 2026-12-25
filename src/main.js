// Reactor Street: a fast sword fight, drawn as pixel art. Here: the picture, the camera, keys and mouse, and what follows what.
import './style.css';
import * as THREE from 'three/webgpu';
import { AREA, EYE, LAMPS, MOON, SIGNS, TANKS, VENTS, createLook } from './look.js';
import { V, clamp, lerp, near, smooth } from './math.js';
import { createPost } from './post.js';
import { buildStreet } from './world.js';
import { createHero } from './hero.js';
import { createBodies } from './foes.js';
import { DEEP, RIGHT, UP, createFx } from './fx.js';
import { createGame } from './game.js';
import { createSound } from './sound.js';
import { createUi } from './ui.js';

const VIEW = 11.4, CLOSE = 4, ROWS = 380, still = matchMedia('(prefers-reduced-motion: reduce)').matches; // units in the height of the window, in the game and on the title; about how many art pixels are in the height of the window
const renderer = new THREE.WebGPURenderer({ antialias: false, alpha: false, forceWebGL: new URLSearchParams(location.search).has('webgl') }), cv = renderer.domElement; cv.className = 'view'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Reactor Street, a sword fighting game');
renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setClearColor(0x000000, 0); document.body.append(cv);
const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90), below = new THREE.Group(); below.scale.y = -1; below.position.y = -0.03; scene.add(below);
const moon = new THREE.DirectionalLight('#fff', 1), lamp = new THREE.SpotLight('#fff', 1, 12, 1.05), SPAN = 15; moon.castShadow = lamp.castShadow = true;
moon.shadow.mapSize.set(1536, 1536); Object.assign(moon.shadow.camera, { left: -SPAN, right: SPAN, top: SPAN * 0.8, bottom: -SPAN * 0.8, near: 1, far: 60 }); moon.shadow.bias = -0.001; moon.shadow.normalBias = 0.035; lamp.shadow.mapSize.set(768, 768); Object.assign(lamp.shadow.camera, { near: 0.4, far: 14 }); lamp.shadow.bias = -0.002; lamp.shadow.normalBias = 0.03; scene.add(moon, moon.target, lamp, lamp.target);
const look = createLook(moon, lamp), street = buildStreet(look), bodies = createBodies(scene, below, look), hero = createHero(look), fx = createFx(scene, look, bodies), sound = createSound(), ui = createUi(sound); scene.add(street.all, hero.all, hero.twin);
const game = createGame({ solids: street.solids, bodies, fx, hero, look, sound, say }), { S, H } = game;

// ---- keys and mouse
const keys = new Set(), input = { x: 0, z: 0, aim: null, hit: null, dash: false, held: false }, mouse = { x: innerWidth / 2, y: innerHeight / 2, down: false }, WAY = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };
const name = (e) => (e.code?.startsWith('Key') ? e.code.slice(3).toLowerCase() : e.key.toLowerCase()); let record = sound.get('record', 0);
const drop = () => { keys.clear(); mouse.down = false; }, pause = (p) => { if (p && S.mode === 'play') { S.mode = 'pause'; ui.mode('pause'); drop(); sound.pause(true); } else if (!p && S.mode === 'pause') { S.mode = 'play'; ui.mode('play'); sound.pause(false); } };
const begin = () => { if (!ready) return; sound.wake(); sound.pause(false); game.start(); ui.mode('play'); drop(); clearInputs(); }, clearInputs = () => { input.hit = null; input.dash = false; };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey) return; const k = name(e); if (k === 'm' && !e.repeat) { sound.toggle('music'); return; } if (k === 'n' && !e.repeat) { sound.toggle('sound'); return; }
  if (S.mode === 'gift' && '123'.includes(k)) return ui.pick(+k - 1); if (S.mode === 'title' || S.mode === 'dead' || S.mode === 'won') { if ((k === 'enter' || k === 'r') && !e.repeat && document.activeElement?.tagName !== 'BUTTON' && (S.mode !== 'dead' || S.said)) { e.preventDefault(); begin(); } return; } if (k === 'escape' || k === 'p') return e.repeat ? 0 : pause(S.mode === 'play'); if (S.mode !== 'play') return;
  if (WAY[k]) { e.preventDefault(); keys.add(k); } if (k === ' ') { e.preventDefault(); if (!e.repeat) input.hit = 'special'; } if (k === 'shift' && !e.repeat) input.dash = true; if (k === 'alt') e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(name(e))); addEventListener('blur', () => pause(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); }); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }); cv.addEventListener('pointerdown', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; if (S.mode !== 'play') return; if (e.button === 0) { input.hit = 'light'; mouse.down = true; } else if (e.button === 2) input.hit = 'heavy'; }); addEventListener('pointerup', (e) => { if (e.button === 0) mouse.down = false; });

// ---- what the game says
function say(what, o = {}) {
  if (what === 'wave') ui.call(o.boss || `Wave ${o.n}`, o.last ? 'The last wave' : o.boss ? 'Pink: parry it. Orange: get away.' : o.n === 1 ? 'Beat them all' : o.n === 2 ? 'Click when a foe flashes to parry' : 'Here they come', !!o.boss); if (what === 'rage') ui.call('Overload', `${o.name} breaks its limits`, true); if (what === 'clear') ui.call('Clear', 'Well fought');
  if (what === 'gift') { ui.mode('gift'); ui.picks(o.offer, (g) => { game.choose(g); ui.mode('play'); drop(); clearInputs(); }); }
  if (what === 'dead' || what === 'won') { if (S.score > record) { record = S.score; sound.set('record', record); } ui.facts(S, record); if (what === 'dead') ui.said(); else ui.mode('won'); } if (what === 'dead') ui.mode('dead said');
}
ui.on('.t .go', begin); ui.on('.p .go', () => pause(false)); ui.on('.p .no', begin); ui.on('.d .go', begin); ui.on('.w .no', begin); ui.on('.w .go', () => game.endless()); ui.mode('title');

// ---- picture
let post = null, w = 1, h = 1, fine = 1, unit = 0.03, view = CLOSE, last = 0, time = 0, ready = false, lit = 1, litK = 1, bot = null, quality = 0; const eye = V(), C = V(), pose = { q: H.sq, p: H.sp }, SM = { r: V(), u: V() };
function resize() {
  const dpr = devicePixelRatio || 1, W = Math.max(1, Math.round(innerWidth * dpr)), HH = Math.max(1, Math.round(innerHeight * dpr)); fine = Math.max(1, Math.round(Math.min(HH, W * 1.2) / ROWS) + quality); w = Math.ceil(W / fine); h = Math.ceil(HH / fine); renderer.setPixelRatio(1); renderer.setSize(w * fine, h * fine, false); cv.style.width = `${(w * fine) / dpr}px`; cv.style.height = `${(h * fine) / dpr}px`; post.size(w, h, fine); ui.size(w, h, cv.style.width, cv.style.height);
}
SM.u.set(0, 1, 0).addScaledVector(MOON, -MOON.y).normalize(); SM.r.crossVectors(SM.u, MOON).normalize();
function follow(dt, real) {
  const title = S.mode === 'title', goal = title ? CLOSE : innerWidth < innerHeight ? VIEW * 1.25 : VIEW; view = lerp(view, goal, near(real, 3.2)); if (Math.abs(view - goal) < 0.004) view = goal; unit = view / h; const half = (w * unit) / 2;
  C.copy(H.at).addScaledVector(H.v, 0.12); C.y = title ? 1.35 : 1.1; if (title) C.addScaledVector(RIGHT, -half * 0.42); else { const mx = (mouse.x / innerWidth - 0.5) * 2, my = (mouse.y / innerHeight - 0.5) * 2; if (!bot) C.addScaledVector(RIGHT, mx * 1.5).addScaledVector(DEEP, my * 1.5); const x = clamp(C.x, AREA.x0 + 5, AREA.x1 - 5), z = clamp(C.z, AREA.z0 + 5, AREA.z1 - 4.5); C.x = x; C.z = z; }
  if (!ready || eye.lengthSq() === 0) eye.copy(C); else eye.lerp(C, near(real, title ? 3 : 7));
}
const at = (x, y, z) => [(x * RIGHT.x + z * RIGHT.z) / unit - post.U.grid.value.x + w / 2 + post.U.off.value.x, h / 2 - ((x * UP.x + y * UP.y + z * UP.z) / unit + post.U.grid.value.y) + post.U.off.value.y];
function draw(dt, real) {
  follow(dt, real); const shake = still ? 0 : S.shake ** 1.5 * 0.34, r = eye.dot(RIGHT) / unit + (Math.sin(time * 83) * shake) / unit, u = eye.dot(UP) / unit + (Math.sin(time * 71 + 2) * shake) / unit, gr = Math.round(r), gu = Math.round(u), whole = (v) => Math.round(v * fine) / fine;
  Object.assign(camera, { left: (-w / 2) * unit, right: (w / 2) * unit, top: (h / 2) * unit, bottom: (-h / 2) * unit }); camera.updateProjectionMatrix(); camera.position.copy(RIGHT).multiplyScalar(gr * unit).addScaledVector(UP, gu * unit).addScaledVector(EYE, eye.dot(EYE) + 42); camera.up.copy(UP); camera.lookAt(C.copy(camera.position).sub(EYE)); camera.updateMatrixWorld(); post.U.unit.value = unit; post.U.off.value.set(whole(gr - r), whole(u - gu)); post.U.grid.value.set(gr, -gu);
  // the moon's shadows go along with the view, in whole steps of their map, so their edges stand still
  const st = (SPAN * 2) / 1536; C.copy(eye).setY(0); const a = Math.round(C.dot(SM.r) / st) * st, b = Math.round(C.dot(SM.u) / st) * st, c = C.dot(MOON); moon.target.position.copy(SM.r).multiplyScalar(a).addScaledVector(SM.u, b).addScaledVector(MOON, c); moon.position.copy(moon.target.position).addScaledVector(MOON, 30);
  // the lamp nearest to the hero casts shadows; when another one is nearer, they fade out here and in again there
  let best = 0, bd = 1e9; LAMPS.forEach((L, i) => { const d = (L.x - H.at.x) ** 2 + (L.z - H.at.z) ** 2; if (d < bd) { bd = d; best = i; } }); litK = clamp(litK + (best === lit ? real : -real) * 5); if (litK === 0) lit = best; look.U.near.value.set(lit, litK); lamp.position.copy(LAMPS[lit]).y -= 0.12; lamp.target.position.set(LAMPS[lit].x, 0, LAMPS[lit].z + 0.01);
  // The hero is drawn at a whole art pixel, and moved by his own rest (see post.js).
  const hx = H.at.dot(RIGHT) / unit, hy = (H.at.dot(UP) + H.y * UP.y) / unit, gx = Math.round(hx), gy = Math.round(hy); hero.all.position.set(H.at.x, H.y, H.at.z).addScaledVector(RIGHT, (gx - hx) * unit).addScaledVector(UP, (gy - hy) * unit); hero.all.rotation.y = H.face + (H.spin || 0); post.U.own.value.set(whole(hx - gx - (r - gr)), whole(gy - hy - (gu - u)));
  hero.pose({ phase: H.phase, go: H.go, t: time, way: H.way, lean: H.lean, dip: H.dip, yaw: H.yaw, held: S.mode !== 'title' && (H.drawn > 0 || S.left > 0), two: H.act ? 1 : 0, down: H.down, look: S.mode === 'title' ? 1 : 0, ...pose }); hero.mirror(); game.show(time);
  const buzz = !still && Math.sin(time * 0.9) > 0.93 && Math.sin(time * 47) > 0.2 ? 0.72 : 1, breath = still ? 1 : 0.92 + Math.sin(time * 1.3) * 0.08, U = look.U; U.time.value = post.U.time.value = time; U.lamp.value = buzz; U.vent.value = breath;
  const spots = (s, list, y, k, o = 0) => list.forEach((p, i) => s.array[i].set((p.x * RIGHT.x + p.z * RIGHT.z + o * (RIGHT.x + RIGHT.z)) / unit - gr + w / 2, h / 2 - ((p.x + o) * UP.x + (p.y + y) * UP.y + (p.z + o) * UP.z) / unit + gu, 1 / unit, k)); spots(post.U.lamp, LAMPS, -0.05, buzz); spots(post.U.vent, VENTS, 0.1, breath); spots(post.U.tank, TANKS, 2.2, breath, 1); spots(post.U.sign, SIGNS, 0.2, 1); [U.mako.value, U.fire.value].forEach((v, i) => { spots({ array: [post.U.burst.array[i]] }, [v], 0, Math.min(1.2, v.w)); });
  post.U.hurt.value = still ? S.hurt * 0.4 : Math.max(S.hurt, H.hp > 0 && H.hp < H.max * 0.3 && S.mode === 'play' ? 0.35 + Math.sin(time * 6) * 0.15 : 0); post.U.white.value = still ? 0 : S.white * 0.35;
  fx.draw(dt, time, eye); post.render(); ui.hud(S, H); ui.over(S, game.foes, dt, at);
}
let mood = ''; const setMood = () => { const m = S.mode === 'title' || S.mode === 'won' ? 'calm' : S.mode === 'dead' ? 'low' : S.mode === 'gift' || !S.left ? 'calm' : S.bossHp > 0 ? 'boss' : S.wave > 1 ? 'hot' : 'fight'; if (m !== mood) { mood = m; sound.mood(m, m === 'calm' ? 0.7 : 0.15); } };
function tick(real) {
  // pictures held still on a hit, slow motion at the end of a wave
  let dt = real; if (S.mode === 'pause' || S.mode === 'gift' || S.mode === 'won') dt = 0; else { if (S.slowT > 0) { S.slowT -= real; if (S.slowT <= 0) S.slow = 1; } dt *= S.slow; if (S.stop > 0) { S.stop -= real; dt *= 0.06; } }
  let x = 0, y = 0; for (const k of keys) if (WAY[k]) { x += WAY[k][0]; y += WAY[k][1]; } input.x = RIGHT.x * x - DEEP.x * y; input.z = RIGHT.z * x - DEEP.z * y; input.held = mouse.down;
  // where the pointer meets the floor
  if (post && ready) { const px = (mouse.x / innerWidth - 0.5) * w * unit + eye.dot(RIGHT), py = (0.5 - mouse.y / innerHeight) * h * unit + eye.dot(UP) - 0.9 * UP.y, q = -py / DEEP.dot(UP) * -1; C.copy(RIGHT).multiplyScalar(px).addScaledVector(DEEP, q); input.aim = Math.atan2(C.x - H.at.x, C.z - H.at.z); }
  if (bot) bot(input, dt); if (dt > 0 && S.mode !== 'title') { game.step(dt, input); clearInputs(); } if (dt > 0) time += dt; const f = Math.exp(-real * 7), g = Math.exp(-dt * 7); S.shake = Math.max(0, S.shake - real * 2.6); S.hurt *= Math.exp(-real * 3.5); S.white *= f; look.U.mako.value.w *= g; look.U.fire.value.w *= g; setMood(); draw(dt, real);
}
// ---- if a computer cannot keep up, the art pixels grow by one step rather than the game getting slow
let slowFor = 0, watch = 0; function guard(ms) { if (S.mode !== 'play') return; watch += ms; slowFor = slowFor * 0.97 + ms * 0.03; if (watch > 4000 && slowFor > 24 && quality < 2) { quality++; watch = 0; slowFor = 16; resize(); } }
function frame(now) { const ms = Math.min(now - (last || now), 250); last = now; guard(ms); tick(Math.min(ms / 1000, 0.045)); }

(async () => {
  await renderer.init(); post = createPost(renderer, scene, camera); resize(); addEventListener('resize', resize); H.face = 0.42; draw(0, 0);
  // Everything that can appear is drawn once now, so that nothing has to be prepared in the middle of a fight.
  const M = new THREE.Matrix4().makeTranslation(H.at.x, 0.5, H.at.z); for (let i = 0; i < 3; i++) { for (const r of Object.values(bodies.rigs)) { r.root.position.copy(H.at); r.commit(0); r.end(); } for (const c of bodies.all) { c.put(M); c.end(); } if (!i) { fx.arc({ c: H.at, time: 0.2, r0: 1, r1: 2 }); fx.sparks(H.at, 4, 1); } fx.draw(0.001, 0, eye); renderer._nodes?.nodeFrame.update(); post.render(); } fx.clear(); draw(0, 0); await renderer.backend.device?.queue.onSubmittedWorkDone(); // the graphics card is through with preparing
  ready = true; renderer.setAnimationLoop(frame); requestAnimationFrame(() => cv.classList.add('ready')); const b = document.querySelector('.t .go'); b.disabled = false; b.textContent = 'Start';
  if (import.meta.env.DEV) { const next = (dt) => { renderer._nodes.nodeFrame.update(); tick(dt); }; window.__game = { S, H, game, fx, sound, renderer, input, bodies, info: () => renderer.info.render, bot: (f) => { bot = f; }, stop: () => renderer.setAnimationLoop(null), go: () => { last = 0; renderer.setAnimationLoop(frame); }, next, view: (v) => { view = v; }, get unit() { return unit; }, quality: () => quality, async gpu(n = 120) { renderer.setAnimationLoop(null); const q = renderer.backend.device?.queue, t = performance.now(); let cpu = 0; for (let i = 0; i < n; i++) { const c = performance.now(); next(1 / 120); cpu += performance.now() - c; if (i % 8 === 7) await q?.onSubmittedWorkDone(); } const all = (performance.now() - t) / n; last = 0; renderer.setAnimationLoop(frame); return { frame: +all.toFixed(2), cpu: +(cpu / n).toFixed(2) }; } }; }
})();
