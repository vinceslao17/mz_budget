import i18next from 'i18next';
import { afterEach, describe, expect, it } from 'vitest';

import {
  applyMzTerms,
  MZ_APP_NAME,
  mzBrandPostProcessor,
  rebrandText,
  setMzTerminology,
} from './brand';

describe('rebrandText', () => {
  it('replaces the product name', () => {
    expect(rebrandText('Welcome to Actual!')).toBe(
      `Welcome to ${MZ_APP_NAME}!`,
    );
    expect(rebrandText("Actual's data directory")).toBe(
      `${MZ_APP_NAME}'s data directory`,
    );
  });

  it('keeps "Actual Budget" so upstream credits stay accurate', () => {
    expect(rebrandText('Based on Actual Budget.')).toBe(
      'Based on Actual Budget.',
    );
  });

  it('leaves the lowercase word and longer words alone', () => {
    expect(rebrandText('the actual amount')).toBe('the actual amount');
    expect(rebrandText('Actually, ActualBudget')).toBe(
      'Actually, ActualBudget',
    );
  });
});

describe('mzBrandPostProcessor', () => {
  it('rebrands missing keys and interpolated values', async () => {
    const i18n = i18next.createInstance();
    await i18n.use(mzBrandPostProcessor).init({
      lng: 'en',
      fallbackLng: false,
      nsSeparator: false,
      keySeparator: false,
      postProcess: ['mzBrand'],
      interpolation: { escapeValue: false },
    });

    expect(i18n.t('Sign in to this Actual instance')).toBe(
      `Sign in to this ${MZ_APP_NAME} instance`,
    );
    expect(i18n.t('Welcome to {{appName}}!', { appName: 'Actual' })).toBe(
      `Welcome to ${MZ_APP_NAME}!`,
    );
  });
});

describe('MZ terminology', () => {
  afterEach(() => setMzTerminology(true));

  it('renames exact YNAB terms', () => {
    expect(applyMzTerms('To Budget')).toBe('Ready to Assign');
    expect(applyMzTerms('Budgeted')).toBe('Assigned');
    expect(applyMzTerms('Reports')).toBe('Reflect');
  });

  it('leaves longer strings that contain a term alone', () => {
    expect(applyMzTerms('Budgeted this month')).toBe('Budgeted this month');
  });

  it('can be switched off', () => {
    setMzTerminology(false);
    expect(applyMzTerms('To Budget')).toBe('To Budget');
  });
});
