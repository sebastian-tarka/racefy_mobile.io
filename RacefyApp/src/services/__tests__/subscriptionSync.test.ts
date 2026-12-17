import { api } from '../api';
import { waitForStorePlan } from '../subscriptionSync';

jest.mock('../api', () => ({
  api: { syncSubscription: jest.fn(), getSubscriptionStatus: jest.fn() },
}));
jest.mock('../logger', () => ({ logger: { warn: jest.fn() } }));

const sync = api.syncSubscription as jest.Mock;
const status = api.getSubscriptionStatus as jest.Mock;

describe('waitForStorePlan', () => {
  beforeEach(() => {
    sync.mockReset().mockResolvedValue(undefined);
    status.mockReset();
  });

  it('asks the server to sync and waits until the bought plan shows up', async () => {
    status
      .mockResolvedValueOnce({ provider: null, tier: 'plus' })
      .mockResolvedValueOnce({ provider: 'revenuecat', tier: 'pro' });

    await expect(waitForStorePlan('pro', [0, 0])).resolves.toBe(true);
    expect(sync).toHaveBeenCalledTimes(1);
    expect(status).toHaveBeenCalledTimes(2);
  });

  it('still looks when the sync request fails, and gives up in the end', async () => {
    sync.mockRejectedValue(new Error('429'));
    status.mockResolvedValue({ provider: null, tier: 'plus' });

    await expect(waitForStorePlan('pro', [0, 0])).resolves.toBe(false);
    expect(status).toHaveBeenCalledTimes(2);
  });
});
