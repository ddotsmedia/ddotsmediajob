'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/primitives';

const EXPERIENCE = [['positive', 'Positive'], ['neutral', 'Neutral'], ['negative', 'Negative']] as const;
const OUTCOME = [['offer', 'Got an offer'], ['rejected', 'Rejected'], ['no_response', 'No response'], ['declined', 'Declined the offer']] as const;

export default function NewInterviewReviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const company = trpc.content.companyBySlug.useQuery({ slug });
  const create = trpc.reviews.createInterview.useMutation({
    onSuccess: () => { toast.success('Thanks! Your experience will appear after review.'); router.push(`/companies/${slug}/interviews`); },
    onError: (e) => toast.error(e.data?.code === 'UNAUTHORIZED' ? 'Please log in to share your experience.' : e.message),
  });
  const [difficulty, setDifficulty] = useState(3);
  const [experience, setExperience] = useState<(typeof EXPERIENCE)[number][0]>('neutral');
  const [outcome, setOutcome] = useState<(typeof OUTCOME)[number][0]>('rejected');
  const [form, setForm] = useState({ jobTitle: '', process: '', questions: '', durationDays: '' });

  if (company.isLoading) return <div className="flex min-h-[40vh] items-center justify-center"><Loader2 className="animate-spin text-teal-500" /></div>;
  if (!company.data) return <div className="p-10 text-center text-navy-700/70">Company not found.</div>;

  function submit() {
    if (form.jobTitle.trim().length < 2) return toast.error('Enter the job title you interviewed for');
    if (form.process.trim().length + form.questions.trim().length < 40) return toast.error('Describe the process or questions (at least 40 characters)');
    const days = form.durationDays.trim() === '' ? undefined : Number(form.durationDays);
    if (days != null && (!Number.isInteger(days) || days < 0 || days > 365)) return toast.error('Days must be between 0 and 365');
    create.mutate({
      companyId: company.data!.company.id,
      jobTitle: form.jobTitle,
      difficulty,
      experience,
      outcome,
      process: form.process || undefined,
      questions: form.questions || undefined,
      durationDays: days,
      isAnonymous: true,
    });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl font-bold text-navy-900">Share your {company.data.company.name} interview</h1>
      <p className="mt-1 text-navy-700/60">Anonymous by default. Do not include confidential or personal details. Posts are reviewed before publishing.</p>
      <div className="mt-6 space-y-5 rounded-xl border bg-white p-5">
        <div className="space-y-1.5"><Label>Job title interviewed for</Label><Input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} /></div>
        <div>
          <Label>Difficulty (1 easy, 5 very hard)</Label>
          <div className="mt-1.5 flex gap-2">{[1, 2, 3, 4, 5].map((n) => <Button key={n} type="button" size="sm" variant={difficulty === n ? 'accent' : 'outline'} onClick={() => setDifficulty(n)}>{n}</Button>)}</div>
        </div>
        <div>
          <Label>Overall experience</Label>
          <div className="mt-1.5 flex flex-wrap gap-2">{EXPERIENCE.map(([k, l]) => <Button key={k} type="button" size="sm" variant={experience === k ? 'accent' : 'outline'} onClick={() => setExperience(k)}>{l}</Button>)}</div>
        </div>
        <div>
          <Label>Outcome</Label>
          <div className="mt-1.5 flex flex-wrap gap-2">{OUTCOME.map(([k, l]) => <Button key={k} type="button" size="sm" variant={outcome === k ? 'accent' : 'outline'} onClick={() => setOutcome(k)}>{l}</Button>)}</div>
        </div>
        <div className="space-y-1.5"><Label>Interview process</Label><Textarea value={form.process} onChange={(e) => setForm({ ...form, process: e.target.value })} placeholder="Rounds, who interviewed you, format" /></div>
        <div className="space-y-1.5"><Label>Questions asked</Label><Textarea value={form.questions} onChange={(e) => setForm({ ...form, questions: e.target.value })} /></div>
        <div className="space-y-1.5"><Label>Days from application to result (optional)</Label><Input inputMode="numeric" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} /></div>
        <Button onClick={submit} disabled={create.isPending}>{create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit'}</Button>
      </div>
    </div>
  );
}
