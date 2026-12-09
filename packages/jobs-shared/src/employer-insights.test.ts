import { describe, it, expect } from 'vitest';
import { buildAttention, buildChecklist, computeHiringMetrics, formatHours, type InsightJob, type InsightApp } from './employer-insights';

const NOW = new Date('2026-12-09T12:00:00Z');
const d = (days: number) => new Date(NOW.getTime() - days * 86_400_000);
const job = (o: Partial<InsightJob>): InsightJob => ({
  id: 'j1', title: 'Chef', status: 'active', viewCount: 0, applicationCount: 0,
  publishedAt: d(10), expiresAt: d(-20), filledAt: null, rejectionReason: null, ...o,
});
const app = (o: Partial<InsightApp>): InsightApp => ({ jobId: 'j1', status: 'applied', createdAt: d(5), respondedAt: null, ...o });

describe('buildAttention', () => {
  it('flags stale unreviewed applications only after 2 days', () => {
    const out = buildAttention([job({})], [app({}), app({ createdAt: d(1) }), app({ respondedAt: d(4) })], NOW);
    expect(out.find((i) => i.id === 'stale-apps')?.title).toMatch(/^1 application waiting/);
  });
  it('flags jobs expiring within 3 days and rejected jobs as high severity', () => {
    const out = buildAttention([job({ expiresAt: d(-2) }), job({ id: 'j2', status: 'rejected', rejectionReason: 'No salary' })], [], NOW);
    expect(out.map((i) => i.id).sort()).toEqual(['expiring-j1', 'rejected-j2']);
    expect(out.every((i) => i.severity === 'high')).toBe(true);
    expect(out.find((i) => i.id === 'rejected-j2')!.detail).toContain('No salary');
  });
  it('flags viewed-but-no-applicant jobs, but not new or low-traffic ones', () => {
    expect(buildAttention([job({ viewCount: 50 })], [], NOW).some((i) => i.id === 'no-apps-j1')).toBe(true);
    expect(buildAttention([job({ viewCount: 5 })], [], NOW)).toHaveLength(0);
    expect(buildAttention([job({ viewCount: 50, publishedAt: d(2) })], [], NOW)).toHaveLength(0);
  });
  it('ignores paused and closed jobs', () => {
    expect(buildAttention([job({ status: 'paused', expiresAt: d(-1), viewCount: 99 })], [], NOW)).toHaveLength(0);
  });
});

describe('buildChecklist', () => {
  it('marks steps from data', () => {
    const c = buildChecklist({ verificationTier: 'basic', totalJobs: 1, activeJobs: 0, totalApplications: 3, respondedApplications: 0 });
    expect(c.map((x) => x.done)).toEqual([true, false, true, false, false]);
  });
});

describe('computeHiringMetrics', () => {
  it('computes response time, rate, fill time and conversion', () => {
    const jobs = [
      job({ id: 'a', viewCount: 100, applicationCount: 10 }),
      job({ id: 'b', viewCount: 100, applicationCount: 20, publishedAt: d(20), filledAt: d(10) }),
    ];
    const apps = [
      app({ createdAt: d(3), respondedAt: new Date(d(3).getTime() + 2 * 3_600_000) }),
      app({ createdAt: d(3), respondedAt: new Date(d(3).getTime() + 4 * 3_600_000) }),
      app({ createdAt: d(3) }),
      app({ createdAt: d(3) }),
    ];
    const m = computeHiringMetrics(jobs, apps, NOW);
    expect(m.avgResponseHours).toBe(3);
    expect(m.responseRate).toBe(50);
    expect(m.avgDaysToFill).toBe(10);
    expect(m.avgApplicantsPerJob).toBe(15);
    expect(m.viewToApplyRate).toBe(15);
    expect(m.topJobs[0]!.id).toBe('b');
  });
  it('handles an empty account', () => {
    const m = computeHiringMetrics([], [], NOW);
    expect(m).toMatchObject({ avgResponseHours: null, responseRate: 0, avgDaysToFill: null, avgApplicantsPerJob: 0, viewToApplyRate: 0, topJobs: [] });
  });
  it('ignores applications older than 90 days', () => {
    expect(computeHiringMetrics([], [app({ createdAt: d(120), respondedAt: d(119) })], NOW).responseRate).toBe(0);
  });
});

describe('formatHours', () => {
  it('formats', () => {
    expect(formatHours(null)).toBe('—');
    expect(formatHours(0.4)).toBe('<1h');
    expect(formatHours(5.2)).toBe('5h');
    expect(formatHours(72)).toBe('3 days');
  });
});
