'use client';

import Link from 'next/link';
import Image from 'next/image';
import useSWR from 'swr';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  ReviewConnectorCard,
  relativeTime,
  type ConnectorConfig,
} from './review-connector-card';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function ConnectorsHub() {
  const { data } = useSWR('/api/connectors', fetcher);

  const liveConfigs: ConnectorConfig[] = data?.configs ?? [];
  const googleConfigs = liveConfigs.filter(
    (c) => c.connectorType === 'google_reviews',
  );
  const trustpilotConfigs = liveConfigs.filter(
    (c) => c.connectorType === 'trustpilot',
  );
  const googlePlayConfigs = liveConfigs.filter(
    (c) => c.connectorType === 'google_play',
  );
  const communityConfigs = liveConfigs.filter(
    (c) => c.connectorType === 'community',
  );
  const communityCount = communityConfigs.length;

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 md:px-8">
      <div className="max-w-md">
        <h1 className="text-xl font-extrabold sm:text-2xl">Connectors</h1>
        <p className="mt-2 text-muted-foreground">
          Choose a source to import feedback from.
        </p>
      </div>

      <ul className="mt-12 grid gap-6 sm:grid-cols-2">
        <li className="rounded-xl border border-border/40 bg-card transition-shadow hover:shadow-sm">
          <div className="flex items-start justify-between p-5">
            <div className="space-y-3">
              <Image
                src="/logos/csv.svg"
                alt="CSV Upload"
                width={40}
                height={40}
                className="size-10 rounded-xl"
              />
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">CSV Upload</h3>
              </div>
              <p className="text-sm text-muted-foreground/70">
                Upload feedback data from a CSV file. Map columns and ingest
                reviews in bulk.
              </p>
            </div>
          </div>
          <div className="border-t border-border/40 px-5 py-3 text-right">
            <Link
              href="/dashboard/connectors/upload"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-500 hover:text-brand-600 transition-colors"
            >
              Configure
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </li>

        <ReviewConnectorCard
          name="Google Reviews"
          logo="/logos/google.svg"
          description="Pull reviews from a Google Business listing via Place ID."
          href="/dashboard/connectors/google-reviews"
          configs={googleConfigs}
        />

        <ReviewConnectorCard
          name="Trustpilot"
          logo="/logos/trustpilot.png"
          description="Pull reviews from any Trustpilot business profile."
          href="/dashboard/connectors/trustpilot"
          configs={trustpilotConfigs}
        />

        <ReviewConnectorCard
          name="Google Play"
          logo="/logos/google-play.svg"
          description="Pull app reviews from any Google Play listing."
          href="/dashboard/connectors/google-play"
          configs={googlePlayConfigs}
        />

        <li className="rounded-xl border border-border/40 bg-card transition-shadow hover:shadow-sm">
          <div className="flex items-start justify-between p-5">
            <div className="space-y-3">
              <Image
                src="/logos/community.svg"
                alt="Community"
                width={40}
                height={40}
                className="size-10 rounded-xl"
              />
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">Community</h3>
                {communityCount > 0 && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                      communityConfigs.some((c) => c.status === 'active')
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                        : communityConfigs.some((c) => c.status === 'pending')
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
                          : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400',
                    )}
                  >
                    <CheckCircle2 className="size-3" />
                    {communityCount} imported
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground/70">
                Import comments from Reddit, Hacker News, Product Hunt, and
                other public discussion threads.
              </p>
            </div>
          </div>
          <div className="border-t border-border/40 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground/60">
              <Clock className="size-3" />
              <span>
                {relativeTime(
                  communityConfigs.reduce<string | null>((latest, c) => {
                    if (!c.lastSyncedAt) return latest;
                    if (!latest || new Date(c.lastSyncedAt) > new Date(latest))
                      return c.lastSyncedAt;
                    return latest;
                  }, null),
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/connectors/community"
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-500 hover:text-brand-600 transition-colors"
              >
                Configure
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </li>

        <li className="rounded-xl border border-border/40 bg-card opacity-40 pointer-events-none">
          <div className="flex items-start justify-between p-5">
            <div className="space-y-3">
              <Image
                src="/logos/instagram.svg"
                alt="Instagram"
                width={40}
                height={40}
                className="size-10 rounded-xl"
              />
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">Instagram</h3>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Soon
                </span>
              </div>
              <p className="text-sm text-muted-foreground/70">
                Import comments from Instagram posts
              </p>
            </div>
          </div>
          <div className="border-t border-border/40 px-5 py-3 text-right">
            <span className="text-sm text-muted-foreground/40">
              Coming soon
            </span>
          </div>
        </li>

        <li className="rounded-xl border border-border/40 bg-card opacity-40 pointer-events-none">
          <div className="flex items-start justify-between p-5">
            <div className="space-y-3">
              <Image
                src="/logos/zendesk.svg"
                alt="Zendesk"
                width={40}
                height={40}
                className="size-10 rounded-xl"
              />
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">Zendesk</h3>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Soon
                </span>
              </div>
              <p className="text-sm text-muted-foreground/70">
                Pull support tickets from your Zendesk workspace.
              </p>
            </div>
          </div>
          <div className="border-t border-border/40 px-5 py-3 text-right">
            <span className="text-sm text-muted-foreground/40">
              Coming soon
            </span>
          </div>
        </li>
      </ul>
    </div>
  );
}
