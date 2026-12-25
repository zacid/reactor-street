// A machine plays whole games as fast as it can, without drawing. Says how far it came, how long the waves took, and whether anything went wrong. node tools/play.mjs [games] [skill 0..1]
import { launch, URL } from './browser.mjs';
const [games = 6, skill = 0.6] = process.argv.slice(2).map(Number), b = await launch(['--mute-audio']), p = await b.newPage({ viewport: { width: 900, height: 600 } }), err = []; p.on('pageerror', (e) => err.push(String(e.stack || e)));
await p.goto(URL); await p.waitForFunction(() => window.__game, null, { timeout: 60000 }); await p.click('.t .go'); await p.waitForTimeout(300);
const out = await p.evaluate(async ([games, skill]) => {
  const { game, S, H, fx } = __game, res = []; __game.stop(); const eye = H.at.clone();
  for (let n = 0; n < games; n++) {
    game.start(); const waves = []; let t = 0, was = 0, since = 0, bad = '', dodge = 0, stuck = 0, hits = 0, hp = 100, used = {}; const input = { x: 0, z: 0, aim: 0, hit: null, dash: false, held: false };
    while (t < 1500) {
      const dt = 1 / 60; t += dt; Object.assign(input, { x: 0, z: 0, hit: null, dash: false, held: false });
      if (S.mode === 'gift') { const l = [...document.querySelectorAll('.picks button')]; l[(Math.random() * l.length) | 0].click(); continue; } if (S.mode === 'won' || S.mode === 'dead') break;
      let best = null, bd = 99, close = 0, danger = null; for (const f of game.foes) { if (f.dead || f.state === 'fall') continue; const d = Math.hypot(f.at.x - H.at.x, f.at.z - H.at.z); if (d < bd) { bd = d; best = f; } if (d < 4.5) close++; if (f.state === 'wind' && f.t > f.wind * 0.55 && d < f.k.range + 1.5) danger = f; } let orb = null; if (H.hp < 60) for (const o of game.orbs) orb = o;
      if (best) { const dx = best.at.x - H.at.x, dz = best.at.z - H.at.z; input.aim = Math.atan2(dx, dz); if (bd > 1.8) { input.x = dx / bd; input.z = dz / bd; } if (bd < 2.6) input.hit = Math.random() < 0.1 ? 'heavy' : 'light'; if (H.charge >= 1 && (close > 3 || (best.k.heavy && bd < 4))) input.hit = 'special'; dodge -= dt; if (danger && dodge < 0) { dodge = 0.5; if (Math.random() < skill) { const a = Math.atan2(H.at.x - danger.at.x, H.at.z - danger.at.z) + (Math.random() < 0.5 ? 1.2 : -1.2); input.x = Math.sin(a); input.z = Math.cos(a); input.dash = true; } } else if (orb && !close) { input.x = orb.x - H.at.x; input.z = orb.z - H.at.z; } }
      if (H.act) used[H.act.name] = 1; game.step(dt * S.slow, input); if (S.slowT > 0) { S.slowT -= dt; if (S.slowT <= 0) S.slow = 1; } fx.draw(dt, t, eye); game.show(t); since += dt; if (H.hp < hp) hits++; hp = H.hp; if (S.wave !== was) { if (was) waves.push(Math.round(since)); was = S.wave; since = 0; }
      if (![H.at.x, H.at.z, H.hp, S.score, H.sq.x, H.sp.x].every(Number.isFinite)) { bad = 'not a number: hero'; break; } for (const f of game.foes) { if (!Number.isFinite(f.at.x + f.at.z + f.y + f.hp)) bad = `not a number: ${f.kind}`; if (Math.abs(f.at.x) > 20.5 || Math.abs(f.at.z) > 12.5) bad = `${f.kind} outside`; } if (since > 150) { bad = `wave ${S.wave} never ends: ${game.foes.map((f) => `${f.kind} ${f.state} ${f.at.x.toFixed(1)},${f.at.z.toFixed(1)}`)}`; break; } if (bad) break;
    }
    res.push(`${S.mode.padEnd(5)} wave ${String(S.wave).padStart(2)}  ${Math.round(t)} s  score ${S.score}  kills ${S.kills}  combo ${S.best}  hits taken ${hits}  waves ${waves.join(' ')}  ${Object.keys(used).join(' ')} ${bad}`); await new Promise((r) => setTimeout(r));
  } return res;
}, [games, skill]); console.log(out.join('\n')); console.log([...new Set(err)].slice(0, 4).join('\n').slice(0, 2000) || 'no errors'); await b.close();
