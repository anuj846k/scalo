import type { NormalizedFeedback } from './csv';
import { createDataForSEORequest } from './dataforseo';

// DataForSEO bills per 150 reviews, so a smaller depth costs the same.
const REVIEW_DEPTH = 150;
const US_LOCATION_CODE = 2840;
const LANGUAGE_CODE = 'en';
const API_PATH = '/v3/app_data/google/app_reviews';
const NO_RESULTS_STATUS = 40102;
const APP_ID_PATTERN = /^[a-z]\w*(\.[a-z]\w*)+$/i;

export interface GooglePlayReviewItem {
  id?: string;
  version?: string | null;
  rating?: { value?: number } | null;
  timestamp?: string;
  helpful_count?: number;
  review_text?: string | null;
  user_profile?: {
    profile_name?: string;
    profile_image_url?: string;
  } | null;
  responses?: Array<{
    author?: string;
    text?: string;
    timestamp?: string;
  }> | null;
}

interface TaskResponse {
  status_code: number;
  status_message: string;
  tasks?: Array<{
    id: string;
    status_code: number;
    status_message: string;
    result?: Array<{
      title?: string;
      items?: GooglePlayReviewItem[] | null;
    }> | null;
  }>;
}

export function extractGooglePlayAppId(input: string): string | null {
  const trimmed = input.trim();
  let candidate = trimmed;

  if (/^(https?:\/\/)?play\.google\.com\//i.test(trimmed)) {
    const url = new URL(
      /^https?:/i.test(trimmed) ? trimmed : `https://${trimmed}`,
    );
    candidate = url.searchParams.get('id') ?? '';
  }

  return APP_ID_PATTERN.test(candidate) ? candidate : null;
}

export async function createGooglePlayReviewsTask(
  appId: string,
  pingbackUrl: string,
): Promise<string> {
  const request = createDataForSEORequest();
  const res = await request<TaskResponse>(`${API_PATH}/task_post`, {
    method: 'POST',
    body: JSON.stringify([
      {
        app_id: appId,
        location_code: US_LOCATION_CODE,
        language_code: LANGUAGE_CODE,
        depth: REVIEW_DEPTH,
        sort_by: 'newest',
        pingback_url: pingbackUrl,
      },
    ]),
  });

  const task = res.tasks?.[0];
  // A rejected task has an ID too, but DataForSEO never sends its pingback.
  if (!task?.id || task.status_code >= 40000) {
    throw new Error(
      `Failed to create Google Play task: ${task?.status_message ?? res.status_message}`,
    );
  }

  return task.id;
}

export async function getGooglePlayReviews(
  taskId: string,
): Promise<{ items: GooglePlayReviewItem[]; title?: string }> {
  const request = createDataForSEORequest();
  const res = await request<TaskResponse>(
    `${API_PATH}/task_get/advanced/${taskId}`,
  );

  if (res.status_code !== 20000) {
    throw new Error(
      `Failed to fetch Google Play reviews: ${res.status_message}`,
    );
  }

  const task = res.tasks?.[0];
  if (
    task &&
    task.status_code >= 40000 &&
    task.status_code !== NO_RESULTS_STATUS
  ) {
    throw new Error(`Google Play task failed: ${task.status_message}`);
  }

  const result = task?.result?.[0];
  return { items: result?.items ?? [], title: result?.title };
}

export function normalizeGooglePlayReview(
  item: GooglePlayReviewItem,
): NormalizedFeedback {
  return {
    text: item.review_text?.trim() ?? '',
    rating: item.rating?.value != null ? Math.round(item.rating.value) : null,
    authorName: item.user_profile?.profile_name ?? null,
    sourceItemId: item.id ?? null,
    createdAt: item.timestamp ? new Date(item.timestamp) : new Date(),
  };
}

export function buildGooglePlayMetadata(
  item: GooglePlayReviewItem,
  appId: string,
): Record<string, unknown> {
  const url = new URL('https://play.google.com/store/apps/details');
  url.searchParams.set('id', appId);
  if (item.id) url.searchParams.set('reviewId', item.id);

  const meta: Record<string, unknown> = { review_url: url.toString() };
  if (item.version) meta.app_version = item.version;
  if (item.helpful_count != null) meta.helpful_count = item.helpful_count;
  if (item.user_profile?.profile_image_url)
    meta.profile_image_url = item.user_profile.profile_image_url;
  if (item.responses?.length) meta.responses = item.responses;
  return meta;
}
