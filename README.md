# Reactor Street

A fast sword fight in pixel art. Three.js (WebGPU), no picture or sound files: everything is made in code.

Play: https://zacid.github.io/reactor-street/ (needs a browser with WebGPU). Every push to `main` deploys it again.

    npm ci --ignore-scripts
    npm run dev        # http://localhost:5240
    npm run build      # finished game in dist/

| To change | File |
|---|---|
| Sword moves: speed, damage, reach | `src/moves.js` |
| What the bosses do, and when | `src/bosses.js` |
| Waves and upgrades | `src/waves.js` |
| Foes: health, speed, harm (`KINDS`), and all rules | `src/game.js` |
| Hero body / foe bodies | `src/hero.js`, `src/foes.js` |
| The street | `src/world.js`, lamps and tanks in `src/look.js` |
| Colours, light / outlines, glow | `src/look.js`, `src/post.js` |
| Sounds and music / their volume | `src/synth.js`, `src/sound.js` |
| Menus and bars | `src/ui.js`, `src/style.css` |

Tests (the dev server must run): `node tools/flow.mjs` menus and keys, `node tools/play.mjs 6 0.6` a bot plays 6 games, `node tools/speed.mjs` frame times in a crowd, `node tools/hitch.mjs` long frames, `node tools/look.mjs` and `node tools/bosses.mjs` pictures, `node tools/rules.mjs` the rules of parry and bosses, `node tools/listen.mjs` sound levels.

To parry, click when a foe flashes, just before the hit. Pink marks can be parried, orange ones cannot.
