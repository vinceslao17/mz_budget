import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { ConfigurationPage } from './page-models/configuration-page';

// MZ Budget: YNAB-style phone screens (UX-SPEC §11).
test.describe('MZ mobile', () => {
  let page: Page;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    await page.addInitScript(() => {
      window.localStorage.setItem('mz-e2e', 'true');
    });
    await page.goto('/');
    await new ConfigurationPage(page).createTestFile();
    await page.setViewportSize({ width: 360, height: 800 });
  });

  test.afterEach(async () => {
    await page?.close();
  });

  const tab = (name: string) =>
    page.getByTestId('mz-tab-bar').getByRole('link', { name });

  test('home, plan and the Assign button', async () => {
    await tab('Home').click();
    await expect(page.getByTestId('mz-home')).toBeVisible();
    await page.screenshot({ path: 'test-results/mz-home.png' });

    await page.getByRole('button', { name: 'Assign', exact: true }).click();
    await expect(
      page.getByRole('dialog', { name: 'Assign money' }),
    ).toBeVisible();
    await page.screenshot({ path: 'test-results/mz-assign.png' });
    await page.getByRole('button', { name: 'Close' }).click();

    const row = page.getByTestId('mz-mobile-category').first();
    await row.click();
    const input = page.getByRole('textbox', { name: 'Assigned' });
    await input.fill('12,34');
    await page.screenshot({ path: 'test-results/mz-category.png' });
    await page.getByRole('button', { name: 'Done' }).click();
    await row.click();
    await expect(input).toHaveValue(/12/);
    await page.getByRole('button', { name: 'Close' }).click();
    await page.screenshot({ path: 'test-results/mz-plan.png' });
  });

  test('swiping reviews transactions', async () => {
    await tab('Spending').click();
    await expect(
      page.getByRole('button', { name: /transactions to review/ }),
    ).toBeVisible();
    await expect(page.getByText('Kroger').first()).toBeVisible();
    await page.screenshot({ path: 'test-results/mz-spending.png' });
    await page.getByRole('button', { name: /transactions to review/ }).click();

    const card = page.getByTestId('mz-review-card');
    const left = page.getByText(/^\d+ left$/);
    await expect(card).toBeVisible();
    await page.screenshot({ path: 'test-results/mz-review.png' });
    const before = Number.parseInt(await left.innerText(), 10);

    const box = await card.boundingBox();
    if (!box) throw new Error('no card');
    const x = box.x + box.width / 2;
    const y = box.y + 40;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 180, y, { steps: 8 });
    await page.mouse.up();
    await expect(left).toHaveText(`${before - 1} left`);

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(left).toHaveText(`${before} left`);

    // The category can be changed on the card before approving.
    await card.getByRole('button').first().click();
    await page.getByTestId('Food-category-item').click();
    await expect(card).toContainText('Food');
    await page.getByRole('button', { name: 'Approve', exact: true }).click();
    await expect(left).toHaveText(`${before - 1} left`);
  });
});
