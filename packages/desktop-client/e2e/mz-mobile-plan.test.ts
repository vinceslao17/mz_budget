import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { ConfigurationPage } from './page-models/configuration-page';

const PHONE = { width: 360, height: 800 };

// MZ Budget: the phone Plan, laid out like YNAB's.
test.describe('MZ mobile Plan', () => {
  let page: Page;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    await page.addInitScript(() => {
      window.localStorage.setItem('mz-e2e', 'true');
    });
    await page.goto('/');
    // A new budget has the euro formats; the account gives money to assign.
    await new ConfigurationPage(page).startFresh();
    // Not Navigation.createAccount: its getByLabel('Name') also matches the
    // "Rename budget" button of the MZ sidebar.
    await page.getByRole('button', { name: 'Add account' }).click();
    await page.getByRole('textbox', { name: 'Name:' }).fill('Bank');
    await page.getByRole('textbox', { name: 'Balance' }).fill('2468,13');
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await page.setViewportSize(PHONE);
    // The new account's page has no tab bar.
    await page.getByRole('button', { name: 'Back' }).click();
    await page
      .getByTestId('mz-tab-bar')
      .getByRole('link', { name: 'Plan' })
      .click();
  });

  test.afterEach(async () => {
    await page?.close();
  });

  const row = (name: string) =>
    page.getByTestId('mz-mobile-category').filter({ hasText: name }).first();
  const pill = () => page.getByTestId('mz-ready-to-assign');
  const dialog = (name: string) => page.getByRole('dialog', { name });

  async function screenshot(name: string) {
    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => window.Actual.setTheme(value), theme);
      await expect(page.locator('[data-theme]').first()).toHaveAttribute(
        'data-theme',
        theme,
      );
      await page.screenshot({ path: `test-results/${name}-${theme}.png` });
    }
  }

  async function assign(category: string, amount: string) {
    await row(category).click();
    await page.getByRole('textbox', { name: 'Assigned' }).fill(amount);
    await page.getByRole('button', { name: 'Done' }).click();
  }

  async function setMonthlyTarget(category: string, amount: string) {
    await row(category).click();
    await page.getByRole('button', { name: 'Create Target' }).click();
    await page.getByRole('button', { name: 'Monthly' }).click();
    await page.locator('#mz-target-amount').fill(amount);
    await page.getByRole('button', { name: 'Save Target' }).click();
    await page.getByRole('button', { name: 'Close' }).click();
  }

  test('header, pill, rows and targets', async () => {
    await expect(page.getByTestId('mz-month')).toHaveText(/^\w{3} \d{4}$/);
    await expect(pill()).toContainText(/€\W*2\.468,13/);
    await expect(pill()).toContainText('Ready to Assign');
    await expect(page.getByTestId('mz-assign-card')).toContainText(
      'Start Assigning',
    );
    await expect(page.getByText('Available to Spend').first()).toBeVisible();
    // No target: no bar and no text.
    await expect(row('General').getByTestId('mz-progress')).toHaveCount(0);

    await setMonthlyTarget('Food', '100');
    await expect(row('Food')).toContainText(
      /€\W*100,00 more needed by the \d+(st|nd|rd|th)/,
    );
    await setMonthlyTarget('Bills', '40');
    await assign('Bills', '40');
    await expect(row('Bills')).toContainText('Funded');
    await setMonthlyTarget('General', '60');
    await assign('General', '21,00');

    for (const target of [
      page.getByRole('button', { name: 'Choose month' }),
      page.getByRole('button', { name: 'Edit plan' }),
      page.getByRole('button', { name: 'Start Assigning' }),
    ]) {
      expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    await screenshot('mz-plan');

    await assign('Savings', '3000');
    await expect(pill()).toContainText('Assigned more than you have');
    await expect(pill()).toContainText(/−\W*€/);
    await screenshot('mz-plan-over');
    await page.getByRole('button', { name: 'Fix This' }).click();
    await expect(dialog('Fix This')).toBeVisible();
  });

  test('sheets: breakdown, assigning, month, filter and menu', async () => {
    await pill().click();
    await expect(dialog('Ready to Assign')).toContainText('Inflow');
    await page.getByRole('button', { name: 'Close' }).click();

    await setMonthlyTarget('Food', '100');
    await page.getByRole('button', { name: 'Start Assigning' }).click();
    await expect(dialog('Assign money')).toContainText('Underfunded');
    await screenshot('mz-assign-sheet');
    await page.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('button', { name: 'Focused views' }).click();
    for (const view of [
      /^All/,
      /^Underfunded/,
      /^Overfunded/,
      /^Money Available/,
      /^Overspent/,
      /^Snoozed/,
    ]) {
      await expect(
        dialog('Focused views').getByRole('button', { name: view }),
      ).toBeVisible();
    }
    await screenshot('mz-filter');
    await page.getByRole('button', { name: /^Underfunded/ }).click();
    await expect(page.getByTestId('mz-mobile-category')).toHaveCount(1);
    await page
      .getByRole('button', { name: 'Filtered view · Show all' })
      .click();

    const month = page.getByTestId('mz-month');
    const before = await month.innerText();
    await page.getByRole('button', { name: 'Choose month' }).click();
    await screenshot('mz-month-picker');
    // The tests run with the clock at January 2017.
    await dialog('Choose month').getByText('Feb 2017', { exact: true }).click();
    await expect(month).toHaveText('Feb 2017');
    expect(before).toBe('Jan 2017');

    await page.getByRole('button', { name: 'More actions' }).click();
    await expect(page.getByText('Edit notes')).toBeVisible();
    await expect(page.getByText("Copy last month's budget")).toBeVisible();
    await screenshot('mz-menu');
  });

  test('edit mode adds, renames, reorders and hides', async () => {
    await page.getByRole('button', { name: 'Edit plan' }).click();
    await page
      .getByRole('button', { name: /Add category to Usual Expenses/ })
      .click();
    await page
      .getByRole('textbox', { name: 'New category name' })
      .fill('Coffee');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Rename Coffee' }).click();
    await page
      .getByRole('textbox', { name: 'New name for Coffee' })
      .fill('☕ Coffee');
    await page.keyboard.press('Enter');

    const names = () =>
      page
        .getByTestId('mz-edit-row')
        .getByRole('button', { name: /^Rename / })
        .allInnerTexts();
    await expect.poll(names).toContain('☕ Coffee');
    const before = (await names()).indexOf('☕ Coffee');
    await page.getByRole('button', { name: 'Move ☕ Coffee down' }).click();
    await expect
      .poll(async () => (await names()).indexOf('☕ Coffee'))
      .toBe(before + 1);
    await page.getByRole('button', { name: 'Move ☕ Coffee up' }).click();
    await expect
      .poll(async () => (await names()).indexOf('☕ Coffee'))
      .toBe(before);
    await screenshot('mz-edit');

    await page.getByRole('button', { name: 'Hide ☕ Coffee' }).click();
    await expect(
      page.getByRole('button', { name: 'Show ☕ Coffee' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(row('Coffee')).toHaveCount(0);
  });

  test('Home shows how many imported transactions wait', async () => {
    await expect(page.getByTestId('mz-home-badge')).toHaveCount(0);

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByText('Bank', { exact: true }).first().click();
    const fileChooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    await (
      await fileChooser
    ).setFiles({
      name: 'bank.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'Date,Payee,Amount\n2026-01-02,Bar,-2.50\n2026-01-03,Shop,-12.00\n',
      ),
    });
    await page.getByRole('button', { name: /Import \d+ transactions/ }).click();
    await expect(page.locator('[data-unapproved]')).toHaveCount(2);

    await page.setViewportSize(PHONE);
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByTestId('mz-home-badge')).toHaveText('2');
    await page
      .getByTestId('mz-tab-bar')
      .getByRole('link', { name: 'Plan' })
      .click();
    await expect(pill()).toBeVisible();
    await screenshot('mz-badge');
  });
});
