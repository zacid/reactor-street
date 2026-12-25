import { SOUNDS, TRACKS, track } from './synth.js';
for (const [name, fn] of Object.entries(SOUNDS)) { const a = fn(); postMessage({ kind: 'sound', name, data: [a] }, [a.buffer]); }
for (const name of TRACKS) { const d = track(name); postMessage({ kind: 'track', name, data: d }, d.map((a) => a.buffer)); }
postMessage({ kind: 'done' });
