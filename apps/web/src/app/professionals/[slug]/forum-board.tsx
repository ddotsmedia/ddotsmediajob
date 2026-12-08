'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MessageSquare, ArrowBigUp, Loader2, Plus, CheckCircle2, EyeOff } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { FORUM_TOPICS, forumTopicName, formatRelative, type ForumTopic } from '@ddots/shared';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';
import { Textarea, Input, Select } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

type Thread = {
  id: string; slug: string; question: string; topic: string | null; upvotes: number; answerCount: number;
  isAnswered: boolean; acceptedAnswerId: string | null; createdAt: Date | string;
};

export function ForumBoard({ profession, professionName, topics, initial }: { profession: string; professionName: string; topics: ForumTopic[]; initial: Thread[] }) {
  const { status } = useSession();
  const router = useRouter();
  const utils = trpc.useUtils();
  const [topic, setTopic] = useState('');
  const [filter, setFilter] = useState<'recent' | 'unanswered' | 'top'>('recent');
  const [asking, setAsking] = useState(false);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [newTopic, setNewTopic] = useState<ForumTopic>(topics[0]!);
  const [anon, setAnon] = useState(false);

  const isDefault = !topic && filter === 'recent';
  const list = trpc.communityHub.getQuestions.useQuery(
    { profession, topic: topic || undefined, filter, limit: 30 },
    { initialData: isDefault ? (initial as never) : undefined, staleTime: 30_000 },
  );
  const create = trpc.communityHub.createQuestion.useMutation({
    onSuccess: (row) => {
      utils.communityHub.getQuestions.invalidate();
      setAsking(false); setTitle(''); setDetails('');
      toast.success('Question posted');
      if (row?.slug) router.push(`/community/qa/${row.slug}`);
    },
    onError: (e) => toast.error(e.message),
  });

  function startAsk() {
    if (status !== 'authenticated') { router.push(`/login?callbackUrl=${encodeURIComponent(`/professionals/${profession}`)}`); return; }
    setAsking((a) => !a);
  }
  function submit() {
    if (title.trim().length < 20) { toast.error('Please write a question of at least 20 characters'); return; }
    create.mutate({ professionSlug: profession, topic: newTopic, question: title.trim(), details: details.trim() || undefined, isAnonymous: anon });
  }

  const threads = (list.data ?? []) as Thread[];
  const topicList = FORUM_TOPICS.filter((t) => topics.includes(t.slug));

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-navy-900"><MessageSquare className="h-5 w-5 text-teal-600" /> {professionName} forum</h2>
        <Button size="sm" onClick={startAsk}><Plus className="h-4 w-4" /> Ask a question</Button>
      </div>

      {asking && (
        <div className="mt-4 space-y-2 rounded-xl border bg-white p-4">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} placeholder="Your question, e.g. How long does the DHA licence take?" aria-label="Question" />
          <Textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={3000} placeholder="Add details (optional). Phone numbers, emails and links are removed automatically." aria-label="Details" />
          <div className="flex flex-wrap items-center gap-3">
            <Select value={newTopic} onChange={(e) => setNewTopic(e.target.value as ForumTopic)} className="h-9 w-auto" aria-label="Topic">
              {topicList.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
            </Select>
            <label className="flex items-center gap-2 text-sm text-navy-700"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> <EyeOff className="h-3.5 w-3.5" /> Post anonymously</label>
            <Button size="sm" onClick={submit} disabled={create.isPending} className="ml-auto">{create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Post question'}</Button>
          </div>
          <p className="text-xs text-navy-700/50">Be respectful. Never share or ask for money for jobs — report scams with the flag button.</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => setTopic('')} className={cn('rounded-full px-3 py-1 text-xs font-semibold', !topic ? 'bg-teal-600 text-white' : 'bg-white text-navy-700 ring-1 ring-navy-200')}>All topics</button>
        {topicList.map((t) => (
          <button key={t.slug} onClick={() => setTopic(t.slug)} className={cn('rounded-full px-3 py-1 text-xs font-semibold', topic === t.slug ? 'bg-teal-600 text-white' : 'bg-white text-navy-700 ring-1 ring-navy-200')}>{t.name}</button>
        ))}
      </div>
      <div className="mt-2 flex gap-2 text-xs">
        {(['recent', 'unanswered', 'top'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={cn('rounded-full px-2.5 py-1 capitalize', filter === f ? 'bg-navy-900 text-white' : 'text-navy-600')}>{f}</button>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        {list.isLoading && !threads.length ? (
          <div className="flex justify-center py-10"><Loader2 className="animate-spin text-teal-500" /></div>
        ) : !threads.length ? (
          <div className="rounded-xl border border-dashed bg-white py-10 text-center">
            <p className="font-semibold text-navy-900">No discussions here yet</p>
            <p className="mt-1 text-sm text-navy-700/60">Start the first one — other {professionName.toLowerCase()} will answer.</p>
            <Button size="sm" className="mt-3" onClick={startAsk}><Plus className="h-4 w-4" /> Ask a question</Button>
          </div>
        ) : (
          threads.map((q) => (
            <Link key={q.id} href={`/community/qa/${q.slug}`} className="flex gap-3 rounded-xl border bg-white p-4 transition hover:border-teal-400">
              <div className="flex w-12 shrink-0 flex-col items-center text-navy-500"><ArrowBigUp className="h-5 w-5" /><span className="text-xs font-bold">{q.upvotes}</span></div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-navy-900">{q.question}</p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-navy-700/60">
                  {q.topic && <span className="rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-700">{forumTopicName(q.topic)}</span>}
                  <span className={cn(q.acceptedAnswerId && 'inline-flex items-center gap-1 font-semibold text-green-700')}>
                    {q.acceptedAnswerId && <CheckCircle2 className="h-3.5 w-3.5" />}{q.answerCount} {q.answerCount === 1 ? 'answer' : 'answers'}
                  </span>
                  <span>{formatRelative(q.createdAt)}</span>
                </p>
              </div>
            </Link>
          ))
        )}
      </div>
    </section>
  );
}
