import { expect, test } from './fixtures';
import { ConfigurationPage } from './page-models/configuration-page';

// MZ Budget: new budgets start with Italian formats and EUR
// (src/mz/budgetDefaults.ts). The demo keeps Actual's US formats.
test('a new budget uses EUR, DD/MM/YYYY and decimal comma', async ({
  browser,
}) => {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    window.localStorage.setItem('mz-e2e', 'true');
  });
  await page.goto('/');
  await new ConfigurationPage(page).startFresh();

  await expect(page.getByTestId('budget-summary')).toContainText(
    'All Money Assigned',
  );
  await page.goto('/settings');
  await expect(page.getByText('DD/MM/YYYY').first()).toBeVisible();
  await expect(page.getByText('1.000,33').first()).toBeVisible();
  await page.close();
});
