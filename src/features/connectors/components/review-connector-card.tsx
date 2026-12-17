import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ConnectorConfig {
  id: string;
  connectorType: string;
  placeId: string;
  title: string | null;
  subTitle: string | null;
  locationCode: number | null;
  lastSyncedAt: string | null;
  status: string;
  createdAt: string;
}

export function relativeTime(dateStr: string | null): string {
  if (!dateStr) return 'Never synced';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export function ReviewConnectorCard({
  name,
  logo,
  description,
  href,
  configs,
}: {
  name: string;
  logo: string;
  description: string;
  href: string;
  configs: ConnectorConfig[];
}) {
  return (
    <li className="rounded-xl border border-border/40 bg-card transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between p-5">
        <div className="space-y-3">
          <Image
            src={logo}
            alt={name}
            width={40}
            height={40}
            className="size-10 rounded-xl"
          />
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">{name}</h3>
            {configs.length > 0 && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                  configs.some((c) => c.status === 'active')
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                    : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400',
                )}
              >
                <CheckCircle2 className="size-3" />
                {configs.length} connected
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground/70">{description}</p>
        </div>
      </div>
      <div className="border-t border-border/40 px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground/60">
          <Clock className="size-3" />
          <span>
            {relativeTime(
              configs.reduce<string | null>((latest, c) => {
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
            href={href}
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-500 hover:text-brand-600 transition-colors"
          >
            Configure
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </li>
  );
}
