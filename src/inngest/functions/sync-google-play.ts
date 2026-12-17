import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import {
  connectorConfigs,
  feedbackEmbeddings,
  feedbackItems,
} from '@/db/schema';
import { generateEmbeddings } from '@/lib/ai/embed';
import {
  buildGooglePlayMetadata,
  createGooglePlayReviewsTask,
  getGooglePlayReviews,
  normalizeGooglePlayReview,
} from '@/lib/ingestion/google-play-reviews';
import { inngest } from '../client';

const PINGBACK_TIMEOUT = '2h';

export const syncGooglePlay = inngest.createFunction(
  {
    id: 'sync-google-play',
    name: 'Sync Google Play Reviews',
    triggers: [{ event: 'google-play.sync' }],
    retries: 3,
  },
  async ({ event, step }) => {
    const { configId } = event.data as { configId?: string };
    if (!configId) return;

    const config = await step.run('load-config', async () => {
      const rows = await db
        .select()
        .from(connectorConfigs)
        .where(eq(connectorConfigs.id, configId))
        .limit(1);
      return rows[0] ?? null;
    });

    if (!config || config.status !== 'active') return;

    const baseUrl =
      process.env.APP_BASE_URL ??
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000');

    const taskId = await step.run('create-task', () =>
      createGooglePlayReviewsTask(
        config.placeId,
        `${baseUrl}/api/connectors/google-play/pingback?id=$id`,
      ),
    );

    const taskCompleted = await step.waitForEvent('wait-for-dataforseo', {
      event: 'dataforseo.task-completed',
      timeout: PINGBACK_TIMEOUT,
      if: `async.data.taskId == "${taskId}"`,
    });

    if (!taskCompleted) {
      throw new Error(`Google Play task ${taskId} did not complete in time`);
    }

    const { items, title } = await step.run('fetch-results', () =>
      getGooglePlayReviews(taskId),
    );

    const newItems = await step.run('upsert-reviews', async () => {
      const reviews = new Map(
        items.flatMap((item) => {
          const { sourceItemId, ...review } = normalizeGooglePlayReview(item);
          if (!review.text || !sourceItemId) return [];
          const metadataJson = buildGooglePlayMetadata(item, config.placeId);
          return [[sourceItemId, { ...review, metadataJson }] as const];
        }),
      );
      if (reviews.size === 0) return [];

      const existing = await db
        .select({
          id: feedbackItems.id,
          sourceItemId: feedbackItems.sourceItemId,
        })
        .from(feedbackItems)
        .where(
          and(
            eq(feedbackItems.organizationId, config.organizationId),
            eq(feedbackItems.source, 'google_play'),
            inArray(feedbackItems.sourceItemId, [...reviews.keys()]),
          ),
        );

      for (const row of existing) {
        const review = reviews.get(row.sourceItemId!);
        if (!review) continue;
        await db
          .update(feedbackItems)
          .set({ ...review, connectorConfigId: config.id })
          .where(eq(feedbackItems.id, row.id));
        reviews.delete(row.sourceItemId!);
      }

      if (reviews.size === 0) return [];
      return db
        .insert(feedbackItems)
        .values(
          [...reviews].map(([sourceItemId, review]) => ({
            ...review,
            id: crypto.randomUUID(),
            organizationId: config.organizationId,
            connectorConfigId: config.id,
            source: 'google_play',
            sourceItemId,
          })),
        )
        .returning({ id: feedbackItems.id, text: feedbackItems.text });
    });

    if (newItems.length > 0) {
      await step.run('embed-reviews', async () => {
        const embeddings = await generateEmbeddings(
          newItems.map((item) => item.text),
        );
        await db.insert(feedbackEmbeddings).values(
          newItems.map((item, idx) => ({
            id: crypto.randomUUID(),
            feedbackItemId: item.id,
            embedding: embeddings[idx],
            modelName: 'gemini-embedding-001',
            createdAt: new Date(),
          })),
        );
      });
    }

    await step.run('complete-sync', async () => {
      await db
        .update(connectorConfigs)
        .set({
          title: title ?? config.title,
          lastSyncedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(connectorConfigs.id, config.id));
    });
  },
);
