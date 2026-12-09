import type { MetadataRoute } from 'next';
import { db, jobs, blogPosts, communityQa, eq, desc, and, or, isNull, gt, gte } from '@ddots/db';
import { CATEGORIES, EMIRATES, PROFESSIONS, SITE } from '@ddots/shared';
import { rolePageStaticParams } from './jobs/[slug]/role-jobs';
import { areaStaticParams } from './jobs-in/[emirate]/areas';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url;

  const staticRoutes: MetadataRoute.Sitemap = [
    '',
    '/jobs',
    '/companies',
    '/salary-guide',
    '/whatsapp-groups',
    '/community',
    '/events',
    '/assessments',
    '/success-stories',
    '/market-insights',
    '/blog',
    '/cv-builder',
  ].map((path) => ({ url: `${base}${path}`, changeFrequency: path === '/cv-builder' ? 'weekly' : 'daily', priority: path === '' ? 1 : 0.8 }));

  const toolRoutes: MetadataRoute.Sitemap = [
    '/golden-visa-checker',
    '/wps-calculator',
    '/cost-of-living',
    '/nafis-guide',
    '/visa-guide',
    '/jobs/freezone',
    '/jobs/remote',
    '/jobs/visa-provided',
    '/jobs/walk-in-interview-dubai',
    '/jobs/urgent-hiring-uae',
    '/jobs/fresher-jobs-uae',
    '/jobs/part-time-jobs-uae',
    '/jobs/female-jobs-uae',
    '/jobs/accommodation-provided-uae',
    '/jobs/gulf-jobs',
    '/jobs/jobs-for-indians-in-uae',
    '/jobs/jobs-for-filipinos-in-dubai',
    '/jobs/jobs-for-pakistanis-in-uae',
    '/jobs/part-time-jobs-dubai',
    '/jobs/part-time-jobs-abu-dhabi',
    '/jobs/fresher-jobs-dubai',
    '/jobs/urgent-job-vacancies-dubai',
    '/resources/relocation-advisor',
    '/resources',
    '/resources/how-to-find-a-job-in-uae',
    '/resources/job-on-visit-visa-uae',
    '/resources/government-jobs-uae',
    '/resources/labour-rights',
    '/resources/uae-labour-law',
    '/resources/medical-licence-uae',
    '/resources/mohre-complaint',
    '/resources/unemployment-insurance-uae',
    '/tools/gratuity-calculator',
    '/tools/leave-salary-calculator',
    '/tools/overtime-calculator',
    '/tools/career-transition',
    '/tools/negotiation-simulator',
    '/tools/ai-resume-builder',
    '/tools/ats-checker',
    '/tools/job-description-generator',
    '/tools/ai-mock-interview',
    '/tools/salary-calculator',
  ].map((path) => ({ url: `${base}${path}`, changeFrequency: 'weekly', priority: 0.6 }));

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORIES.map((c) => ({
    url: `${base}/category/${c.slug}`,
    changeFrequency: 'daily',
    priority: 0.7,
  }));

  const emirateRoutes: MetadataRoute.Sitemap = EMIRATES.map((e) => ({
    url: `${base}/jobs-in/${e.slug}`,
    changeFrequency: 'daily',
    priority: 0.7,
  }));

  const [activeJobs, posts, comps, threads] = await Promise.all([
    db.query.jobs.findMany({
      // Same rule as the public listings: active and not past expiry.
      where: and(eq(jobs.status, 'active'), or(isNull(jobs.expiresAt), gt(jobs.expiresAt, new Date()))),
      columns: { slug: true, publishedAt: true, createdAt: true },
      orderBy: [desc(jobs.publishedAt)],
      limit: 5000,
    }).catch(() => []),
    db.query.blogPosts.findMany({
      where: eq(blogPosts.isPublished, true),
      columns: { slug: true, updatedAt: true },
    }).catch(() => []),
    db.query.companies.findMany({ columns: { slug: true } }).catch(() => []),
    // Forum threads with at least one answer (unanswered threads are thin content).
    db.query.communityQa.findMany({
      where: and(eq(communityQa.isApproved, true), gte(communityQa.answerCount, 1)),
      columns: { slug: true, createdAt: true },
      orderBy: [desc(communityQa.createdAt)],
      limit: 5000,
    }).catch(() => []),
  ]);

  const professionRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/professionals`, changeFrequency: 'daily', priority: 0.7 },
    ...PROFESSIONS.map((p) => ({ url: `${base}/professionals/${p.slug}`, changeFrequency: 'daily' as const, priority: 0.8 })),
  ];
  const threadRoutes: MetadataRoute.Sitemap = threads.map((t) => ({ url: `${base}/community/qa/${t.slug}`, lastModified: t.createdAt, changeFrequency: 'weekly', priority: 0.5 }));

  const jobRoutes: MetadataRoute.Sitemap = activeJobs.map((j) => ({
    url: `${base}/jobs/${j.slug}`,
    // updatedAt is bumped by background syncs, so it is not a real content change date.
    lastModified: j.publishedAt ?? j.createdAt,
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  const blogRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${base}/blog/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.5,
  }));

  const companyRoutes: MetadataRoute.Sitemap = comps.map((c) => ({
    url: `${base}/companies/${c.slug}`,
    changeFrequency: 'weekly',
    priority: 0.5,
  }));

  const ROLE_SLUGS = ['it', 'healthcare', 'finance', 'sales', 'construction', 'hospitality', 'driving', 'education', 'admin', 'manufacturing', 'security', 'beauty'];
  const roleEmirateRoutes: MetadataRoute.Sitemap = ROLE_SLUGS.flatMap((c) =>
    EMIRATES.map((e) => ({ url: `${base}/jobs/${c}-jobs-in-${e.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
  );

  const salaryRoutes: MetadataRoute.Sitemap = ROLE_SLUGS.flatMap((c) =>
    EMIRATES.map((e) => ({ url: `${base}/salary/${c}-salary-in-${e.slug}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
  );

  const interviewRoutes: MetadataRoute.Sitemap = ROLE_SLUGS.map((c) => ({
    url: `${base}/interview-questions/${c}-in-uae`,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  const roleJobRoutes: MetadataRoute.Sitemap = rolePageStaticParams().map((p) => ({
    url: `${base}/jobs/${p.slug}`,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  const areaRoutes: MetadataRoute.Sitemap = areaStaticParams().map((a) => ({
    url: `${base}/jobs-in/${a.emirate}`,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...toolRoutes, ...categoryRoutes, ...emirateRoutes, ...areaRoutes, ...roleEmirateRoutes, ...roleJobRoutes, ...salaryRoutes, ...interviewRoutes, ...jobRoutes, ...blogRoutes, ...companyRoutes, ...professionRoutes, ...threadRoutes];
}
