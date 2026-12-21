import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import * as db from '#server/db';
import * as sheet from '#server/sheet';

import { getSheetValue, setBudget } from './actions';
import * as budget from './base';
import { setBudgets } from './mz-actions';

describe('setBudgets (MZ Budget)', () => {
  beforeEach(global.emptyDatabase());
  afterEach(global.emptyDatabase());

  async function setupDatabase() {
    await db.insertCategoryGroup({
      id: 'income-group',
      name: 'Income',
      is_income: 1,
    });
    await db.insertCategory({
      id: 'income-cat',
      name: 'Income',
      cat_group: 'income-group',
      is_income: 1,
    });
    await db.insertCategoryGroup({
      id: 'group1',
      name: 'group1',
      is_income: 0,
    });
    await db.insertCategory({
      id: 'cat1',
      name: 'cat1',
      cat_group: 'group1',
      is_income: 0,
    });
    await db.insertCategory({
      id: 'cat2',
      name: 'cat2',
      cat_group: 'group1',
      is_income: 0,
    });
    await sheet.loadSpreadsheet(db);
    await budget.createBudget(['2024-01']);
  }

  it('sets several categories at once, like repeated setBudget calls', async () => {
    await setupDatabase();
    await setBudget({ category: 'cat2', month: '2024-01', amount: 999 });

    await setBudgets({
      month: '2024-01',
      amounts: [
        { category: 'cat1', amount: 5000 },
        { category: 'cat2', amount: 1200 },
      ],
    });
    await sheet.waitOnSpreadsheet();

    expect(await getSheetValue('budget202401', 'budget-cat1')).toBe(5000);
    expect(await getSheetValue('budget202401', 'budget-cat2')).toBe(1200);
  });

  it('ignores an empty list', async () => {
    await setupDatabase();
    await setBudgets({ month: '2024-01', amounts: [] });
    await sheet.waitOnSpreadsheet();
    expect(await getSheetValue('budget202401', 'budget-cat1')).toBe(0);
  });
});
