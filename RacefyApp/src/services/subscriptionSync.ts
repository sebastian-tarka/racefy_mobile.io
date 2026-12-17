import { api } from './api';
import { logger } from './logger';

/** Pauses before each look at the account: the store's webhook usually lands within seconds. */
const DELAYS_MS = [0, 2000, 3000, 5000];

/**
 * After a purchase or a restore: wait until the server has the store plan.
 * Returns false when it has not shown up yet; the webhook still applies it later.
 * `tier` narrows the wait to the plan just bought.
 */
export async function waitForStorePlan(tier?: string, delays = DELAYS_MS): Promise<boolean> {
  try {
    await api.syncSubscription();
  } catch (error) {
    logger.warn('general', 'Subscription sync request failed', { error });
  }
  for (const delay of delays) {
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const status = await api.getSubscriptionStatus();
      if (status.provider === 'revenuecat' && (!tier || status.tier === tier)) return true;
    } catch (error) {
      logger.warn('general', 'Could not read the subscription status', { error });
    }
  }
  return false;
}
