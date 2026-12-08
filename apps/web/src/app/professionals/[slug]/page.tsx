import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessageCircle, Briefcase, BookOpen, ArrowRight, Users } from 'lucide-react';
import { PROFESSIONS, professionBySlug, SITE } from '@ddots/shared';
import { getPublicApi } from '@/trpc/server';
import { JobCard, type JobCardData } from '@/components/job-card';
import { ForumBoard } from './forum-board';
import { ProfessionAlert } from './profession-alert';

export const revalidate = 300;
export const dynamicParams = false; // unknown professions → 404

export function generateStaticParams() {
  return PROFESSIONS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = professionBySlug(slug);
  if (!p) return { title: 'Community not found' };
  return {
    title: { absolute: `${p.name} in UAE — Forum, Jobs & Licensing Help` },
    description: `${p.tagline} Ask questions, get answers from other ${p.name.toLowerCase()}, and see live ${p.singular.toLowerCase()} jobs.`,
    alternates: { canonical: `${SITE.url}/professionals/${slug}` },
  };
}

export default async function ProfessionHub({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = professionBySlug(slug);
  if (!p) notFound();
  const api = await getPublicApi();
  const [threads, jobsRes, groups, stats] = await Promise.all([
    api.communityHub.getQuestions({ profession: p.slug, filter: 'recent', limit: 30 }).catch(() => []),
    api.jobs.list({ q: p.jobQuery, sort: 'newest', page: 1, perPage: 6 } as never).catch(() => ({ jobs: [], total: 0 })) as Promise<{ jobs: JobCardData[]; total: number }>,
    api.communityHub.getGroups({ q: p.groupQuery }).catch(() => []),
    api.communityHub.professionStats().catch(() => ({} as Record<string, { threads: number; answers: number }>)),
  ]);
  const s = stats[p.slug];

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE.url },
        { '@type': 'ListItem', position: 2, name: 'Professionals', item: `${SITE.url}/professionals` },
        { '@type': 'ListItem', position: 3, name: p.name, item: `${SITE.url}/professionals/${p.slug}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: p.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  return (
    <div className="bg-navy-50/30">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="border-b bg-navy-900 py-10">
        <div className="mx-auto max-w-6xl px-4">
          <nav className="text-xs text-navy-100/70"><Link href="/" className="hover:underline">Home</Link> › <Link href="/professionals" className="hover:underline">Professionals</Link> › {p.name}</nav>
          <h1 className="mt-3 font-display text-3xl font-bold text-white md:text-4xl">{p.name} in the UAE</h1>
          <p className="mt-2 max-w-2xl text-navy-100/80">{p.tagline}</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-teal-200">
            <span className="inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" /> {s?.threads ?? 0} discussions · {s?.answers ?? 0} answers</span>
            <span className="inline-flex items-center gap-1.5"><Briefcase className="h-4 w-4" /> {jobsRes.total} live jobs</span>
            {groups.length > 0 && <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" /> {groups.length} WhatsApp groups</span>}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-8">
          <ForumBoard profession={p.slug} professionName={p.name} topics={p.topics} initial={threads} />

          <section>
            <div className="flex items-end justify-between">
              <h2 className="font-display text-xl font-bold text-navy-900">Latest {p.singular.toLowerCase()} jobs</h2>
              <Link href={`/jobs?q=${encodeURIComponent(p.jobQuery)}`} className="text-sm font-semibold text-teal-700 hover:underline">View all</Link>
            </div>
            {jobsRes.jobs.length ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2">{jobsRes.jobs.map((j) => <JobCard key={j.id} job={j} />)}</div>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed bg-white p-6 text-center text-sm text-navy-700/60">No live {p.singular.toLowerCase()} jobs right now. Set an alert and we&apos;ll email you when one is posted.</p>
            )}
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900">Frequently asked questions</h2>
            <div className="mt-4 divide-y rounded-xl border bg-white">
              {p.faq.map((f) => (
                <details key={f.q} className="px-5 py-4">
                  <summary className="cursor-pointer list-none font-semibold text-navy-900">{f.q}</summary>
                  <p className="mt-2 text-sm text-navy-700/80">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <ProfessionAlert keywords={p.jobQuery} label={p.singular} />

          <div className="rounded-xl border bg-white p-4">
            <h2 className="flex items-center gap-2 font-semibold text-navy-900"><BookOpen className="h-4 w-4 text-teal-600" /> Getting started in the UAE</h2>
            <div className="mt-3 space-y-3 text-sm">
              {p.starter.map((x) => (
                <div key={x.h}>
                  <p className="font-semibold text-navy-900">{x.h}</p>
                  <p className="mt-0.5 text-navy-700/80">{x.p}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-navy-700/50">General guidance — confirm current rules with the official authority.</p>
          </div>

          {groups.length > 0 && (
            <div className="rounded-xl border bg-white p-4">
              <h2 className="font-semibold text-navy-900">WhatsApp groups</h2>
              <ul className="mt-2 space-y-1.5 text-sm">
                {groups.slice(0, 5).map((g) => (
                  <li key={g.id}><Link href={`/whatsapp-groups/${g.slug}`} className="text-teal-700 hover:underline">{g.name}</Link></li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl border bg-white p-4">
            <h2 className="font-semibold text-navy-900">Useful links</h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              {p.links.map((l) => (
                <li key={l.href}><Link href={l.href} className="inline-flex items-center gap-1 text-teal-700 hover:underline">{l.label} <ArrowRight className="h-3 w-3" /></Link></li>
              ))}
              <li><Link href="/professionals" className="inline-flex items-center gap-1 text-teal-700 hover:underline">Other professional communities <ArrowRight className="h-3 w-3" /></Link></li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
