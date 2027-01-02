'use client';

import Link from 'next/link';
import { Users } from 'lucide-react';
import { CATEGORIES } from '@ddots/shared';
import { trpc } from '@/trpc/react';
import { useFeatureFlag } from '@/context/FeatureFlagsContext';

/** Link to /network; renders nothing unless the `network` flag is on. */
export function NetworkLink({ className, children = 'Professional Network' }: { className?: string; children?: React.ReactNode }) {
  const { enabled } = useFeatureFlag('network');
  if (!enabled) return null;
  return <Link href="/network" className={className}>{children}</Link>;
}

/** Homepage section; renders nothing unless the `network` flag is on. */
export function NetworkBanner() {
  const { enabled } = useFeatureFlag('network');
  const ov = trpc.network.overview.useQuery(undefined, { enabled, staleTime: 120_000 });
  if (!enabled) return null;
  const counts = Object.fromEntries((ov.data?.categories ?? []).map((c) => [c.slug, c.members]));
  return (
    <section className="mx-auto my-10 max-w-7xl px-4">
      <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 to-teal-700 p-6 text-white sm:p-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Users className="mt-1 h-7 w-7 text-teal-200" />
            <div>
              <h2 className="font-display text-2xl font-bold">UAE Professional Network</h2>
              <p className="mt-1 max-w-xl text-sm text-white/85">Meet professionals in your industry. Ask for a CV review, mentoring, career advice or a job referral.</p>
            </div>
          </div>
          <Link href="/register?callbackUrl=/onboarding&network=1" className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-teal-50">Join the network</Link>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {CATEGORIES.slice(0, 8).map((c) => (
            <Link key={c.slug} href={`/network?category=${c.slug}`} className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium hover:bg-white/25">{c.name}{counts[c.slug] ? ` · ${counts[c.slug]}` : ''}</Link>
          ))}
          <Link href="/network" className="rounded-full border border-white/40 px-3 py-1 text-xs font-medium hover:bg-white/10">All industries</Link>
        </div>
      </div>
    </section>
  );
}
