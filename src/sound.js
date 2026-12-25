// Plays what the worker has computed. Nothing is computed during the game: a sound is one buffer, the music six loops that start together and are only faded.
import { RATE } from './synth.js';
import { clamp } from './math.js';
const MIX = { calm: { pad: 1.1, arp: 1.3, drums: 0, bass: 0, lead: 0, boss: 0 }, fight: { pad: 0.6, arp: 1.1, drums: 0.95, bass: 0.55, lead: 0, boss: 0 }, hot: { pad: 0.5, arp: 1, drums: 1, bass: 0.6, lead: 0.9, boss: 0 }, boss: { pad: 0.4, arp: 0.8, drums: 1, bass: 0.6, lead: 0.85, boss: 0.95 }, low: { pad: 0.7, arp: 0.3, drums: 0, bass: 0, lead: 0, boss: 0 } };
export function createSound() {
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(`reactor-${k}`)) ?? d; } catch { return d; } }, set = (k, v) => { try { localStorage.setItem(`reactor-${k}`, JSON.stringify(v)); } catch { /* private window */ } };
  let ctx = null, out = null, fx = null, music = null, mood = 'calm', going = false; const bank = {}, tracks = {}, gains = {}, last = {}; let live = 0, on = { sound: get('sound', true), music: get('music', true) };
  const worker = new Worker(new URL('./synth.worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { if (data.kind === 'done') { worker.terminate(); S.ready = true; } else { const { kind, name, data: d } = data, b = new AudioBuffer({ numberOfChannels: d.length, length: d[0].length, sampleRate: RATE }); d.forEach((a, i) => b.copyToChannel(a, i)); (kind === 'sound' ? bank : tracks)[name] = b; if (ctx) load(); } };
  const load = () => { if (!going && Object.keys(tracks).length === 6) { going = true; const at = ctx.currentTime + 0.05; for (const [n, b] of Object.entries(tracks)) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(music); s.start(at); gains[n] = g; } S.mood(mood, 0.8); } };
  const S = {
    ready: false, on, state: () => ({ ctx: ctx?.state, sounds: Object.keys(bank).length, tracks: Object.keys(gains).length, mood, live }),
    // only after a click or a key may a page make a sound
    wake() { if (!ctx) { ctx = new AudioContext({ latencyHint: 'interactive' }); const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.004; c.release.value = 0.16; out = ctx.createGain(); out.gain.value = 0.85; fx = ctx.createGain(); music = ctx.createGain(); fx.gain.value = on.sound ? 0.9 : 0; music.gain.value = on.music ? 0.42 : 0; fx.connect(c); music.connect(c); c.connect(out).connect(ctx.destination); load(); } if (ctx.state === 'suspended') ctx.resume(); },
    play(name, { vol = 1, rate = 1 } = {}) { const b = bank[name]; if (!b || !on.sound || live > 26) return; const t = ctx.currentTime; if (t - (last[name] || -1) < 0.035) return; last[name] = t; const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; if (vol !== 1) { const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(fx); } else s.connect(fx); live++; s.onended = () => { live--; s.disconnect(); }; s.start(); },
    mood(m, time = 0.5) { mood = m; if (!going) return; for (const [n, g] of Object.entries(gains)) g.gain.setTargetAtTime(MIX[m][n], ctx.currentTime, time); },
    toggle(k) { on[k] = !on[k]; set(k, on[k]); if (ctx) (k === 'music' ? music : fx).gain.setTargetAtTime(on[k] ? (k === 'music' ? 0.42 : 0.9) : 0, ctx.currentTime, 0.05); return on[k]; },
    pause(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); }, get, set, speed: clamp,
  };
  return S;
}
