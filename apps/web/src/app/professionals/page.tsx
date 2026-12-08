import type { Metadata } from 'next';
import Link from 'next/link';
import { Users, MessageSquare, ArrowRight } from 'lucide-react';
import { PROFESSIONS, SITE } from '@ddots/shared';
import { getPublicApi } from '@/trpc/server';

export const revalidate = 600;

export const metadata: Metadata = {
  title: { absolute: 'Professional Communities & Forums in UAE' },
  description: 'Join UAE professional communities for accountants, nurses, pharmacists, graphic designers and digital marketers: forums, live jobs, licensing help and WhatsApp groups.',
  alternates: { canonical: `${SITE.url}/professionals` },
};

export default async function ProfessionalsPage() {
  const api = await getPublicApi();
  const stats = await api.communityHub.professionStats().catch(() => ({} as Record<string, { threads: number; answers: number }>));
  return (
    <div className="bg-navy-50/30">
      <div className="border-b bg-navy-900 py-12">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex items-center gap-2 text-teal-300"><Users className="h-5 w-5" /><span className="text-sm font-medium">Professional communities</span></div>
          <h1 className="mt-2 font-display text-3xl font-bold text-white md:text-4xl">Communities for UAE Professionals</h1>
          <p className="mt-2 max-w-2xl text-navy-100/80">Ask questions, share advice and find jobs with people in your profession — from licensing and interviews to salaries and freelancing.</p>
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3">
        {PROFESSIONS.map((p) => {
          const s = stats[p.slug];
          return (
            <Link key={p.slug} href={`/professionals/${p.slug}`} className="group flex flex-col rounded-2xl border bg-white p-5 transition hover:border-teal-500 hover:shadow-sm">
              <h2 className="font-display text-lg font-bold text-navy-900 group-hover:text-teal-700">{p.name}</h2>
              <p className="mt-1 flex-1 text-sm text-navy-700/70">{p.tagline}</p>
              <p className="mt-4 flex items-center gap-3 text-xs text-navy-700/60">
                <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> {s?.threads ?? 0} discussions</span>
                <span>{s?.answers ?? 0} answers</span>
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-700">Join the community <ArrowRight className="h-4 w-4" /></span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
