import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import {
  createConnectorConfig,
  getConfigByPlaceId,
} from '@/lib/db/connector-queries';
import { extractGooglePlayAppId } from '@/lib/ingestion/google-play-reviews';
import { inngest } from '@/inngest/client';

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const organizationId = session.session.activeOrganizationId;
  if (!organizationId) {
    return NextResponse.json({ error: 'No active workspace' }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const appId =
    typeof body?.app === 'string' ? extractGooglePlayAppId(body.app) : null;
  if (!appId) {
    return NextResponse.json(
      {
        error:
          'Enter a Google Play app URL or an app ID (e.g. org.telegram.messenger).',
      },
      { status: 400 },
    );
  }

  const existing = await getConfigByPlaceId(
    organizationId,
    'google_play',
    appId,
  );
  if (existing) {
    return NextResponse.json(
      { error: 'This app is already connected' },
      { status: 409 },
    );
  }

  const config = await createConnectorConfig({
    organizationId,
    connectorType: 'google_play',
    placeId: appId,
  });

  await inngest.send({
    name: 'google-play.sync',
    data: { configId: config.id },
  });

  return NextResponse.json({
    status: 'processing',
    message: 'Reviews are being synced. This may take a moment.',
    configId: config.id,
  });
}
