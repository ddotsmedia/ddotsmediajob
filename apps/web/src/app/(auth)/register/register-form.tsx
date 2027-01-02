'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { toast } from 'sonner';
import { Loader2, Eye, EyeOff, Check } from 'lucide-react';
import { CATEGORIES, EMIRATES } from '@ddots/shared';
import { trpc } from '@/trpc/react';
import { useFeatureFlag } from '@/context/FeatureFlagsContext';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [role, setRole] = useState<'jobseeker' | 'employer'>(() =>
    searchParams.get('role') === 'employer' || searchParams.get('callbackUrl')?.startsWith('/employer/post') ? 'employer' : 'jobseeker');
  const register = trpc.auth.register.useMutation();
  const createAlert = trpc.alerts.create.useMutation();
  const stats = trpc.jobs.stats.useQuery(undefined, { staleTime: 300_000 });
  const [showPw, setShowPw] = useState(false);
  const [wantAlerts, setWantAlerts] = useState(true);
  const [alertCategory, setAlertCategory] = useState('');
  const [alertEmirate, setAlertEmirate] = useState('');
  const { enabled: networkOn } = useFeatureFlag('network');
  const [wantNetwork, setWantNetwork] = useState(() => searchParams.get('network') === '1'); // unticked unless they came from "Join the network"
  const seekers = stats.data?.totalSeekers ?? 0;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get('email'));
    const password = String(form.get('password'));
    if (form.get('acceptedTerms') !== 'on') return toast.error('Please accept the Terms and Privacy Policy');
    try {
      let ref = searchParams.get('ref') ?? undefined;
      if (!ref && typeof window !== 'undefined') { try { ref = localStorage.getItem('ddots-ref') ?? undefined; } catch { /* ignore */ } }
      await register.mutateAsync({ name: String(form.get('name')), email, password, role, ref, acceptedTerms: true, marketingOptIn: form.get('marketingOptIn') === 'on' });
      if (typeof window !== 'undefined') { try { localStorage.removeItem('ddots-ref'); } catch { /* ignore */ } }
      await signIn('credentials', { email, password, redirect: false });
      // Jobseekers: start their job alert straight away (best-effort, never blocks signup).
      if (role === 'jobseeker' && wantAlerts) {
        await createAlert
          .mutateAsync({ categorySlug: alertCategory || undefined, emirateSlug: alertEmirate || undefined, frequency: 'daily', channel: 'email' })
          .catch(() => {});
      }
      toast.success(role === 'employer' ? 'Account created! Post your first job.' : 'Account created!');
      // Honor callbackUrl (same-origin only) — e.g. guest clicked "Post a Job" → /employer/post.
      // Otherwise send new users through onboarding (role pick + CV upload) before their dashboard.
      const cb = searchParams.get('callbackUrl');
      // Employers go straight to posting their first job; jobseekers through onboarding.
      let dest = cb && cb.startsWith('/') && !cb.startsWith('//') ? cb : role === 'employer' ? '/employer/post' : '/onboarding';
      if (role === 'jobseeker' && networkOn && wantNetwork && dest === '/onboarding') dest = '/onboarding?network=1';
      router.push(dest);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed');
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {(['jobseeker', 'employer'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={cn(
              'rounded-lg border py-2.5 text-sm font-semibold capitalize transition-colors',
              role === r ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-navy-200 text-navy-700 hover:bg-navy-50',
            )}
          >
            {r === 'jobseeker' ? 'Find a Job' : 'Hire Talent'}
          </button>
        ))}
      </div>

      <ul className="space-y-1.5 rounded-lg bg-teal-50/60 p-3 text-sm text-navy-800">
        {(role === 'employer'
          ? ['Post jobs free — no credit card', 'AI writes your job ad from one line', 'Applicants reach you on WhatsApp or email']
          : ['Apply in one click with your saved CV', 'Get new matching jobs by email every day', 'Free AI CV check and interview practice']
        ).map((b) => (
          <li key={b} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />{b}</li>
        ))}
        {role === 'jobseeker' && seekers >= 100 && (
          <li className="pt-1 text-xs text-navy-700/60">Join {seekers.toLocaleString('en-AE')}+ jobseekers already on DdotsMediaJobs.</li>
        )}
      </ul>

      <div className="space-y-1.5">
        <Label htmlFor="name">{role === 'employer' ? 'Company / Your name' : 'Full name'}</Label>
        <Input id="name" name="name" required placeholder={role === 'employer' ? 'Acme LLC' : 'Ahmed Khan'} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required placeholder="you@example.com" autoComplete="email" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input id="password" name="password" type={showPw ? 'text' : 'password'} required minLength={8} placeholder="At least 8 characters" autoComplete="new-password" className="pr-11" />
          <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-navy-700/60 hover:text-navy-900">
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {role === 'jobseeker' && (
        <div className="space-y-2 rounded-lg border border-navy-100 p-3">
          <label className="flex items-start gap-2 text-sm font-medium text-navy-800">
            <input type="checkbox" checked={wantAlerts} onChange={(e) => setWantAlerts(e.target.checked)} className="mt-0.5 h-4 w-4 rounded text-teal-600" />
            <span>Email me new jobs that match</span>
          </label>
          {wantAlerts && (
            <div className="grid grid-cols-2 gap-2">
              <Select aria-label="Job category" value={alertCategory} onChange={(e) => setAlertCategory(e.target.value)}>
                <option value="">Any category</option>
                {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </Select>
              <Select aria-label="Emirate" value={alertEmirate} onChange={(e) => setAlertEmirate(e.target.value)}>
                <option value="">All emirates</option>
                {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
              </Select>
            </div>
          )}
        </div>
      )}

      {role === 'jobseeker' && networkOn && (
        <label className="flex items-start gap-2 rounded-lg border border-teal-200 bg-teal-50/60 p-3 text-sm font-medium text-navy-800">
          <input type="checkbox" checked={wantNetwork} onChange={(e) => setWantNetwork(e.target.checked)} className="mt-0.5 h-4 w-4 rounded text-teal-600" />
          <span>Also join the Professional Network<span className="block text-xs font-normal text-navy-700/70">Next step: add your headline, industry and skills to build your member profile. Phone, email and CV stay private.</span></span>
        </label>
      )}

      <label className="flex items-start gap-2 text-sm text-navy-700">
        <input type="checkbox" name="acceptedTerms" required className="mt-0.5 h-4 w-4 rounded text-teal-600" />
        <span>I accept the <a href="/terms" target="_blank" className="font-semibold text-teal-600 hover:underline">Terms</a> and <a href="/privacy" target="_blank" className="font-semibold text-teal-600 hover:underline">Privacy Policy</a>.</span>
      </label>
      <label className="flex items-start gap-2 text-sm text-navy-700/70">
        <input type="checkbox" name="marketingOptIn" className="mt-0.5 h-4 w-4 rounded text-teal-600" />
        <span>Send me job tips and updates (optional).</span>
      </label>

      <Button type="submit" className="w-full" disabled={register.isPending}>
        {register.isPending && <Loader2 className="animate-spin" />} {role === 'employer' ? 'Create account & post a job' : 'Create account'}
      </Button>
    </form>
  );
}
