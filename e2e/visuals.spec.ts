import { test, expect } from '@playwright/test';
import { GAME_CONFIG } from '../src/core/config';

test.describe('第6轮迭代视觉与动态反馈', () => {
  test('页面标示第6轮迭代并有可辨识实体与操作说明', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#round-badge')).toHaveText(/第 6 轮迭代/);
    await expect(page.locator('#help')).toContainText('移动');
    await expect(page.locator('#help')).toContainText('射击');
    await expect(page.locator('#help')).toContainText('重新开始');
    await expect(page.locator('canvas#game')).toBeVisible();
    await expect(page.locator('.hud')).toContainText('得分');
    await expect(page.locator('.hud')).toContainText('生命');
    await expect(page.locator('.hud')).toContainText('剩余敌方');
    await page.screenshot({ path: 'test-results/main-page.png', fullPage: true });
  });

  test('受击闪烁与爆炸时长满足阈值', async () => {
    expect(GAME_CONFIG.hitFlashMs).toBeGreaterThanOrEqual(100);
    expect(GAME_CONFIG.explosionMs).toBeGreaterThanOrEqual(300);
  });
});
