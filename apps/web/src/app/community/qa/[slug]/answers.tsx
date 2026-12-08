'use client';

import { useState } from 'react';
import { ArrowBigUp, CheckCircle2, Flag, Loader2 } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/primitives';

const REASONS = [
  ['spam', 'Spam'],
  ['scam', 'Scam / asks for money'],
  ['abusive', 'Abusive'],
  ['personal-info', 'Shares personal info'],
  ['off-topic', 'Off-topic'],
] as const;
type Reason = (typeof REASONS)[number][0];

function ReportButton({ onReport }: { onReport: (r: Reason) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-xs text-navy-700/50 hover:text-red-600" aria-label="Report"><Flag className="h-3.5 w-3.5" /> Report</button>
      {open && (
        <span className="absolute right-0 z-10 mt-1 flex w-48 flex-col rounded-lg border bg-white p-1 shadow-lg">
          {REASONS.map(([r, label]) => (
            <button key={r} type="button" onClick={() => { setOpen(false); onReport(r); }} className="rounded px-2 py-1.5 text-left text-xs text-navy-800 hover:bg-navy-50">{label}</button>
          ))}
        </span>
      )}
    </span>
  );
}

export function Answers({ slug, questionId }: { slug: string; questionId: string }) {
  const { status } = useSession();
  const router = useRouter();
  const utils = trpc.useUtils();
  const data = trpc.communityHub.getQuestion.useQuery({ slug });
  const [text, setText] = useState('');
  const refresh = () => utils.communityHub.getQuestion.invalidate({ slug });
  const needLogin = () => {
    if (status === 'authenticated') return false;
    router.push(`/login?callbackUrl=${encodeURIComponent(`/community/qa/${slug}`)}`);
    return true;
  };
  const answer = trpc.communityHub.answerQuestion.useMutation({
    onSuccess: () => { refresh(); setText(''); toast.success('Answer posted'); },
    onError: (e) => toast.error(e.message),
  });
  const upAns = trpc.communityHub.upvoteAnswer.useMutation({ onSuccess: refresh });
  const upQ = trpc.communityHub.upvoteQuestion.useMutation({ onSuccess: refresh });
  const accept = trpc.communityHub.acceptAnswer.useMutation({ onSuccess: () => { refresh(); toast.success('Marked as the accepted answer'); }, onError: (e) => toast.error(e.message) });
  const report = trpc.communityHub.reportPost.useMutation({ onSuccess: () => toast.success('Thanks — our moderators will review it'), onError: (e) => toast.error(e.message) });

  const answers = data.data?.answers ?? [];
  const iAsked = data.data?.question.isMine ?? false;

  function send() {
    if (needLogin()) return;
    if (text.trim().length < 2) return;
    answer.mutate({ questionId, answer: text.trim() });
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3">
        <button onClick={() => { if (!needLogin()) upQ.mutate({ id: questionId }); }} className="flex flex-col items-center text-navy-500 hover:text-teal-600" aria-label="Upvote question"><ArrowBigUp className="h-5 w-5" /><span className="text-xs font-bold">{data.data?.question.upvotes ?? 0}</span></button>
        <h2 className="font-display text-lg font-bold text-navy-900">{answers.length} answer{answers.length === 1 ? '' : 's'}</h2>
        <span className="ml-auto"><ReportButton onReport={(r) => { if (!needLogin()) report.mutate({ id: questionId, type: 'question', reason: r }); }} /></span>
      </div>

      <div className="mt-3 space-y-3">
        {answers.map((a) => (
          <div key={a.id} id={`answer-${a.id}`} className={`flex gap-3 rounded-xl border bg-white p-4 ${a.isAccepted ? 'border-green-300 ring-1 ring-green-200' : ''}`}>
            <button onClick={() => { if (!needLogin()) upAns.mutate({ id: a.id }); }} className="flex flex-col items-center text-navy-500 hover:text-teal-600" aria-label="Upvote answer"><ArrowBigUp className="h-5 w-5" /><span className="text-xs font-bold">{a.upvotes}</span></button>
            <div className="min-w-0 flex-1">
              {a.isAccepted && <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700"><CheckCircle2 className="h-3 w-3" /> Accepted answer</span>}
              <p className="whitespace-pre-wrap text-sm text-navy-800">{a.answer}</p>
              <div className="mt-2 flex items-center gap-4">
                {iAsked && !a.isAccepted && !a.isMine && (
                  <button type="button" onClick={() => accept.mutate({ questionId, answerId: a.id })} className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 hover:underline"><CheckCircle2 className="h-3.5 w-3.5" /> Accept this answer</button>
                )}
                {!a.isMine && <ReportButton onReport={(r) => { if (!needLogin()) report.mutate({ id: a.id, type: 'answer', reason: r }); }} />}
              </div>
            </div>
          </div>
        ))}
        {answers.length === 0 && <p className="rounded-xl border border-dashed bg-white py-8 text-center text-navy-700/60">No answers yet. Share what you know.</p>}
      </div>

      <div className="mt-4 rounded-xl border bg-white p-4">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write an answer (plain text). Phone numbers, emails and links are removed automatically." aria-label="Your answer" />
        <Button className="mt-2" size="sm" onClick={send} disabled={answer.isPending}>{answer.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Post answer'}</Button>
      </div>
    </div>
  );
}
