'use client';

import { toast } from 'sonner';
import { Loader2, Check, X } from 'lucide-react';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';

export default function AdminInterviewReviewsPage() {
  const utils = trpc.useUtils();
  const items = trpc.admin.pendingInterviews.useQuery();
  const moderate = trpc.admin.moderateInterview.useMutation({
    onSuccess: () => { utils.admin.pendingInterviews.invalidate(); toast.success('Done'); },
  });

  if (items.isLoading) return <Loader2 className="animate-spin text-teal-500" />;

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-navy-900">Interview Review Moderation</h1>
      <p className="text-navy-700/60">{items.data?.length ?? 0} interview experiences awaiting approval.</p>
      <div className="mt-6 space-y-3">
        {items.data?.length === 0 && <p className="rounded-xl border bg-white p-12 text-center text-navy-700/60">No pending interview experiences.</p>}
        {items.data?.map((r) => (
          <div key={r.id} className="rounded-xl border bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-navy-900">{r.company?.name ?? 'Company'} · {r.jobTitle}</p>
                <p className="text-xs text-navy-700/60">Difficulty {r.difficulty}/5 · {r.experience} · {r.outcome}</p>
                {r.process && <p className="mt-2 whitespace-pre-line text-sm text-navy-700"><b>Process:</b> {r.process}</p>}
                {r.questions && <p className="mt-1 whitespace-pre-line text-sm text-navy-700"><b>Questions:</b> {r.questions}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" onClick={() => moderate.mutate({ id: r.id, approve: true })}><Check /> Approve</Button>
                <Button size="sm" variant="destructive" onClick={() => moderate.mutate({ id: r.id, approve: false })}><X /> Delete</Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
