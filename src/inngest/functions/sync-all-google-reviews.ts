import { inngest } from '../client';
import { db } from '@/db/drizzle';
import { connectorConfigs } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';

const SYNC_EVENTS: Record<string, string> = {
  google_reviews: 'google-reviews.sync',
  trustpilot: 'trustpilot.sync',
  google_play: 'google-play.sync',
};

export const syncAllGoogleReviews = inngest.createFunction(
  {
    id: 'sync-all-google-reviews',
    name: 'Sync All Google Reviews',
    triggers: [{ event: 'google-reviews.sync-all' }],
  },
  async ({ step }) => {
    const configs = await step.run('fetch-active-configs', async () => {
      return db
        .select()
        .from(connectorConfigs)
        .where(
          and(
            inArray(connectorConfigs.connectorType, Object.keys(SYNC_EVENTS)),
            eq(connectorConfigs.status, 'active'),
          ),
        );
    });

    if (configs.length === 0) return;

    await step.sendEvent(
      'fan-out-sync-events',
      configs.map((config) => ({
        name: SYNC_EVENTS[config.connectorType],
        data: { configId: config.id },
      })),
    );

    return { syncedConfigs: configs.length };
  },
);
