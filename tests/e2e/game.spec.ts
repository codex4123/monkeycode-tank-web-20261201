import { expect, test } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4173';

test.describe('《坦克大战》冻结验收标准 E2E', () => {
  for (let round = 1; round <= 3; round += 1) {
    test(`第 ${round} 轮：加载 -> 开始 -> 移动与射击`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error') {
          errors.push(`console.error: ${message.text()}`);
        }
      });

      const response = await page.goto(BASE_URL, { waitUntil: 'load' });
      expect(response?.status()).toBe(200);

      const canvas = page.locator('#game-canvas');
      await expect(canvas).toBeVisible({ timeout: 10_000 });

      const startButton = page.getByRole('button', { name: '开始游戏' });
      await expect(startButton).toBeVisible();
      await startButton.click();

      await page.waitForFunction(
        () => (window as unknown as { __gameState?: { status: string } }).__gameState?.status === 'playing',
        undefined,
        { timeout: 3_000 },
      );

      const stateAfterStart = await page.evaluate(
        () => (window as unknown as { __gameState: { enemies: unknown[]; score: number; lives: number } }).__gameState,
      );
      expect(stateAfterStart.enemies.length).toBeGreaterThan(0);
      expect(stateAfterStart.score).toBe(0);
      expect(stateAfterStart.lives).toBe(3);

      const playerBefore = await page.evaluate(
        () => (window as unknown as { __gameState: { player: { x: number; y: number } } }).__gameState.player,
      );

      await page.keyboard.down('ArrowLeft');
      await page.waitForTimeout(250);
      await page.keyboard.up('ArrowLeft');

      const playerAfter = await page.evaluate(
        () => (window as unknown as { __gameState: { player: { x: number; y: number } } }).__gameState.player,
      );
      expect(playerAfter.x).not.toBe(playerBefore.x);

      await page.keyboard.press('Space');
      await page.waitForTimeout(80);
      const bulletSampleA = await page.evaluate(
        () =>
          (window as unknown as { __gameState: { bullets: Array<{ x: number; y: number }> } }).__gameState
            .bullets[0],
      );
      expect(bulletSampleA).toBeTruthy();

      await page.waitForTimeout(150);
      const bulletSampleB = await page.evaluate(
        () =>
          (window as unknown as { __gameState: { bullets: Array<{ x: number; y: number }> } }).__gameState
            .bullets[0],
      );
      expect(bulletSampleB).toBeTruthy();
      expect(bulletSampleB.x !== bulletSampleA.x || bulletSampleB.y !== bulletSampleA.y).toBe(true);

      const uiOverlay = page.locator('#overlay');
      await expect(uiOverlay).toContainText('playing');
      await expect(uiOverlay).toContainText('得分');
      await expect(uiOverlay).toContainText('生命');

      expect(errors).toEqual([]);
    });
  }
});
