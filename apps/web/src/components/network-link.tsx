'use client';

import Link from 'next/link';
import { Users } from 'lucide-react';
import { useFeatureFlag } from '@/context/FeatureFlagsContext';

/** Link to /network; renders nothing unless the `network` flag is on. */
export function NetworkLink({ className, children = 'Professional Network' }: { className?: string; children?: React.ReactNode }) {
  const { enabled } = useFeatureFlag('network');
  if (!enabled) return null;
  return <Link href="/network" className={className}>{children}</Link>;
}

/** Homepage banner; renders nothing unless the `network` flag is on. */
export function NetworkBanner() {
  const { enabled } = useFeatureFlag('network');
  if (!enabled) return null;
  return (
    <section className="mx-auto my-10 max-w-7xl px-4">
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-teal-50 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Users className="mt-1 h-6 w-6 text-teal-700" />
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">Professional Network</h2>
            <p className="text-sm text-navy-700/80">Meet UAE professionals. Ask for a CV review, mentoring, career advice or a job referral.</p>
          </div>
        </div>
        <Link href="/network" className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700">Join the network</Link>
      </div>
    </section>
  );
}
