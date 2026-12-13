import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { TRPCError } from '@trpc/server';
import { SITE } from '@ddots/shared';
import { getApi } from '@/trpc/server';

export const revalidate = 600;

const OUTCOME: Record<string, string> = { offer: 'Got an offer', rejected: 'Rejected', no_response: 'No response', declined: 'Declined the offer' };
const EXP: Record<string, string> = { positive: 'Positive experience', neutral: 'Neutral experience', negative: 'Negative experience' };

async function load(slug: string) {
  try {
    const api = await getApi();
    const data = await api.content.companyBySlug({ slug });
    const interviews = await api.reviews.interviewsForCompany({ companyId: data.company.id });
    return { company: data.company, interviews };
  } catch (err) {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = await load(slug);
  if (!d) return { title: 'Company not found' };
  return {
    title: `${d.company.name} Interview Experiences — Process & Questions`,
    description: `Real interview experiences at ${d.company.name} in the UAE: process, questions asked, difficulty and outcomes shared by candidates.`,
    alternates: { canonical: `${SITE.url}/companies/${slug}/interviews` },
  };
}

export default async function InterviewsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await load(slug);
  if (!d) notFound();
  const { company, interviews } = d;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href={`/companies/${slug}`} className="text-sm font-semibold text-teal-600 hover:underline">← {company.name}</Link>
      <h1 className="mt-2 font-display text-2xl font-bold text-navy-900">{company.name} interview experiences</h1>
      <p className="mt-1 text-navy-700/60">Shared by candidates and reviewed before publishing. Anonymous by default.</p>

      {interviews.count > 0 && (
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          {[
            ['Average difficulty', `${interviews.avgDifficulty} / 5`],
            ['Positive experience', `${interviews.positivePct}%`],
            ['Received an offer', `${interviews.offerPct}%`],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border bg-white p-4"><div className="text-xl font-bold text-navy-900">{v}</div><div className="text-xs text-navy-700/60">{k}</div></div>
          ))}
        </div>
      )}

      <Link href={`/companies/${slug}/interviews/new`} className="mt-5 inline-flex rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">Share your interview experience</Link>

      <div className="mt-6 space-y-4">
        {interviews.count === 0 && <p className="rounded-xl border bg-white p-10 text-center text-navy-700/60">No interview experiences yet. Be the first to share one.</p>}
        {interviews.rows.map((r) => (
          <article key={r.id} className="rounded-xl border bg-white p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-navy-900">{r.jobTitle}</h2>
              <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-700">{EXP[r.experience] ?? r.experience}</span>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">{OUTCOME[r.outcome] ?? r.outcome}</span>
            </div>
            <p className="mt-1 text-xs text-navy-700/60">Difficulty {r.difficulty}/5{r.durationDays != null ? ` · ${r.durationDays} days from application to result` : ''}</p>
            {r.process && <p className="mt-3 whitespace-pre-line text-sm text-navy-700"><b>Process:</b> {r.process}</p>}
            {r.questions && <p className="mt-2 whitespace-pre-line text-sm text-navy-700"><b>Questions asked:</b> {r.questions}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}
