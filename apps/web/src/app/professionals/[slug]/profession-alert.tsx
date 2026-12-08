'use client';

import { useState } from 'react';
import { Bell, CheckCircle2, Loader2 } from 'lucide-react';
import { trpc } from '@/trpc/react';

/** Email alert for new jobs matching this profession. */
export function ProfessionAlert({ keywords, label }: { keywords: string; label: string }) {
  const [email, setEmail] = useState('');
  const sub = trpc.alerts.subscribe.useMutation();
  return (
    <div className="rounded-xl border bg-teal-50/60 p-4">
      <h2 className="flex items-center gap-2 font-semibold text-navy-900"><Bell className="h-4 w-4 text-teal-600" /> {label} job alerts</h2>
      {sub.isSuccess ? (
        <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-green-700"><CheckCircle2 className="h-4 w-4" /> Done — check your email.</p>
      ) : (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (email.trim()) sub.mutate({ email: email.trim(), keywords }); }}>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" aria-label="Email for job alerts" className="h-10 min-w-0 flex-1 rounded-lg border bg-white px-3 text-sm outline-none focus:border-teal-500" />
          <button type="submit" disabled={sub.isPending} className="h-10 rounded-lg bg-teal-600 px-3 text-sm font-semibold text-white hover:bg-teal-700">{sub.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Notify me'}</button>
        </form>
      )}
      {sub.isError && <p className="mt-1 text-xs text-red-600">{sub.error.message}</p>}
    </div>
  );
}
