'use client';

import Link from 'next/link';
import { toast } from 'sonner';
import { Loader2, Flag } from 'lucide-react';
import { professionBySlug } from '@ddots/shared';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';

/** Forum posts reported by members. 3+ reports hide a post automatically until reviewed here. */
export function ForumReports() {
  const utils = trpc.useUtils();
  const q = trpc.communityHub.adminReportedPosts.useQuery();
  const mod = trpc.communityHub.adminModeratePost.useMutation({ onSuccess: () => { utils.communityHub.adminReportedPosts.invalidate(); toast.success('Updated'); }, onError: (e) => toast.error(e.message) });
  const items = [
    ...(q.data?.questions ?? []).map((x) => ({ id: x.id, type: 'question' as const, text: x.question, reports: x.reportCount, hidden: !x.isApproved, href: `/community/qa/${x.slug}`, profession: x.professionSlug })),
    ...(q.data?.answers ?? []).map((x) => ({ id: x.id, type: 'answer' as const, text: x.answer, reports: x.reportCount, hidden: x.isHidden, href: null, profession: null })),
  ];
  return (
    <section className="mt-10">
      <h2 className="flex items-center gap-2 font-display text-xl font-bold text-navy-900"><Flag className="h-5 w-5 text-red-500" /> Reported forum posts</h2>
      <p className="mt-1 text-sm text-navy-700/60">Posts with 3 or more reports are hidden automatically until you restore them.</p>
      <div className="mt-4 space-y-2">
        {q.isLoading && <Loader2 className="animate-spin text-teal-500" />}
        {!q.isLoading && !items.length && <p className="rounded-xl border border-dashed bg-white p-6 text-center text-sm text-navy-700/60">No reported posts.</p>}
        {items.map((it) => (
          <div key={it.id} className="flex items-start justify-between gap-3 rounded-xl border bg-white p-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="muted">{it.type}</Badge>
                {it.profession && <Badge variant="muted">{professionBySlug(it.profession)?.name ?? it.profession}</Badge>}
                <span className="text-xs font-semibold text-red-600">{it.reports} report{it.reports === 1 ? '' : 's'}</span>
                {it.hidden && <span className="text-xs font-semibold text-navy-700/60">Hidden</span>}
              </div>
              <p className="mt-1 line-clamp-3 text-sm text-navy-800">{it.text}</p>
              {it.href && !it.hidden && <Link href={it.href} className="text-xs text-teal-700 hover:underline">Open thread</Link>}
            </div>
            <div className="flex shrink-0 gap-2">
              {it.hidden
                ? <Button size="sm" variant="outline" onClick={() => mod.mutate({ id: it.id, type: it.type, action: 'restore' })}>Restore</Button>
                : <Button size="sm" variant="outline" onClick={() => mod.mutate({ id: it.id, type: it.type, action: 'hide' })}>Hide</Button>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
