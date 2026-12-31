import Link from 'next/link';
import { Check, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PLATFORM_STATS } from '@/config/platform-stats';

const POINTS = ['Free to post — always', 'AI writes your job description', 'Reach jobseekers across all 7 emirates', 'Broadcast to 120,000+ WhatsApp members'];


const TRUST = ['🔒 Verified Employers', '⚡ Post in 60 sec', '📱 WhatsApp Reach'];

export function EmployerCTA({ activeJobs }: { activeJobs: number | null }) {
  // Real numbers only: live job count from the DB, WhatsApp reach from the shared config.
  const STATS = [
    { n: `${Math.round(PLATFORM_STATS.totalMemberships / 1000)}K+`, l: 'WhatsApp members' },
    { n: activeJobs == null ? '—' : String(activeJobs), l: 'Active Jobs' },
    { n: '7', l: 'Emirates' },
  ];
  return (
    <section className="bg-[#083B3A]">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 md:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl font-bold text-white md:text-3xl">Hire the Right Talent, Faster</h2>
          <ul className="mt-5 space-y-2.5">
            {POINTS.map((p) => (
              <li key={p} className="flex items-center gap-2 text-sm text-white/85">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2E8E97]"><Check className="h-3 w-3 text-white" /></span>
                {p}
              </li>
            ))}
          </ul>
          <Button asChild className="mt-6 bg-[#F9733A] font-bold text-white hover:bg-[#e2652f]">
            <Link href="/employer/post">Post a Job Free <ArrowRight className="h-4 w-4" /></Link>
          </Button>
          <p className="mt-3 text-xs text-white/55">No credit card · Free account takes 1 minute</p>
        </div>

        {/* Social-proof panel */}
        <div className="w-full rounded-xl border border-teal-800 bg-[#0a2a2b] p-6">
          {/* Stat cards */}
          <div className="grid grid-cols-3 gap-3">
            {STATS.map((s) => (
              <div key={s.l} className="rounded-lg bg-white/5 px-2 py-3 text-center">
                <div className="font-display text-xl font-bold text-[#39b7bf]">{s.n}</div>
                <div className="mt-0.5 text-xs text-white/70">{s.l}</div>
              </div>
            ))}
          </div>

          {/* Trust badges */}
          <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-white/10 pt-4 text-xs text-slate-400">
            {TRUST.map((t, i) => (
              <span key={t} className="flex items-center gap-2">
                {i > 0 && <span className="text-slate-600">·</span>}
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
