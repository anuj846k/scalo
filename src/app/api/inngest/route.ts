import { serve } from 'inngest/next';
import { inngest } from '@/inngest/client';
import { syncGoogleReviews } from '@/inngest/functions/sync-google-reviews';
import { syncTrustpilot } from '@/inngest/functions/sync-trustpilot';
import { syncGooglePlay } from '@/inngest/functions/sync-google-play';
import { syncAllGoogleReviews } from '@/inngest/functions/sync-all-google-reviews';
import { syncCommunity } from '@/inngest/functions/sync-community';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    syncAllGoogleReviews,
    syncGoogleReviews,
    syncTrustpilot,
    syncGooglePlay,
    syncCommunity,
  ],
});
