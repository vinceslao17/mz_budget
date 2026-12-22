import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { ConfigurationPage } from './page-models/configuration-page';

// MZ Budget: the YNAB-style Plan screen (UX-SPEC §5–§8). The app runs MZ
// features only when this test opts in (see src/mz/compat.ts).
test.describe('MZ Plan', () => {
  let page: Page;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    await page.addInitScript(() => {
      window.localStorage.setItem('mz-e2e', 'true');
    });
    await page.goto('/');
    await new ConfigurationPage(page).createTestFile();
    await page.mouse.move(0, 0);
  });

  test.afterEach(async () => {
    await page?.close();
  });

  test('shows the Plan grid with YNAB terms', async () => {
    await expect(page.getByRole('link', { name: 'Plan' })).toBeVisible();
    const grid = page.getByTestId('budget-table');
    for (const column of ['Category', 'Assigned', 'Activity', 'Available']) {
      await expect(
        grid.getByRole('columnheader', { name: column }),
      ).toBeVisible();
    }
    await expect(page.getByTestId('mz-category-row').first()).toBeVisible();
  });

  test('a leading operator adds to Assigned, Enter moves down, undo reverts', async () => {
    const foodButton = page.getByRole('button', {
      name: /^Assigned for Food:/,
    });
    const before = await foodButton.getAttribute('aria-label');

    await foodButton.click();
    const input = page.getByRole('textbox', { name: 'Assigned for Food' });
    await input.fill('+50');
    await input.press('Enter');

    await expect(
      page.getByRole('textbox', { name: 'Assigned for Restaurants' }),
    ).toBeFocused();
    await page.keyboard.press('Escape');

    const amountOf = (label: string | null) =>
      Number((label ?? '').split(': ')[1].replace(/,/g, ''));
    await expect
      .poll(async () => amountOf(await foodButton.getAttribute('aria-label')))
      .toBe(amountOf(before) + 50);

    await page.keyboard.press('ControlOrMeta+z');
    await expect(foodButton).toHaveAttribute('aria-label', before ?? '');
  });

  test('the Overspent view lists only overspent categories', async () => {
    const chip = page.getByRole('button', { name: /^Overspent/ });
    test.skip((await chip.count()) === 0, 'Nothing overspent in this demo');

    await chip.click();
    const pills = page.getByTestId('mz-category-row').getByRole('button', {
      name: /, (Funded|Underfunded|Overspent|Nothing available)$/,
    });
    await expect(pills.first()).toBeVisible();
    for (const label of await pills.evaluateAll(nodes =>
      nodes.map(node => node.getAttribute('aria-label')),
    )) {
      expect(label).toMatch(/, Overspent$/);
    }
    await page.getByRole('button', { name: 'All', exact: true }).click();
  });

  test('covering an overspent category from another category brings it to zero', async () => {
    const overspent = page
      .getByTestId('mz-category-row')
      .filter({ has: page.getByRole('button', { name: /, Overspent$/ }) })
      .first();
    test.skip(
      (await overspent.count()) === 0,
      'Nothing overspent in this demo',
    );
    const name = await overspent.getByTestId('category-name').innerText();
    test.skip(name === 'Savings', 'Savings itself is overspent');

    await overspent.getByRole('button', { name: /, Overspent$/ }).click();
    await expect(page.getByText('Cover overspending')).toBeVisible();
    await page.getByPlaceholder('Choose a category').click();
    // Savings holds plenty in the demo; Actual covers nothing from an empty
    // source (e.g. Ready to Assign at zero).
    await page.keyboard.type('Savings');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'OK' }).click();

    const row = page
      .getByTestId('mz-category-row')
      .filter({ has: page.getByText(name, { exact: true }) });
    await expect(
      row.getByRole('button', { name: /^0\.00, Nothing available$/ }),
    ).toBeVisible();
  });

  test('the Ready to Assign breakdown opens', async () => {
    await page
      .getByRole('button', { name: 'Show the Ready to Assign breakdown' })
      .click();
    await expect(page.getByRole('dialog')).toContainText(/Assigned in /);
  });

  test('a target shows what is needed and Auto-Assign funds it', async () => {
    await page
      .getByTestId('category-name')
      .filter({ hasText: /^Food$/ })
      .click();
    const inspector = page.getByTestId('mz-inspector');
    await inspector.getByRole('button', { name: 'Create Target' }).click();
    await page.locator('#mz-target-amount').fill('100000');
    await inspector.getByRole('button', { name: 'Save Target' }).click();

    const food = page
      .getByTestId('mz-category-row')
      .filter({ has: page.getByText('Food', { exact: true }) });
    await expect(food.getByText(/more needed this month/)).toBeVisible();

    await inspector.getByRole('button', { name: /^Underfunded: \+/ }).click();
    await expect(
      page.getByRole('button', { name: /^Assigned for Food: 100,000\.00$/ }),
    ).toBeVisible();
    await expect(food.getByText('Funded', { exact: true })).toBeVisible();

    await inspector.getByRole('button', { name: 'Snooze this month' }).click();
    await expect(food.getByLabel('Target snoozed this month')).toBeVisible();
  });

  test('Auto-Assign in the Assign button previews, applies and undoes in one step', async () => {
    await expect(
      page.getByTestId('mz-inspector').getByText('Auto-Assign'),
    ).toHaveCount(0);
    const food = page.getByRole('button', { name: /^Assigned for Food:/ });
    const before = await food.getAttribute('aria-label');

    await page
      .getByTestId('budget-summary')
      .getByRole('button', { name: 'Assign', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await expect(
      dialog.getByRole('button', { name: 'Manually' }),
    ).toBeVisible();
    await dialog
      .getByRole('button', { name: /^Reset Assigned Amount:/ })
      .click();
    await dialog.getByRole('button', { name: 'Assign', exact: true }).click();
    await expect(food).toHaveAttribute('aria-label', 'Assigned for Food: 0.00');
    await expect(
      page
        .getByRole('button', {
          name: /^Assigned for Rent:|^Assigned for Mortgage:/,
        })
        .first(),
    ).toHaveAttribute('aria-label', /: 0\.00$/);

    await page.keyboard.press('ControlOrMeta+z');
    await expect(food).toHaveAttribute('aria-label', before ?? '');
  });
});
