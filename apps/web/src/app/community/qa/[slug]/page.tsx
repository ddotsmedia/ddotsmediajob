import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TRPCError } from '@trpc/server';
import Link from 'next/link';
import { categoryBySlug, professionBySlug, forumTopicName, SITE } from '@ddots/shared';
import { getApi } from '@/trpc/server';
import { Badge } from '@/components/ui/primitives';
import { Answers } from './answers';

export const dynamic = 'force-dynamic';

async function load(slug: string) {
  try {
    const api = await getApi();
    return await api.communityHub.getQuestion({ slug });
  } catch (err) {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) return { title: 'Question not found' };
  const q = data.question.question.slice(0, 110);
  return {
    title: `${q} — DdotsMediaJobs Community`,
    description: data.answers[0]?.answer.slice(0, 160) ?? `Community answers about UAE jobs and careers.`,
    alternates: { canonical: `${SITE.url}/community/qa/${slug}` },
  };
}

export default async function QuestionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  const { question, answers } = data;

  const prof = professionBySlug(question.professionSlug);
  const toAnswer = (a: (typeof answers)[number]) => ({
    '@type': 'Answer', text: a.answer, upvoteCount: a.upvotes, dateCreated: new Date(a.createdAt).toISOString(),
    url: `${SITE.url}/community/qa/${slug}#answer-${a.id}`, author: { '@type': 'Person', name: 'DdotsMediaJobs member' },
  });
  const accepted = answers.find((a) => a.isAccepted);
  // Google QAPage: only an author-accepted answer is "acceptedAnswer"; the rest are suggested.
  const qaJsonLd = answers.length ? {
    '@context': 'https://schema.org', '@type': 'QAPage',
    mainEntity: {
      '@type': 'Question', name: question.question, text: question.details || question.question,
      answerCount: answers.length, upvoteCount: question.upvotes, dateCreated: new Date(question.createdAt).toISOString(),
      author: { '@type': 'Person', name: 'DdotsMediaJobs member' },
      ...(accepted ? { acceptedAnswer: toAnswer(accepted) } : {}),
      suggestedAnswer: answers.filter((a) => a !== accepted).slice(0, 10).map(toAnswer),
    },
  } : null;
  const crumbsJsonLd = prof ? {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Professionals', item: `${SITE.url}/professionals` },
      { '@type': 'ListItem', position: 2, name: prof.name, item: `${SITE.url}/professionals/${prof.slug}` },
      { '@type': 'ListItem', position: 3, name: question.question.slice(0, 80), item: `${SITE.url}/community/qa/${slug}` },
    ],
  } : null;

  return (
    <div className="bg-navy-50/30">
      {qaJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(qaJsonLd) }} />}
      {crumbsJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbsJsonLd) }} />}
      <div className="mx-auto max-w-3xl px-4 py-8">
        {prof ? (
          <nav className="text-xs text-navy-700/60"><Link href="/professionals" className="hover:underline">Professionals</Link> › <Link href={`/professionals/${prof.slug}`} className="hover:underline">{prof.name} forum</Link></nav>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-2">
          {question.topic && <Badge variant="muted">{forumTopicName(question.topic) ?? question.topic}</Badge>}
          {!prof && question.categorySlug && <Badge variant="muted">{categoryBySlug(question.categorySlug)?.name ?? question.categorySlug}</Badge>}
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-navy-900">{question.question}</h1>
        {question.details && <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-navy-800">{question.details}</p>}
        <Answers slug={slug} questionId={question.id} />
        {prof && (
          <Link href={`/professionals/${prof.slug}`} className="mt-8 block rounded-xl border bg-white p-4 text-sm font-semibold text-teal-700 hover:border-teal-400">
            ← More discussions, jobs and licensing help for {prof.name.toLowerCase()}
          </Link>
        )}
      </div>
    </div>
  );
}
