import { send } from '@actual-app/core/platform/client/connection';

import { aqlQuery } from '#queries/aqlQuery';

import { moveToReview } from './pendingToReview';
import { removePending } from './push';

vi.mock('@actual-app/core/platform/client/connection', () => ({
  send: vi.fn(),
}));
vi.mock('#queries/aqlQuery', () => ({ aqlQuery: vi.fn() }));
vi.mock('#mz/push', () => ({ removePending: vi.fn() }));

const item = {
  id: 'item-1',
  created: new Date(2026, 11, 26, 13).getTime(),
  amount: -250,
  payee: 'Bar Test',
  currency: 'EUR',
  account: 'personal' as const,
};
const device = { appKey: 'a', ingestKey: 'i' };
const target = {
  budgetId: 'b',
  budgetName: 'B',
  accountId: 'acct',
  accountName: 'A',
};

describe('moveToReview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(send).mockImplementation(async name =>
      name === 'payees-get' ? ([] as never) : ('payee-1' as never),
    );
  });

  it('writes an unapproved transaction and clears the inbox', async () => {
    vi.mocked(aqlQuery).mockResolvedValue({ data: [] } as never);

    await moveToReview(item, device, target);

    expect(send).toHaveBeenCalledWith('transactions-batch-update', {
      added: [
        expect.objectContaining({
          id: 'item-1',
          account: 'acct',
          date: '2026-12-26',
          amount: -250,
          payee: 'payee-1',
          mz_unapproved: true,
        }),
      ],
    });
    expect(removePending).toHaveBeenCalledWith(device, 'item-1');
  });

  it('does not overwrite a payment already in the budget', async () => {
    vi.mocked(aqlQuery).mockResolvedValue({
      data: [{ id: 'item-1' }],
    } as never);

    await moveToReview(item, device, target);

    expect(send).not.toHaveBeenCalled();
    expect(removePending).toHaveBeenCalledWith(device, 'item-1');
  });
});
