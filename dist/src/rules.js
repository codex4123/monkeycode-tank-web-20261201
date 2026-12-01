export const WIN_SCORE = 500;
export const STARTING_LIVES = 3;
export const ENEMY_SCORE = 100;

export function nextScore(score) {
  return score + ENEMY_SCORE;
}

export function nextLives(lives) {
  return Math.max(0, lives - 1);
}

export function gameOutcome(score, lives) {
  if (score >= WIN_SCORE) return "won";
  if (lives <= 0) return "lost";
  return "playing";
}

export function intersects(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
