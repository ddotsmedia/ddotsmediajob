'use client';

import Link from 'next/link';
import { toast } from 'sonner';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';

/** "People you may know": mutual connections first, then same industry / emirate. */
export function Suggestions() {
  const utils = trpc.useUtils();
  const q = trpc.networkDiscover.suggestions.useQuery({ limit: 6 });
  const connect = trpc.network.connect.useMutation({
    onSuccess: (r) => { toast.success(r.status === 'connected' ? 'Connected' : 'Request sent'); void utils.networkDiscover.suggestions.invalidate(); void utils.network.myConnections.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  if (!q.data?.length) return null;
  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="mb-2 text-sm font-semibold text-navy-900">People you may know</div>
      <div className="space-y-2">
        {q.data.map((m) => (
          <div key={m.username} className="flex items-center justify-between gap-2 text-sm">
            <div className="min-w-0">
              <Link href={`/talent/${m.username}`} className="font-semibold text-navy-900 hover:underline">{m.name}</Link>
              <div className="truncate text-xs text-navy-700/70">{m.headline}{m.mutual > 0 ? ` · ${m.mutual} mutual connection${m.mutual > 1 ? 's' : ''}` : ''}</div>
            </div>
            <Button size="sm" variant="outline" disabled={connect.isPending} onClick={() => connect.mutate({ username: m.username })}>Connect</Button>
          </div>
        ))}
      </div>
    </div>
  );
}
