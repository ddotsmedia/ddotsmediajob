import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { EMIRATES } from '@ddots/shared';

/** "Jobs by emirate" cards with live counts — internal links to /jobs-in/[emirate]. */
export function EmirateGrid({ counts }: { counts: Record<string, number> }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <h2 className="font-display text-2xl font-bold text-navy-900 md:text-3xl">Jobs by Emirate</h2>
      <div className="mt-1.5 h-1 w-12 rounded-full bg-teal-500" />
      <p className="mt-2 text-navy-700/60">Find vacancies close to where you live.</p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
        {EMIRATES.map((e) => {
          const n = counts[e.slug] ?? 0;
          return (
            <Link key={e.slug} href={`/jobs-in/${e.slug}`} className="group rounded-xl border bg-white p-4 transition hover:border-teal-500 hover:shadow-sm">
              <MapPin className="h-5 w-5 text-teal-600" />
              <p className="mt-2 font-semibold text-navy-900 group-hover:text-teal-700">Jobs in {e.name}</p>
              <p className="mt-0.5 text-xs text-navy-700/60">{n > 0 ? `${n.toLocaleString('en-AE')} live ${n === 1 ? 'job' : 'jobs'}` : 'View vacancies'}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
