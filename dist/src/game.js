import { ENEMY_SCORE, STARTING_LIVES, WIN_SCORE, gameOutcome, intersects, nextLives, nextScore } from "./rules.js";

const canvas = document.querySelector("#gameCanvas");
const context = canvas.getContext("2d");
const startButton = document.querySelector("#startButton");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlayTitle");
const overlayCopy = document.querySelector("#overlayCopy");
const scoreNode = document.querySelector("#score");
const livesNode = document.querySelector("#lives");
const statusNode = document.querySelector("#statusText");

const TANK_SIZE = 38;
const directions = {
  ArrowUp: { x: 0, y: -1, angle: 0 },
  ArrowRight: { x: 1, y: 0, angle: Math.PI / 2 },
  ArrowDown: { x: 0, y: 1, angle: Math.PI },
  ArrowLeft: { x: -1, y: 0, angle: -Math.PI / 2 }
};
const keys = new Set();
let state = createState();
let previousTime = performance.now();
let animationFrame = 0;

function createState() {
  return {
    phase: "ready",
    score: 0,
    lives: STARTING_LIVES,
    player: { x: 460, y: 510, width: TANK_SIZE, height: TANK_SIZE, speed: 230, direction: "ArrowUp", cooldown: 0, invulnerable: 0 },
    enemies: [],
    bullets: [],
    enemySpawnTimer: 0,
    elapsed: 0
  };
}

function spawnEnemy(index = state.enemies.length) {
  const columns = [95, 270, 445, 620, 795];
  state.enemies.push({
    x: columns[index % columns.length],
    y: 52 + (index % 2) * 58,
    width: TANK_SIZE,
    height: TANK_SIZE,
    speed: 55 + (index % 3) * 12,
    direction: index % 2 ? "ArrowRight" : "ArrowDown",
    changeTimer: 0.7 + index * 0.19,
    shotTimer: 0.9 + index * 0.27
  });
}

function startGame() {
  state = createState();
  state.phase = "playing";
  for (let index = 0; index < 3; index += 1) spawnEnemy(index);
  overlay.classList.add("hidden");
  startButton.textContent = "重新开始";
  statusNode.textContent = "交战中";
  updateHud();
}

function shoot(owner, tank) {
  const vector = directions[tank.direction];
  const speed = owner === "player" ? 470 : 250;
  state.bullets.push({
    x: tank.x + tank.width / 2 - 4 + vector.x * 24,
    y: tank.y + tank.height / 2 - 4 + vector.y * 24,
    width: 8,
    height: 8,
    vx: vector.x * speed,
    vy: vector.y * speed,
    owner
  });
}

function updatePlayer(delta) {
  const player = state.player;
  for (const key of keys) {
    const vector = directions[key];
    if (!vector) continue;
    player.direction = key;
    player.x += vector.x * player.speed * delta;
    player.y += vector.y * player.speed * delta;
    break;
  }
  player.x = Math.max(18, Math.min(canvas.width - player.width - 18, player.x));
  player.y = Math.max(18, Math.min(canvas.height - player.height - 18, player.y));
  player.cooldown = Math.max(0, player.cooldown - delta);
  player.invulnerable = Math.max(0, player.invulnerable - delta);
}

function updateEnemies(delta) {
  for (const enemy of state.enemies) {
    enemy.changeTimer -= delta;
    enemy.shotTimer -= delta;
    if (enemy.changeTimer <= 0) {
      const choices = Object.keys(directions);
      enemy.direction = choices[Math.floor(Math.random() * choices.length)];
      enemy.changeTimer = 0.7 + Math.random() * 1.2;
    }
    const vector = directions[enemy.direction];
    enemy.x += vector.x * enemy.speed * delta;
    enemy.y += vector.y * enemy.speed * delta;
    if (enemy.x < 20 || enemy.x > canvas.width - enemy.width - 20 || enemy.y < 20 || enemy.y > canvas.height * 0.64) {
      enemy.x = Math.max(20, Math.min(canvas.width - enemy.width - 20, enemy.x));
      enemy.y = Math.max(20, Math.min(canvas.height * 0.64, enemy.y));
      enemy.direction = "ArrowDown";
    }
    if (enemy.shotTimer <= 0) {
      shoot("enemy", enemy);
      enemy.shotTimer = 1.2 + Math.random() * 1.8;
    }
    if (state.player.invulnerable <= 0 && intersects(enemy, state.player)) damagePlayer();
  }
  state.enemySpawnTimer -= delta;
  if (state.enemySpawnTimer <= 0 && state.enemies.length < 3) {
    spawnEnemy(Math.floor(state.elapsed * 10));
    state.enemySpawnTimer = 1.1;
  }
}

function updateBullets(delta) {
  for (const bullet of state.bullets) {
    bullet.x += bullet.vx * delta;
    bullet.y += bullet.vy * delta;
  }
  for (const bullet of state.bullets) {
    if (bullet.owner === "player") {
      const hitIndex = state.enemies.findIndex((enemy) => intersects(bullet, enemy));
      if (hitIndex >= 0) {
        state.enemies.splice(hitIndex, 1);
        bullet.dead = true;
        state.score = nextScore(state.score);
        state.enemySpawnTimer = 0.65;
      }
    } else if (state.player.invulnerable <= 0 && intersects(bullet, state.player)) {
      bullet.dead = true;
      damagePlayer();
    }
  }
  state.bullets = state.bullets.filter((bullet) => !bullet.dead && bullet.x > -10 && bullet.x < canvas.width + 10 && bullet.y > -10 && bullet.y < canvas.height + 10);
}

function damagePlayer() {
  state.lives = nextLives(state.lives);
  state.player.x = 460;
  state.player.y = 510;
  state.player.invulnerable = 1.5;
}

function update(delta) {
  if (state.phase !== "playing") return;
  state.elapsed += delta;
  updatePlayer(delta);
  updateEnemies(delta);
  updateBullets(delta);
  updateHud();
  const outcome = gameOutcome(state.score, state.lives);
  if (outcome !== "playing") finishGame(outcome);
}

function finishGame(outcome) {
  state.phase = outcome;
  overlayTitle.textContent = outcome === "won" ? "任务完成" : "防线失守";
  overlayCopy.textContent = outcome === "won" ? `你已达到 ${WIN_SCORE} 分，敌军封锁线被突破。` : `最终得分 ${state.score}，整备后重新投入战斗。`;
  overlay.classList.remove("hidden");
  statusNode.textContent = outcome === "won" ? "胜利" : "失败";
  startButton.textContent = "重新开始";
}

function updateHud() {
  scoreNode.textContent = String(state.score).padStart(3, "0");
  livesNode.textContent = String(state.lives);
}

function drawGrid() {
  context.fillStyle = "#0c120c";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(217, 194, 138, 0.08)";
  context.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 48) {
    context.beginPath(); context.moveTo(x, 0); context.lineTo(x, canvas.height); context.stroke();
  }
  for (let y = 0; y < canvas.height; y += 48) {
    context.beginPath(); context.moveTo(0, y); context.lineTo(canvas.width, y); context.stroke();
  }
  context.fillStyle = "rgba(132, 76, 45, 0.32)";
  for (let index = 0; index < 12; index += 1) {
    const x = 45 + (index * 193) % 850;
    const y = 90 + (index * 97) % 390;
    context.fillRect(x, y, 64, 22);
  }
}

function drawTank(tank, color, accent) {
  const vector = directions[tank.direction];
  context.save();
  context.translate(tank.x + tank.width / 2, tank.y + tank.height / 2);
  context.rotate(vector.angle);
  context.fillStyle = color;
  context.fillRect(-18, -19, 36, 38);
  context.fillStyle = "#080b07";
  context.fillRect(-21, -18, 7, 36);
  context.fillRect(14, -18, 7, 36);
  context.fillStyle = accent;
  context.fillRect(-10, -10, 20, 20);
  context.fillRect(-3, -28, 6, 24);
  context.restore();
}

function draw() {
  drawGrid();
  for (const enemy of state.enemies) drawTank(enemy, "#8e3b2f", "#d77855");
  if (state.player.invulnerable <= 0 || Math.floor(state.player.invulnerable * 10) % 2 === 0) drawTank(state.player, "#73884c", "#c7d17b");
  for (const bullet of state.bullets) {
    context.fillStyle = bullet.owner === "player" ? "#ffe29a" : "#ef765d";
    context.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
  }
  context.strokeStyle = "#857751";
  context.lineWidth = 4;
  context.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
}

function frame(time) {
  const delta = Math.min((time - previousTime) / 1000, 0.04);
  previousTime = time;
  update(delta);
  draw();
  animationFrame = requestAnimationFrame(frame);
}

window.addEventListener("keydown", (event) => {
  if (directions[event.code] || event.code === "Space") event.preventDefault();
  if (directions[event.code]) keys.add(event.code);
  if (event.code === "Space" && state.phase === "playing" && state.player.cooldown <= 0) {
    shoot("player", state.player);
    state.player.cooldown = 0.28;
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.code));
window.addEventListener("blur", () => keys.clear());
startButton.addEventListener("click", startGame);

draw();
animationFrame = requestAnimationFrame(frame);
window.addEventListener("pagehide", () => cancelAnimationFrame(animationFrame), { once: true });

export { createState };
