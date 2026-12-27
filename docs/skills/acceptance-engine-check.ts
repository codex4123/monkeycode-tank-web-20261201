// Headless functional acceptance of the deployed game engine.
// Executes the SAME engine module (src/engine/game.ts, identical logic compiled
// into dist/assets/index-*.js) under Node via tsx, exercising gameplay:
// start, move, turn, shoot, hit, score, win. This is a network-constrained
// substitute for a live browser; the stable entry HTTP/SHA verification is done
// separately via curl against publication_entry_uri.

import * as G from '/workspace/src/engine/game.ts';

const results = [];
function check(name, cond, detail) {
  results.push({ name, pass: !!cond, detail });
}

const s = G.createInitialState();
check('initial phase=ready', s.phase === 'ready', `phase=${s.phase}`);
check('initial score=0', s.score === 0, `score=${s.score}`);
check('initial hp=3', s.player.hp === 3, `hp=${s.player.hp}`);
check('5 enemies', s.enemies.length === 5, `enemies=${s.enemies.length}`);

G.start(s);
check('start -> playing', s.phase === 'playing', `phase=${s.phase}`);

const x0 = s.player.pos.x;
G.movePlayer(s, 'left');
const x1 = s.player.pos.x;
check('move left 3px', Math.abs((x0 - x1) - 3) < 1e-6, `x0=${x0} x1=${x1}`);
check('dir=left', s.player.dir === 'left', `dir=${s.player.dir}`);

// aim up and shoot repeatedly to destroy enemies aligned above.
s.player.dir = 'up';
// Move player under each enemy column and fire upward until all destroyed.
const enemyCols = s.enemies.map((e) => e.pos.x + G.TANK_SIZE / 2);
let kills = 0;
for (const colCenter of enemyCols) {
  // set player x so its center aligns with enemy column center
  s.player.pos.x = Math.max(0, Math.min(G.FIELD_WIDTH - G.TANK_SIZE, colCenter - G.TANK_SIZE / 2));
  s.player.pos.y = G.FIELD_HEIGHT - G.TANK_SIZE - 8;
  s.player.dir = 'up';
  const before = s.score;
  G.shoot(s);
  for (let t = 0; t < 200 && s.bullets.length > 0; t++) {
    G.tick(s);
    if (s.score > before) { kills++; break; }
  }
  if (s.phase === 'win') break;
}

check('scoring occurred', s.score >= G.SCORE_PER_KILL, `score=${s.score} kills=${kills}`);
check('score is multiple of 100', s.score % 100 === 0, `score=${s.score}`);

// Force a win to validate outcome path.
s.score = s.targetScore - G.SCORE_PER_KILL;
const lastEnemy = s.enemies[0];
if (lastEnemy) {
  s.player.pos.x = lastEnemy.pos.x;
  s.player.pos.y = lastEnemy.pos.y + 100;
  s.player.dir = 'up';
  G.shoot(s);
  for (let t = 0; t < 300 && s.phase === 'playing'; t++) G.tick(s);
}
check('win when score>=500', s.phase === 'win', `phase=${s.phase} score=${s.score}`);

// Lose path
const s2 = G.createInitialState();
G.start(s2);
s2.player.hp = 1;
s2.bullets.push({ id: 'eb', pos: { x: s2.player.pos.x + 14, y: s2.player.pos.y + 14 }, dir: 'up', owner: 'enemy' });
G.tick(s2);
check('lose when hp<=0', s2.phase === 'lose', `phase=${s2.phase} hp=${s2.player.hp}`);

const passed = results.every((r) => r.pass);
console.log(JSON.stringify({ passed, scoreAchieved: s.score, kills, results }, null, 2));
process.exit(passed ? 0 : 1);
