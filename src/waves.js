// What comes, wave by wave, and what one may choose in between.
export const LAST = 10;
const BOSS = ['reaver', 'warden'];
const PLAN = [{ trooper: 8 }, { trooper: 9, hound: 5 }, { trooper: 12, gunner: 5 }, { hound: 14, gunner: 5, trooper: 7 }, { warden: 1, trooper: 10, hound: 4 }, { brute: 3, trooper: 14, gunner: 5 }, { hound: 18, gunner: 9, trooper: 9 }, { brute: 5, gunner: 9, hound: 14 }, { trooper: 22, hound: 14, gunner: 9, brute: 3 }, { reaver: 1, hound: 12, gunner: 6, trooper: 12 }];
export function wave(n) {
  const p = PLAN[n - 1] || { trooper: 12 + n, hound: 8 + n, gunner: 5 + (n >> 1), brute: Math.min(6, n >> 2), warden: n % 5 ? 0 : 1, reaver: n % 5 ? 0 : 1 }, list = [];
  for (const [k, c] of Object.entries(p)) for (let i = 0; i < c; i++) list.push(k); for (let i = list.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
  list.sort((a, b) => BOSS.includes(b) - BOSS.includes(a)); return { list, crowd: Math.min(28, 8 + n * 2), pace: Math.max(0.12, 0.42 - n * 0.03), tough: 1 + (n - 1) * 0.15 + Math.max(0, n - LAST) * 0.12, boss: BOSS.find((b) => p[b]) || '' };
}
export const GIFTS = [
  { id: 'edge', name: 'Sharp edge', text: '+20% sword damage', get: (h) => { h.power *= 1.2; } },
  { id: 'long', name: 'Long blade', text: '+15% reach', max: 3, get: (h) => { h.reach *= 1.15; } },
  { id: 'hands', name: 'Quick hands', text: 'Swing 12% faster', max: 4, get: (h) => { h.haste *= 1.12; } },
  { id: 'boots', name: 'Light boots', text: 'Run 10% faster', max: 3, get: (h) => { h.speed *= 1.1; } },
  { id: 'heart', name: 'Strong heart', text: '+25 max health, heal 50', get: (h) => { h.max += 25; h.hp = Math.min(h.max, h.hp + 50); } },
  { id: 'leech', name: 'Mako blood', text: 'Each kill heals 2', max: 3, get: (h) => { h.leech += 2; } },
  { id: 'well', name: 'Mako well', text: 'Special charges 35% faster', max: 3, get: (h) => { h.well *= 1.35; } },
  { id: 'cell', name: 'Extra cell', text: 'Hold one more special', max: 2, get: (h) => { h.cells++; h.charge = h.cells; } },
  { id: 'step', name: 'Double step', text: 'One more dash', max: 2, get: (h) => { h.steps++; } },
  { id: 'wave', name: 'Blade beam', text: 'The third swing throws a wave', max: 1, get: (h) => { h.beam = true; } },
  { id: 'storm', name: 'Fire storm', text: 'Explosions are 40% bigger', max: 2, get: (h) => { h.blast *= 1.4; } },
];
