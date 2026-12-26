import type { send } from '@actual-app/core/platform/client/connection';

let mockedSend: typeof send;
let upgradeMzFormats: (budgetId: string) => Promise<void>;

vi.mock('@actual-app/core/platform/client/connection', () => ({
  send: vi.fn(),
}));
vi.mock('#mz/compat', () => ({ isUpstreamCompat: false }));

function withPrefs(prefs: Record<string, string>) {
  vi.mocked(mockedSend).mockImplementation(async name =>
    name === 'preferences/get' ? (prefs as never) : (undefined as never),
  );
}

const saved = () =>
  Object.fromEntries(
    vi
      .mocked(mockedSend)
      .mock.calls.filter(([name]) => name === 'preferences/save')
      .map(([, args]) => {
        const { id, value } = args as { id: string; value: string };
        return [id, value];
      }),
  );

describe('upgradeMzFormats', () => {
  // The test setup already loaded this module with the real connection.
  beforeAll(async () => {
    vi.resetModules();
    ({ upgradeMzFormats } = await import('./budgetDefaults'));
    ({ send: mockedSend } =
      await import('@actual-app/core/platform/client/connection'));
  });

  beforeEach(() => vi.clearAllMocks());

  it('gives an existing budget the euro formats', async () => {
    withPrefs({});
    await upgradeMzFormats('mine');
    expect(saved()).toMatchObject({
      numberFormat: 'dot-comma',
      defaultCurrencyCode: 'EUR',
      currencySymbolPosition: 'before',
      currencySpaceBetweenAmountAndSymbol: 'false',
      'mz.formats': '1',
    });
  });

  it('leaves another currency alone', async () => {
    withPrefs({ defaultCurrencyCode: 'USD' });
    await upgradeMzFormats('mine');
    expect(saved()).toEqual({ 'mz.formats': '1' });
  });

  it('runs once, and not on the sample budgets', async () => {
    withPrefs({ 'mz.formats': '1' });
    await upgradeMzFormats('mine');
    await upgradeMzFormats('_demo-budget');
    expect(saved()).toEqual({});
  });
});
