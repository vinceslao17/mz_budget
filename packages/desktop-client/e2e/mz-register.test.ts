import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { ConfigurationPage } from './page-models/configuration-page';

// MZ Budget: approval of imported transactions (UX-SPEC §9).
test.describe('MZ register', () => {
  let page: Page;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    await page.addInitScript(() => {
      window.localStorage.setItem('mz-e2e', 'true');
    });
    await page.goto('/');
    await new ConfigurationPage(page).createTestFile();

    // Not Navigation.createAccount: its getByLabel('Name') also matches the
    // "Rename budget" button of the MZ sidebar.
    await page.getByRole('button', { name: 'Add account' }).click();
    await page.getByRole('textbox', { name: 'Name:' }).fill('Revolut test');
    await page.getByRole('textbox', { name: 'Balance' }).fill('100');
    await page.getByRole('button', { name: 'Create', exact: true }).click();

    const chooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    const chooser = await chooserPromise;
    await chooser.setFiles({
      name: 'transactions.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'Date,Payee,Notes,Category,Amount\n2017-01-01,Bakery,,,-5\n2017-01-02,Grocer,,,-7',
      ),
    });
    await page.getByRole('button', { name: /Import \d+ transactions/ }).click();
    await page.mouse.move(0, 0);
  });

  test.afterEach(async () => {
    await page?.close();
  });

  test('imported transactions wait for approval until Approve all', async () => {
    const unapproved = page.locator('[data-unapproved]');
    await expect(unapproved).toHaveCount(2);
    await expect(page.getByText('2 transactions to approve')).toBeVisible();

    await page.getByRole('button', { name: 'Approve all' }).click();

    await expect(unapproved).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Approve all' }),
    ).toBeHidden();
  });

  test('approving a selected row leaves the others waiting', async () => {
    const unapproved = page.locator('[data-unapproved]');
    await expect(unapproved).toHaveCount(2);

    await unapproved.first().getByTestId('select').click();
    await page.getByRole('button', { name: '1 transactions' }).click();
    await page.getByRole('button', { name: 'Approve', exact: true }).click();

    await expect(unapproved).toHaveCount(1);
  });
});
