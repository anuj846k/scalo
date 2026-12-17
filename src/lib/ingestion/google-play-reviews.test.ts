import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildGooglePlayMetadata,
  createGooglePlayReviewsTask,
  extractGooglePlayAppId,
  getGooglePlayReviews,
  normalizeGooglePlayReview,
} from './google-play-reviews';

const APP_ID = 'org.telegram.messenger';

describe('extractGooglePlayAppId', () => {
  it.each([
    APP_ID,
    `  ${APP_ID}  `,
    `https://play.google.com/store/apps/details?id=${APP_ID}&hl=en`,
    `play.google.com/store/apps/details?id=${APP_ID}`,
  ])('accepts %s', (input) => {
    expect(extractGooglePlayAppId(input)).toBe(APP_ID);
  });

  it.each([
    '',
    'telegram',
    'https://play.google.com/store/apps',
    `https://example.com/?id=${APP_ID}`,
  ])('rejects "%s"', (input) => {
    expect(extractGooglePlayAppId(input)).toBeNull();
  });
});

describe('review mapping', () => {
  const item = {
    id: 'review-1',
    version: '10.1',
    rating: { value: 4 },
    timestamp: '2026-01-15 12:57:46 +00:00',
    review_text: ' Great app ',
    user_profile: { profile_name: 'Sam', profile_image_url: 'https://img/1' },
  };

  it('normalizes a review', () => {
    expect(normalizeGooglePlayReview(item)).toEqual({
      text: 'Great app',
      rating: 4,
      authorName: 'Sam',
      sourceItemId: 'review-1',
      createdAt: new Date('2026-01-15T12:57:46Z'),
    });
  });

  it('handles a review without text', () => {
    expect(normalizeGooglePlayReview({ review_text: null }).text).toBe('');
  });

  it('builds a link to the review', () => {
    expect(buildGooglePlayMetadata(item, APP_ID)).toEqual({
      review_url: `https://play.google.com/store/apps/details?id=${APP_ID}&reviewId=review-1`,
      app_version: '10.1',
      profile_image_url: 'https://img/1',
    });
  });
});

describe('DataForSEO requests', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv('DATAFORSEO_LOGIN', 'login');
    vi.stubEnv('DATAFORSEO_PASSWORD', 'password');
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  const respond = (task: object) =>
    fetchMock.mockResolvedValue(
      Response.json({
        status_code: 20000,
        status_message: 'Ok.',
        tasks: [task],
      }),
    );

  it('creates a task for the newest 150 reviews', async () => {
    respond({ id: 'task-1', status_code: 20100 });

    await expect(
      createGooglePlayReviewsTask(APP_ID, 'https://scalo.test/ping?id=$id'),
    ).resolves.toBe('task-1');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://api.dataforseo.com/v3/app_data/google/app_reviews/task_post',
    );
    expect(JSON.parse(init.body)[0]).toMatchObject({
      app_id: APP_ID,
      location_code: 2840,
      language_code: 'en',
      depth: 150,
      sort_by: 'newest',
    });
  });

  it('fails when DataForSEO rejects the task', async () => {
    respond({
      id: 'task-1',
      status_code: 40501,
      status_message: 'Invalid Field',
    });

    await expect(createGooglePlayReviewsTask(APP_ID, 'x')).rejects.toThrow(
      'Invalid Field',
    );
  });

  it('returns no reviews for an empty result', async () => {
    respond({ id: 'task-1', status_code: 40102, result: null });

    await expect(getGooglePlayReviews('task-1')).resolves.toEqual({
      items: [],
      title: undefined,
    });
  });

  it('fails when the completed task has an error', async () => {
    respond({
      id: 'task-1',
      status_code: 50000,
      status_message: 'Internal Error',
    });

    await expect(getGooglePlayReviews('task-1')).rejects.toThrow(
      'Internal Error',
    );
  });
});
