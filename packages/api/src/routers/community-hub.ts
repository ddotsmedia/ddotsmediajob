import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import {
  whatsappGroups,
  groupJobBlasts,
  volunteerStats,
  jobs,
  users,
  referralCodes,
  referrals,
  communityQa,
  communityQaAnswers,
  communityQaReactions,
  salaryPolls,
  salaryPollResponses,
  mentorProfiles,
  mentorRequests,
  communityEvents,
  communityEventRsvps,
  groupSuccessStories,
  scamReports,
  eq,
  and,
  desc,
  sql,
  gte,
  count,
} from '@ddots/db';
import { slugify, formatSalary, emirateBySlug, PROFESSION_SLUGS, FORUM_TOPIC_SLUGS } from '@ddots/shared';
import { router, publicProcedure, protectedProcedure, adminProcedure } from '../trpc';
import { structured, MODEL_FAST } from '../lib/anthropic';
import { wrapUserContent, enforceRateLimit } from '../lib/security';
import { notify } from '../lib/helpers';

function groupSlug(g: { slug: string | null; name: string }) {
  return g.slug ?? slugify(g.name);
}

/** Strip phone numbers, emails and links from public forum posts (anti-scam / privacy). */
function scrubContact(text: string) {
  return text
    .replace(/\+?\d[\d\s-]{7,}\d/g, '[removed]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[removed]')
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, '[link removed]');
}

const REPORT_HIDE_THRESHOLD = 3;

/** Record a vote/report once per user per post. Returns true only the first time. */
async function react(db: typeof import('@ddots/db').db, userId: string, targetId: string, kind: 'vote' | 'report', reason?: string) {
  const rows = await db.insert(communityQaReactions).values({ userId, targetId, kind, reason }).onConflictDoNothing().returning({ t: communityQaReactions.targetId });
  return rows.length > 0;
}

export const communityHubRouter = router({
  // ── Phase 1: group directory ────────────────────────────
  getGroups: publicProcedure.input(z.object({ category: z.string().optional(), q: z.string().max(80).optional() }).optional()).query(async ({ ctx, input }) => {
    const conds = [eq(whatsappGroups.isActive, true)];
    if (input?.category) conds.push(eq(whatsappGroups.categorySlug, input.category));
    const rows = await ctx.db.query.whatsappGroups.findMany({ where: and(...conds), orderBy: [desc(whatsappGroups.memberCount)], limit: 200 });
    const filtered = input?.q ? rows.filter((r) => r.name.toLowerCase().includes(input.q!.toLowerCase())) : rows;
    return filtered.map((g) => ({ ...g, slug: groupSlug(g) }));
  }),

  getGroup: publicProcedure.input(z.object({ slug: z.string().max(120) })).query(async ({ ctx, input }) => {
    let group = await ctx.db.query.whatsappGroups.findFirst({ where: eq(whatsappGroups.slug, input.slug) });
    if (!group) {
      const all = await ctx.db.query.whatsappGroups.findMany({ where: eq(whatsappGroups.isActive, true), limit: 300 });
      group = all.find((g) => groupSlug(g) === input.slug);
    }
    if (!group) throw new TRPCError({ code: 'NOT_FOUND' });
    const recentBlasts = await ctx.db
      .select({ jobId: groupJobBlasts.jobId, sentAt: groupJobBlasts.sentAt, title: jobs.title, slug: jobs.slug, salaryMin: jobs.salaryMin, salaryMax: jobs.salaryMax, salaryPeriod: jobs.salaryPeriod, salaryHidden: jobs.salaryHidden })
      .from(groupJobBlasts)
      .leftJoin(jobs, eq(jobs.id, groupJobBlasts.jobId))
      .where(eq(groupJobBlasts.groupId, group.id))
      .orderBy(desc(groupJobBlasts.sentAt))
      .limit(10);
    return { group: { ...group, slug: groupSlug(group) }, recentBlasts };
  }),

  /** Latest jobs in the group's category (the live "feed" when no blasts logged). */
  groupJobFeed: publicProcedure.input(z.object({ slug: z.string().max(120) })).query(async ({ ctx, input }) => {
    const all = await ctx.db.query.whatsappGroups.findMany({ where: eq(whatsappGroups.isActive, true), limit: 300 });
    const group = all.find((g) => groupSlug(g) === input.slug || g.slug === input.slug);
    if (!group?.categorySlug) return [];
    return ctx.db.query.jobs.findMany({ where: and(eq(jobs.status, 'active'), eq(jobs.categorySlug, group.categorySlug)), orderBy: [desc(jobs.publishedAt)], limit: 10, with: { company: { columns: { name: true } } } });
  }),

  /** Group leaderboards: most jobs shared, most hires, most members. */
  groupLeaderboard: publicProcedure.query(async ({ ctx }) => {
    const map = (g: { id: string; name: string; slug: string | null; jobsSharedCount: number; hiresCount: number; memberCount: number }) =>
      ({ id: g.id, name: g.name, slug: groupSlug(g), jobsShared: g.jobsSharedCount, hires: g.hiresCount, members: g.memberCount });
    const [mostJobs, mostHires, mostMembers] = await Promise.all([
      ctx.db.query.whatsappGroups.findMany({ where: eq(whatsappGroups.isActive, true), orderBy: [desc(whatsappGroups.jobsSharedCount)], limit: 10 }),
      ctx.db.query.whatsappGroups.findMany({ where: eq(whatsappGroups.isActive, true), orderBy: [desc(whatsappGroups.hiresCount)], limit: 10 }),
      ctx.db.query.whatsappGroups.findMany({ where: eq(whatsappGroups.isActive, true), orderBy: [desc(whatsappGroups.memberCount)], limit: 10 }),
    ]);
    return { mostJobs: mostJobs.map(map), mostHires: mostHires.map(map), mostMembers: mostMembers.map(map) };
  }),

  directoryStats: publicProcedure.query(async ({ ctx }) => {
    const [g, blastWeek] = await Promise.all([
      ctx.db.select({ groups: count(), members: sql<number>`coalesce(sum(${whatsappGroups.memberCount}),0)::int` }).from(whatsappGroups).where(eq(whatsappGroups.isActive, true)),
      ctx.db.select({ n: count() }).from(groupJobBlasts).where(gte(groupJobBlasts.sentAt, sql`now() - interval '7 days'`)),
    ]);
    return { groups: Number(g[0]?.groups ?? 0), members: Number(g[0]?.members ?? 0), jobsThisWeek: Number(blastWeek[0]?.n ?? 0) };
  }),

  /** Volunteer/admin logs a blast. Rate limit: 1 per job per group per 24h. */
  logBlast: protectedProcedure
    .input(z.object({ groupId: z.string().uuid(), jobId: z.string().uuid(), message: z.string().max(2000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const recent = await ctx.db.select({ n: count() }).from(groupJobBlasts).where(and(eq(groupJobBlasts.groupId, input.groupId), eq(groupJobBlasts.jobId, input.jobId), gte(groupJobBlasts.sentAt, sql`now() - interval '24 hours'`)));
      if (Number(recent[0]?.n ?? 0) > 0) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'This job was already blasted to this group in the last 24h.' });
      await ctx.db.insert(groupJobBlasts).values({ groupId: input.groupId, jobId: input.jobId, blasterId: ctx.session.user.id, message: input.message });
      await ctx.db.update(whatsappGroups).set({ jobsSharedCount: sql`${whatsappGroups.jobsSharedCount} + 1`, lastBlastedAt: new Date() }).where(eq(whatsappGroups.id, input.groupId));
      // Volunteer points: +10 per blast (event-log row).
      await ctx.db.insert(volunteerStats).values({ userId: ctx.session.user.id, groupId: input.groupId, month: sql`date_trunc('month', now())` as never, jobsShared: 1, points: 10 });
      return { ok: true };
    }),

  /** Build a ready-to-paste WhatsApp blast message for a job + group. */
  generateBlastMessage: protectedProcedure
    .input(z.object({ jobId: z.string().uuid(), groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [job, group] = await Promise.all([
        ctx.db.query.jobs.findFirst({ where: eq(jobs.id, input.jobId), with: { company: { columns: { name: true } } } }),
        ctx.db.query.whatsappGroups.findFirst({ where: eq(whatsappGroups.id, input.groupId) }),
      ]);
      if (!job || !group) throw new TRPCError({ code: 'NOT_FOUND' });
      const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ddotsmediajobs.com';
      const pay = formatSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, job.salaryHidden);
      const em = emirateBySlug(job.emirateSlug)?.name ?? job.emirateSlug;
      const lines = [
        `🚨 *New Job Alert* | ${group.name}`,
        `📋 ${job.title}`,
        job.company?.name ? `🏢 ${job.company.name}` : '',
        `📍 ${em}`,
        `💰 ${pay}`,
        job.visaProvided ? '✅ Visa provided' : '',
        `📲 Apply free: ${site}/jobs/${job.slug}`,
        `👥 Shared by DdotsMediaJobs`,
      ].filter(Boolean);
      return { message: lines.join('\n') };
    }),

  /** Current volunteer's stats + rank. */
  myVolunteerStats: protectedProcedure.query(async ({ ctx }) => {
    const mine = await ctx.db.select({ points: sql<number>`coalesce(sum(${volunteerStats.points}),0)::int`, jobsShared: sql<number>`coalesce(sum(${volunteerStats.jobsShared}),0)::int` }).from(volunteerStats).where(eq(volunteerStats.userId, ctx.session.user.id));
    const monthPoints = await ctx.db.select({ points: sql<number>`coalesce(sum(${volunteerStats.points}),0)::int` }).from(volunteerStats).where(and(eq(volunteerStats.userId, ctx.session.user.id), gte(volunteerStats.month, sql`date_trunc('month', now())` as never)));
    return { totalPoints: Number(mine[0]?.points ?? 0), jobsShared: Number(mine[0]?.jobsShared ?? 0), monthPoints: Number(monthPoints[0]?.points ?? 0) };
  }),

  /** Top volunteers by points (this month). */
  volunteerLeaderboard: publicProcedure.input(z.object({ period: z.enum(['month', 'all']).default('month') }).optional()).query(async ({ ctx, input }) => {
    const period = input?.period ?? 'month';
    const where = period === 'month' ? gte(volunteerStats.month, sql`date_trunc('month', now())` as never) : undefined;
    const q = ctx.db.select({ userId: volunteerStats.userId, name: users.name, points: sql<number>`sum(${volunteerStats.points})::int`, jobsShared: sql<number>`sum(${volunteerStats.jobsShared})::int` }).from(volunteerStats).leftJoin(users, eq(users.id, volunteerStats.userId)).groupBy(volunteerStats.userId, users.name).orderBy(desc(sql`sum(${volunteerStats.points})`)).limit(10);
    return where ? q.where(where) : q;
  }),

  /** My assigned groups (volunteer). */
  myGroups: protectedProcedure.query(({ ctx }) =>
    ctx.db.query.whatsappGroups.findMany({ where: eq(whatsappGroups.volunteerId, ctx.session.user.id), orderBy: [desc(whatsappGroups.memberCount)] }),
  ),

  // ── Admin: volunteer management ─────────────────────────
  adminListVolunteers: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({ id: whatsappGroups.id, name: whatsappGroups.name, volunteerId: whatsappGroups.volunteerId, volunteerName: users.name, jobsShared: whatsappGroups.jobsSharedCount })
      .from(whatsappGroups)
      .leftJoin(users, eq(users.id, whatsappGroups.volunteerId))
      .where(eq(whatsappGroups.isActive, true))
      .orderBy(desc(whatsappGroups.memberCount));
    return rows;
  }),

  adminAssignVolunteer: adminProcedure.input(z.object({ groupId: z.string().uuid(), userId: z.string().uuid().nullable() })).mutation(async ({ ctx, input }) => {
    await ctx.db.update(whatsappGroups).set({ volunteerId: input.userId }).where(eq(whatsappGroups.id, input.groupId));
    if (input.userId) await ctx.db.update(users).set({ role: 'volunteer' }).where(and(eq(users.id, input.userId), eq(users.role, 'jobseeker')));
    return { ok: true };
  }),

  // ── Phase 3: referrals ──────────────────────────────────
  myReferralCode: protectedProcedure.mutation(async ({ ctx }) => {
    const existing = await ctx.db.query.referralCodes.findFirst({ where: eq(referralCodes.userId, ctx.session.user.id) });
    if (existing) return existing;
    const code = `DDJ-${randomBytes(4).toString('hex').slice(0, 6).toUpperCase()}`;
    const [row] = await ctx.db.insert(referralCodes).values({ userId: ctx.session.user.id, code }).onConflictDoNothing().returning();
    return row ?? (await ctx.db.query.referralCodes.findFirst({ where: eq(referralCodes.userId, ctx.session.user.id) }));
  }),

  referralStats: protectedProcedure.query(async ({ ctx }) => {
    const code = await ctx.db.query.referralCodes.findFirst({ where: eq(referralCodes.userId, ctx.session.user.id) });
    const convs = await ctx.db.select({ n: count() }).from(referrals).where(and(eq(referrals.referrerId, ctx.session.user.id), eq(referrals.converted, true)));
    return { code: code?.code ?? null, clicks: code?.totalClicks ?? 0, conversions: Number(convs[0]?.n ?? 0) };
  }),

  trackReferralClick: publicProcedure.input(z.object({ code: z.string().max(20) })).mutation(async ({ ctx, input }) => {
    await ctx.db.update(referralCodes).set({ totalClicks: sql`${referralCodes.totalClicks} + 1` }).where(eq(referralCodes.code, input.code));
    const owner = await ctx.db.query.referralCodes.findFirst({ where: eq(referralCodes.code, input.code) });
    return { valid: !!owner };
  }),

  referralLeaderboard: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.select({ code: referralCodes.code, clicks: referralCodes.totalClicks, conversions: referralCodes.totalConversions }).from(referralCodes).orderBy(desc(referralCodes.totalConversions)).limit(10);
    return rows;
  }),

  // ── Phase 5: Q&A ────────────────────────────────────────
  createQuestion: protectedProcedure
    .input(z.object({
      categorySlug: z.string().max(40).optional(),
      professionSlug: z.enum(PROFESSION_SLUGS as [string, ...string[]]).optional(),
      topic: z.enum(FORUM_TOPIC_SLUGS).optional(),
      question: z.string().min(20).max(300),
      details: z.string().max(3000).optional(),
      isAnonymous: z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      await enforceRateLimit(`qa:ask:${ctx.session.user.id}`, 5, 86400); // 5 questions/day per user
      const clean = scrubContact(input.question);
      const details = input.details?.trim() ? scrubContact(input.details.trim()) : null;
      const slug = `${slugify(clean).slice(0, 60)}-${randomBytes(3).toString('hex')}`;
      const [row] = await ctx.db.insert(communityQa).values({
        slug, categorySlug: input.categorySlug, professionSlug: input.professionSlug, topic: input.topic,
        userId: ctx.session.user.id, question: clean, details, isAnonymous: input.isAnonymous,
      }).returning();
      return row;
    }),

  getQuestions: publicProcedure
    .input(z.object({
      category: z.string().optional(),
      profession: z.string().max(40).optional(),
      topic: z.string().max(30).optional(),
      filter: z.enum(['all', 'unanswered', 'top', 'recent']).default('recent'),
      limit: z.number().int().min(1).max(50).default(50),
    }).optional())
    .query(async ({ ctx, input }) => {
      const conds = [eq(communityQa.isApproved, true)];
      if (input?.category) conds.push(eq(communityQa.categorySlug, input.category));
      if (input?.profession) conds.push(eq(communityQa.professionSlug, input.profession));
      if (input?.topic) conds.push(eq(communityQa.topic, input.topic));
      if (input?.filter === 'unanswered') conds.push(eq(communityQa.isAnswered, false));
      const order = input?.filter === 'top' ? [desc(communityQa.upvotes), desc(communityQa.createdAt)] : [desc(communityQa.createdAt)];
      return ctx.db.query.communityQa.findMany({
        where: and(...conds), orderBy: order, limit: input?.limit ?? 50,
        columns: { userId: false, reportCount: false },
      });
    }),

  /** Thread + answer counts per profession for the /professionals index. */
  professionStats: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({ slug: communityQa.professionSlug, threads: count(), answers: sql<number>`coalesce(sum(${communityQa.answerCount}), 0)::int` })
      .from(communityQa)
      .where(and(eq(communityQa.isApproved, true), sql`${communityQa.professionSlug} is not null`))
      .groupBy(communityQa.professionSlug);
    return Object.fromEntries(rows.map((r) => [r.slug!, { threads: Number(r.threads), answers: Number(r.answers) }]));
  }),

  getQuestion: publicProcedure.input(z.object({ slug: z.string().max(200) })).query(async ({ ctx, input }) => {
    const q = await ctx.db.query.communityQa.findFirst({ where: eq(communityQa.slug, input.slug) });
    if (!q || !q.isApproved) throw new TRPCError({ code: 'NOT_FOUND' });
    const rows = await ctx.db.query.communityQaAnswers.findMany({
      where: and(eq(communityQaAnswers.questionId, q.id), eq(communityQaAnswers.isHidden, false)),
      orderBy: [desc(communityQaAnswers.isAccepted), desc(communityQaAnswers.upvotes), communityQaAnswers.createdAt],
    });
    const viewer = ctx.session?.user?.id;
    // Never expose author ids publicly; only tell the viewer which posts are theirs.
    const { userId: qAuthor, reportCount: _qr, ...question } = q;
    const answers = rows.map(({ userId, reportCount: _r, ...a }) => ({ ...a, isMine: !!viewer && userId === viewer }));
    return { question: { ...question, isMine: !!viewer && qAuthor === viewer }, answers };
  }),

  answerQuestion: protectedProcedure.input(z.object({ questionId: z.string().uuid(), answer: z.string().min(2).max(3000) })).mutation(async ({ ctx, input }) => {
    await enforceRateLimit(`qa:answer:${ctx.session.user.id}`, 30, 86400); // 30 answers/day per user
    const q = await ctx.db.query.communityQa.findFirst({ where: eq(communityQa.id, input.questionId), columns: { id: true, isApproved: true } });
    if (!q || !q.isApproved) throw new TRPCError({ code: 'NOT_FOUND' });
    const clean = scrubContact(input.answer);
    const [row] = await ctx.db.insert(communityQaAnswers).values({ questionId: input.questionId, userId: ctx.session.user.id, answer: clean }).returning();
    await ctx.db.update(communityQa).set({ answerCount: sql`${communityQa.answerCount} + 1`, isAnswered: true }).where(eq(communityQa.id, input.questionId));
    return { id: row!.id };
  }),

  // One vote per user per post (previously unlimited).
  upvoteQuestion: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    if (await react(ctx.db, ctx.session.user.id, input.id, 'vote')) {
      await ctx.db.update(communityQa).set({ upvotes: sql`${communityQa.upvotes} + 1` }).where(eq(communityQa.id, input.id));
    }
    return { ok: true };
  }),

  upvoteAnswer: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    if (await react(ctx.db, ctx.session.user.id, input.id, 'vote')) {
      await ctx.db.update(communityQaAnswers).set({ upvotes: sql`${communityQaAnswers.upvotes} + 1` }).where(eq(communityQaAnswers.id, input.id));
    }
    return { ok: true };
  }),

  /** Question author marks the answer that solved it (moves it to the top). */
  acceptAnswer: protectedProcedure.input(z.object({ questionId: z.string().uuid(), answerId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const q = await ctx.db.query.communityQa.findFirst({ where: eq(communityQa.id, input.questionId), columns: { id: true, userId: true } });
    if (!q || q.userId !== ctx.session.user.id) throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the person who asked can accept an answer.' });
    const ans = await ctx.db.query.communityQaAnswers.findFirst({ where: and(eq(communityQaAnswers.id, input.answerId), eq(communityQaAnswers.questionId, q.id)), columns: { id: true } });
    if (!ans) throw new TRPCError({ code: 'NOT_FOUND' });
    await ctx.db.update(communityQaAnswers).set({ isAccepted: false }).where(eq(communityQaAnswers.questionId, q.id));
    await ctx.db.update(communityQaAnswers).set({ isAccepted: true }).where(eq(communityQaAnswers.id, ans.id));
    await ctx.db.update(communityQa).set({ acceptedAnswerId: ans.id }).where(eq(communityQa.id, q.id));
    return { ok: true };
  }),

  /** Community moderation: 3 reports from different users hide a post until an admin reviews it. */
  reportPost: protectedProcedure
    .input(z.object({ id: z.string().uuid(), type: z.enum(['question', 'answer']), reason: z.enum(['spam', 'scam', 'abusive', 'off-topic', 'personal-info']) }))
    .mutation(async ({ ctx, input }) => {
      await enforceRateLimit(`qa:report:${ctx.session.user.id}`, 20, 86400);
      if (!(await react(ctx.db, ctx.session.user.id, input.id, 'report', input.reason))) return { ok: true };
      if (input.type === 'question') {
        const [r] = await ctx.db.update(communityQa).set({ reportCount: sql`${communityQa.reportCount} + 1` }).where(eq(communityQa.id, input.id)).returning({ n: communityQa.reportCount });
        if (r && r.n >= REPORT_HIDE_THRESHOLD) await ctx.db.update(communityQa).set({ isApproved: false }).where(eq(communityQa.id, input.id));
      } else {
        const [r] = await ctx.db.update(communityQaAnswers).set({ reportCount: sql`${communityQaAnswers.reportCount} + 1` }).where(eq(communityQaAnswers.id, input.id)).returning({ n: communityQaAnswers.reportCount });
        if (r && r.n >= REPORT_HIDE_THRESHOLD) await ctx.db.update(communityQaAnswers).set({ isHidden: true }).where(eq(communityQaAnswers.id, input.id));
      }
      return { ok: true };
    }),

  /** Admin: posts hidden by reports, to restore or leave hidden. */
  adminReportedPosts: adminProcedure.query(async ({ ctx }) => {
    const questions = await ctx.db.query.communityQa.findMany({ where: sql`${communityQa.reportCount} > 0`, orderBy: [desc(communityQa.reportCount)], limit: 100 });
    const answers = await ctx.db.query.communityQaAnswers.findMany({ where: sql`${communityQaAnswers.reportCount} > 0`, orderBy: [desc(communityQaAnswers.reportCount)], limit: 100 });
    return { questions, answers };
  }),

  adminModeratePost: adminProcedure
    .input(z.object({ id: z.string().uuid(), type: z.enum(['question', 'answer']), action: z.enum(['restore', 'hide']) }))
    .mutation(async ({ ctx, input }) => {
      const visible = input.action === 'restore';
      if (input.type === 'question') await ctx.db.update(communityQa).set({ isApproved: visible, ...(visible ? { reportCount: 0 } : {}) }).where(eq(communityQa.id, input.id));
      else await ctx.db.update(communityQaAnswers).set({ isHidden: !visible, ...(visible ? { reportCount: 0 } : {}) }).where(eq(communityQaAnswers.id, input.id));
      return { ok: true };
    }),

  // ── Phase 11: anti-scam job checker ─────────────────────
  checkJobScam: publicProcedure.input(z.object({ text: z.string().min(15).max(4000) })).mutation(async ({ input }) => {
    const TOOL = {
      name: 'scam_check',
      description: 'Assess UAE job-posting scam risk.',
      input_schema: {
        type: 'object' as const,
        properties: {
          risk: { type: 'string', enum: ['safe', 'caution', 'scam'] },
          score: { type: 'integer', description: '0 (safe) - 100 (definite scam)' },
          flags: { type: 'array', items: { type: 'string' } },
          recommendation: { type: 'string' },
        },
        required: ['risk', 'score', 'flags', 'recommendation'],
      },
    };
    // Note: pasted text is never stored unless the user explicitly reports it.
    return structured<{ risk: string; score: number; flags: string[]; recommendation: string }>(
      'You detect UAE job scams. Flag upfront fees, missing company, personal/overseas numbers, unrealistic salary, requests for passport/bank details, urgency pressure, poor grammar. Reward verifiable company, realistic salary, +971 numbers, official domains. Call scam_check.',
      wrapUserContent(input.text),
      TOOL as never,
      { model: MODEL_FAST, maxTokens: 600 },
    );
  }),

  reportScam: publicProcedure.input(z.object({ text: z.string().max(4000), source: z.string().max(60).optional(), riskScore: z.number().int().optional(), flags: z.array(z.string()).optional() })).mutation(async ({ ctx, input }) => {
    await ctx.db.insert(scamReports).values({ text: input.text.slice(0, 4000), source: input.source, riskScore: input.riskScore, flags: input.flags ?? [], reporterId: ctx.session?.user?.id ?? null });
    return { ok: true };
  }),

  // ── Phase 6: salary polls ───────────────────────────────
  createPoll: adminProcedure
    .input(z.object({ question: z.string().min(5).max(300), options: z.array(z.string().min(1).max(120)).min(2).max(6), categorySlug: z.string().max(40).optional(), emirate: z.string().max(40).optional(), durationDays: z.number().int().min(1).max(60).default(7) }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db.insert(salaryPolls).values({
        question: input.question, options: input.options, categorySlug: input.categorySlug, emirate: input.emirate,
        startsAt: new Date(), endsAt: new Date(Date.now() + input.durationDays * 86_400_000), publishedAt: new Date(),
      }).returning();
      return row;
    }),

  adminListPolls: adminProcedure.query(({ ctx }) => ctx.db.query.salaryPolls.findMany({ orderBy: [desc(salaryPolls.createdAt)], limit: 100 })),

  /** Latest active poll for a category/emirate (with results + whether I voted). */
  activePoll: publicProcedure.input(z.object({ category: z.string().optional(), emirate: z.string().optional() }).optional()).query(async ({ ctx, input }) => {
    const conds = [sql`${salaryPolls.publishedAt} is not null`, sql`(${salaryPolls.endsAt} is null or ${salaryPolls.endsAt} > now())`];
    if (input?.category) conds.push(eq(salaryPolls.categorySlug, input.category));
    if (input?.emirate) conds.push(eq(salaryPolls.emirate, input.emirate));
    const poll = await ctx.db.query.salaryPolls.findFirst({ where: and(...conds), orderBy: [desc(salaryPolls.createdAt)] });
    if (!poll) return null;
    const counts = await ctx.db.select({ option: salaryPollResponses.selectedOption, n: count() }).from(salaryPollResponses).where(eq(salaryPollResponses.pollId, poll.id)).groupBy(salaryPollResponses.selectedOption);
    const map = new Map(counts.map((c) => [c.option, Number(c.n)]));
    const total = counts.reduce((s, c) => s + Number(c.n), 0);
    let voted = false;
    if (ctx.session?.user?.id) voted = !!(await ctx.db.query.salaryPollResponses.findFirst({ where: and(eq(salaryPollResponses.pollId, poll.id), eq(salaryPollResponses.userId, ctx.session.user.id)) }));
    return { poll, results: poll.options.map((o) => ({ option: o, votes: map.get(o) ?? 0 })), total, voted };
  }),

  votePoll: protectedProcedure.input(z.object({ pollId: z.string().uuid(), option: z.string().max(120) })).mutation(async ({ ctx, input }) => {
    await ctx.db.insert(salaryPollResponses).values({ pollId: input.pollId, userId: ctx.session.user.id, selectedOption: input.option }).onConflictDoNothing();
    return { ok: true };
  }),

  // ── Phase 7: mentor matching ────────────────────────────
  applyMentor: protectedProcedure
    .input(z.object({ bio: z.string().max(2000), professions: z.array(z.string().max(60)).max(10), emirates: z.array(z.string().max(40)).max(7), topics: z.array(z.string().max(60)).max(10), availableDays: z.array(z.string().max(20)).max(7).optional(), maxMenteesPerMonth: z.number().int().min(1).max(20).default(3) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.insert(mentorProfiles).values({ userId: ctx.session.user.id, ...input, availableDays: input.availableDays ?? [], availableTimes: [] }).onConflictDoUpdate({ target: mentorProfiles.userId, set: { bio: input.bio, professions: input.professions, emirates: input.emirates, topics: input.topics, availableDays: input.availableDays ?? [], maxMenteesPerMonth: input.maxMenteesPerMonth } });
      return { ok: true };
    }),

  getMentors: publicProcedure.input(z.object({ profession: z.string().optional(), topic: z.string().optional() }).optional()).query(async ({ ctx, input }) => {
    const rows = await ctx.db
      .select({ id: mentorProfiles.id, userId: mentorProfiles.userId, bio: mentorProfiles.bio, professions: mentorProfiles.professions, topics: mentorProfiles.topics, emirates: mentorProfiles.emirates, totalSessions: mentorProfiles.totalSessions, ratingAvg: mentorProfiles.ratingAvg, name: users.name, image: users.image })
      .from(mentorProfiles)
      .leftJoin(users, eq(users.id, mentorProfiles.userId))
      .where(and(eq(mentorProfiles.isApproved, true), eq(mentorProfiles.isActive, true)))
      .orderBy(desc(mentorProfiles.totalSessions))
      .limit(60);
    return rows.filter((m) => (!input?.profession || m.professions.includes(input.profession)) && (!input?.topic || m.topics.includes(input.topic)));
  }),

  requestMentorSession: protectedProcedure
    .input(z.object({ mentorId: z.string().uuid(), topic: z.string().max(120), message: z.string().max(2000), preferredTime: z.string().max(120).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db.insert(mentorRequests).values({ menteeId: ctx.session.user.id, mentorId: input.mentorId, topic: input.topic, message: input.message, preferredTime: input.preferredTime }).returning();
      await notify(input.mentorId, 'mentor-request', 'New mentorship request', { body: input.topic, link: '/dashboard/mentorship' });
      return row;
    }),

  myMentorRequests: protectedProcedure.query(({ ctx }) =>
    ctx.db.query.mentorRequests.findMany({ where: eq(mentorRequests.mentorId, ctx.session.user.id), orderBy: [desc(mentorRequests.createdAt)], limit: 100 }),
  ),

  respondMentorRequest: protectedProcedure
    .input(z.object({ id: z.string().uuid(), status: z.enum(['accepted', 'declined', 'completed']), zoomLink: z.string().max(500).optional() }))
    .mutation(async ({ ctx, input }) => {
      const req = await ctx.db.query.mentorRequests.findFirst({ where: eq(mentorRequests.id, input.id) });
      if (!req || req.mentorId !== ctx.session.user.id) throw new TRPCError({ code: 'FORBIDDEN' });
      await ctx.db.update(mentorRequests).set({ status: input.status, zoomLink: input.zoomLink }).where(eq(mentorRequests.id, input.id));
      if (input.status === 'completed') await ctx.db.update(mentorProfiles).set({ totalSessions: sql`${mentorProfiles.totalSessions} + 1` }).where(eq(mentorProfiles.userId, ctx.session.user.id));
      await notify(req.menteeId, 'mentor-response', `Mentorship request ${input.status}`, { body: input.zoomLink ? 'A meeting link was added.' : undefined, link: '/dashboard/mentorship' });
      return { ok: true };
    }),

  rateMentor: protectedProcedure.input(z.object({ id: z.string().uuid(), rating: z.number().int().min(1).max(5), comment: z.string().max(1000).optional() })).mutation(async ({ ctx, input }) => {
    const req = await ctx.db.query.mentorRequests.findFirst({ where: eq(mentorRequests.id, input.id) });
    if (!req || req.menteeId !== ctx.session.user.id) throw new TRPCError({ code: 'FORBIDDEN' });
    await ctx.db.update(mentorRequests).set({ rating: input.rating, ratingComment: input.comment }).where(eq(mentorRequests.id, input.id));
    return { ok: true };
  }),

  // ── Phase 8: community events ───────────────────────────
  createEvent: protectedProcedure
    .input(z.object({ title: z.string().min(3).max(200), description: z.string().max(5000).optional(), eventType: z.string().max(40).optional(), categorySlug: z.string().max(40).optional(), zoomLink: z.string().max(500).optional(), scheduledAt: z.string(), durationMinutes: z.number().int().min(15).max(480).default(60), maxAttendees: z.number().int().positive().optional() }))
    .mutation(async ({ ctx, input }) => {
      if (!['admin', 'volunteer'].includes(ctx.session.user.role)) throw new TRPCError({ code: 'FORBIDDEN', message: 'Admins and volunteers only.' });
      const slug = `${slugify(input.title).slice(0, 60)}-${randomBytes(3).toString('hex')}`;
      const [row] = await ctx.db.insert(communityEvents).values({ slug, title: input.title, description: input.description, eventType: input.eventType, categorySlug: input.categorySlug, zoomLink: input.zoomLink, scheduledAt: new Date(input.scheduledAt), durationMinutes: input.durationMinutes, maxAttendees: input.maxAttendees ?? null, hostId: ctx.session.user.id, status: 'upcoming' }).returning();
      return row;
    }),

  listEvents: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.query.communityEvents.findMany({ orderBy: [desc(communityEvents.scheduledAt)], limit: 100 });
    const now = Date.now();
    return {
      upcoming: rows.filter((e) => e.status !== 'completed' && e.status !== 'cancelled' && (!e.scheduledAt || new Date(e.scheduledAt).getTime() >= now)),
      past: rows.filter((e) => e.status === 'completed' || (e.scheduledAt && new Date(e.scheduledAt).getTime() < now)),
    };
  }),

  eventBySlug: publicProcedure.input(z.object({ slug: z.string().max(200) })).query(async ({ ctx, input }) => {
    const event = await ctx.db.query.communityEvents.findFirst({ where: eq(communityEvents.slug, input.slug) });
    if (!event) throw new TRPCError({ code: 'NOT_FOUND' });
    const rsvpRow = await ctx.db.select({ n: count() }).from(communityEventRsvps).where(eq(communityEventRsvps.eventId, event.id));
    let hasRsvp = false;
    if (ctx.session?.user?.id) hasRsvp = !!(await ctx.db.query.communityEventRsvps.findFirst({ where: and(eq(communityEventRsvps.eventId, event.id), eq(communityEventRsvps.userId, ctx.session.user.id)) }));
    // Reveal the meeting link only after RSVP.
    return { event: { ...event, zoomLink: hasRsvp ? event.zoomLink : null }, rsvpCount: Number(rsvpRow[0]?.n ?? 0), hasRsvp };
  }),

  rsvpEvent: protectedProcedure.input(z.object({ eventId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    await ctx.db.insert(communityEventRsvps).values({ eventId: input.eventId, userId: ctx.session.user.id }).onConflictDoNothing();
    return { ok: true };
  }),

  // ── Phase 9: community success stories ──────────────────
  submitStory: protectedProcedure
    .input(z.object({ title: z.string().min(5).max(200), story: z.string().min(100).max(4000), jobTitle: z.string().max(160).optional(), company: z.string().max(160).optional(), emirate: z.string().max(40).optional(), groupId: z.string().uuid().optional(), weeksToHire: z.number().int().min(0).max(520).optional(), tips: z.string().max(2000).optional(), photo: z.string().url().optional() }))
    .mutation(async ({ ctx, input }) => {
      const slug = `${slugify(input.title).slice(0, 60)}-${randomBytes(3).toString('hex')}`;
      const [row] = await ctx.db.insert(groupSuccessStories).values({ slug, userId: ctx.session.user.id, ...input, approved: false }).returning();
      return row;
    }),

  listStories: publicProcedure.input(z.object({ groupId: z.string().uuid().optional(), featured: z.boolean().optional() }).optional()).query(async ({ ctx, input }) => {
    const conds = [eq(groupSuccessStories.approved, true)];
    if (input?.groupId) conds.push(eq(groupSuccessStories.groupId, input.groupId));
    if (input?.featured) conds.push(eq(groupSuccessStories.featured, true));
    return ctx.db.query.groupSuccessStories.findMany({ where: and(...conds), orderBy: [desc(groupSuccessStories.createdAt)], limit: 30 });
  }),

  adminPendingStories: adminProcedure.query(({ ctx }) => ctx.db.query.groupSuccessStories.findMany({ where: eq(groupSuccessStories.approved, false), orderBy: [desc(groupSuccessStories.createdAt)], limit: 100 })),

  adminDecideStory: adminProcedure.input(z.object({ id: z.string().uuid(), approved: z.boolean(), featured: z.boolean().optional() })).mutation(async ({ ctx, input }) => {
    await ctx.db.update(groupSuccessStories).set({ approved: input.approved, featured: input.featured ?? false }).where(eq(groupSuccessStories.id, input.id));
    return { ok: true };
  }),

  // ── Phase 13: weekly newsletter generator ───────────────
  generateNewsletter: adminProcedure.query(async ({ ctx }) => {
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ddotsmediajobs.com';
    const [topJobs, topQa, events, story] = await Promise.all([
      ctx.db.query.jobs.findMany({ where: eq(jobs.status, 'active'), orderBy: [desc(jobs.publishedAt)], limit: 5, with: { company: { columns: { name: true } } } }),
      ctx.db.query.communityQa.findMany({ where: eq(communityQa.isApproved, true), orderBy: [desc(communityQa.upvotes)], limit: 3 }),
      ctx.db.query.communityEvents.findMany({ where: eq(communityEvents.status, 'upcoming'), orderBy: [desc(communityEvents.scheduledAt)], limit: 3 }),
      ctx.db.query.groupSuccessStories.findFirst({ where: eq(groupSuccessStories.approved, true), orderBy: [desc(groupSuccessStories.createdAt)] }),
    ]);
    const jobLines = topJobs.map((j) => `• ${j.title}${j.company?.name ? ` — ${j.company.name}` : ''} (${formatSalary(j.salaryMin, j.salaryMax, j.salaryPeriod, j.salaryHidden)})`);
    const waText = [
      '📰 *DdotsMedia Jobs Weekly*',
      '',
      '🔥 *Top Jobs This Week:*',
      ...jobLines,
      '',
      topQa[0] ? `💡 *Community Q&A:*\nQ: ${topQa[0].question}\nRead more: ${site}/community/qa/${topQa[0].slug}` : '',
      story ? `\n⭐ *Success Story:*\n${story.title} — ${site}/success-stories` : '',
      '',
      `🔔 Get instant alerts: ${site}`,
    ].filter(Boolean).join('\n');
    return { topJobs: jobLines, topQa: topQa.map((q) => ({ slug: q.slug, question: q.question })), events: events.map((e) => ({ slug: e.slug, title: e.title, scheduledAt: e.scheduledAt })), story: story ? { title: story.title } : null, waText };
  }),
});
