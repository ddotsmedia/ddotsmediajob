// Pure helpers behind the employer dashboard "needs attention" panel and hiring metrics.
// No I/O here so they are unit-testable; the tRPC router feeds them plain rows.

const DAY = 86_400_000;

export type InsightJob = {
  id: string;
  title: string;
  status: string;
  viewCount: number;
  applicationCount: number;
  publishedAt: Date | null;
  expiresAt: Date | null;
  filledAt: Date | null;
  rejectionReason: string | null;
};

export type InsightApp = {
  jobId: string;
  status: string;
  createdAt: Date;
  respondedAt: Date | null;
};

export type AttentionItem = {
  id: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  href: string;
};

export type ChecklistItem = { id: string; label: string; done: boolean; href: string };

const UNREVIEWED = new Set(['applied', 'quick_apply']);

/** Things the employer should act on now, most urgent first. */
export function buildAttention(jobs: InsightJob[], apps: InsightApp[], now: Date = new Date()): AttentionItem[] {
  const items: AttentionItem[] = [];
  const t = now.getTime();

  // Applications nobody has looked at for 2+ days.
  const stale = apps.filter((a) => UNREVIEWED.has(a.status) && !a.respondedAt && t - a.createdAt.getTime() > 2 * DAY);
  if (stale.length) {
    items.push({
      id: 'stale-apps',
      severity: stale.length >= 10 ? 'high' : 'medium',
      title: `${stale.length} application${stale.length === 1 ? '' : 's'} waiting for a response`,
      detail: 'Candidates apply to several jobs at once; a quick reply keeps them engaged.',
      href: '/employer/applications',
    });
  }

  for (const j of jobs) {
    if (j.status === 'rejected') {
      items.push({
        id: `rejected-${j.id}`,
        severity: 'high',
        title: `"${j.title}" was not approved`,
        detail: j.rejectionReason ? `Reason: ${j.rejectionReason}` : 'Edit the job and resubmit it.',
        href: `/employer/jobs/${j.id}/edit`,
      });
      continue;
    }
    if (j.status !== 'active') continue;

    if (j.expiresAt) {
      const left = Math.ceil((j.expiresAt.getTime() - t) / DAY);
      if (left <= 3) {
        items.push({
          id: `expiring-${j.id}`,
          severity: 'high',
          title: `"${j.title}" expires ${left <= 0 ? 'today' : `in ${left} day${left === 1 ? '' : 's'}`}`,
          detail: 'Renew it so it stays visible to candidates.',
          href: '/employer/jobs',
        });
      }
    }

    // Live for 7+ days with plenty of views but no applicants: the listing itself needs work.
    const ageDays = j.publishedAt ? (t - j.publishedAt.getTime()) / DAY : 0;
    if (ageDays >= 7 && j.applicationCount === 0 && j.viewCount >= 20) {
      items.push({
        id: `no-apps-${j.id}`,
        severity: 'medium',
        title: `"${j.title}" has ${j.viewCount} views but no applicants`,
        detail: 'Check the salary, requirements and title; showing the salary range usually helps.',
        href: `/employer/jobs/${j.id}/edit`,
      });
    }
  }

  const rank = { high: 0, medium: 1, low: 2 } as const;
  return items.sort((a, b) => rank[a.severity] - rank[b.severity]);
}

/** Getting-started checklist derived from existing data. */
export function buildChecklist(input: {
  verificationTier: string;
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  respondedApplications: number;
}): ChecklistItem[] {
  return [
    { id: 'company', label: 'Add your company details', done: input.verificationTier !== 'unverified', href: '/employer/onboarding' },
    { id: 'verified', label: 'Get Enhanced verification', done: ['enhanced', 'pro'].includes(input.verificationTier), href: '/employer/onboarding' },
    { id: 'post', label: 'Post your first job', done: input.totalJobs > 0, href: '/employer/post' },
    { id: 'live', label: 'Have a job live', done: input.activeJobs > 0, href: '/employer/jobs' },
    { id: 'respond', label: 'Respond to your first applicant', done: input.respondedApplications > 0, href: '/employer/applications' },
  ];
}

export type HiringMetrics = {
  avgResponseHours: number | null;
  responseRate: number; // % of applications (last 90 days) that got a response
  avgDaysToFill: number | null;
  avgApplicantsPerJob: number;
  viewToApplyRate: number; // % of views that became applications
  topJobs: { id: string; title: string; applicants: number; views: number }[];
};

export function computeHiringMetrics(jobs: InsightJob[], apps: InsightApp[], now: Date = new Date()): HiringMetrics {
  const since = now.getTime() - 90 * DAY;
  const recent = apps.filter((a) => a.createdAt.getTime() >= since);
  const responded = recent.filter((a) => a.respondedAt);

  const waits = responded
    .map((a) => (a.respondedAt as Date).getTime() - a.createdAt.getTime())
    .filter((ms) => ms >= 0);
  const avgResponseHours = waits.length ? Math.round((waits.reduce((s, x) => s + x, 0) / waits.length / 3_600_000) * 10) / 10 : null;

  const fillTimes = jobs
    .filter((j) => j.filledAt && j.publishedAt)
    .map((j) => ((j.filledAt as Date).getTime() - (j.publishedAt as Date).getTime()) / DAY)
    .filter((d) => d >= 0);
  const avgDaysToFill = fillTimes.length ? Math.round((fillTimes.reduce((s, x) => s + x, 0) / fillTimes.length) * 10) / 10 : null;

  const live = jobs.filter((j) => j.publishedAt);
  const views = live.reduce((s, j) => s + j.viewCount, 0);
  const applicants = live.reduce((s, j) => s + j.applicationCount, 0);

  return {
    avgResponseHours,
    responseRate: recent.length ? Math.round((responded.length / recent.length) * 100) : 0,
    avgDaysToFill,
    avgApplicantsPerJob: live.length ? Math.round((applicants / live.length) * 10) / 10 : 0,
    viewToApplyRate: views ? Math.round((applicants / views) * 1000) / 10 : 0,
    topJobs: [...live]
      .sort((a, b) => b.applicationCount - a.applicationCount)
      .slice(0, 5)
      .map((j) => ({ id: j.id, title: j.title, applicants: j.applicationCount, views: j.viewCount })),
  };
}

/** "3h" / "2.5 days" style label for a response time in hours. */
export function formatHours(h: number | null): string {
  if (h == null) return '—';
  if (h < 1) return '<1h';
  if (h < 48) return `${Math.round(h)}h`;
  return `${Math.round((h / 24) * 10) / 10} days`;
}
