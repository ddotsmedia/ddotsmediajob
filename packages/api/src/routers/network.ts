import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { jobseekerProfiles, users, eq, and, desc, count, sql } from '@ddots/db';
import { NETWORK_AVAILABLE_FOR_KEYS } from '@ddots/shared';
import { router, protectedProcedure, publicProcedure } from '../trpc';
import { isEnabled } from '../lib/feature-flags-server';

const PAGE_SIZE = 12;

/** The whole network is dark unless the "network" flag is on for this viewer. */
async function assertNetwork(userId: string | null | undefined) {
  if (!(await isEnabled('network', userId))) throw new TRPCError({ code: 'NOT_FOUND' });
}

/** Rows visible in the member directory: opted in, public profile (so the profile link works for everyone), real jobseekers with a handle. */
const listed = () =>
  and(
    eq(jobseekerProfiles.networkOptIn, true),
    eq(jobseekerProfiles.visibility, 'public'),
    sql`${jobseekerProfiles.username} IS NOT NULL`,
    sql`EXISTS (SELECT 1 FROM ${users} u WHERE u.id = ${jobseekerProfiles.userId} AND u.role = 'jobseeker')`,
  );

export const networkRouter = router({
  /** Is the network turned on for the current viewer? (drives nav links and page gating) */
  enabled: publicProcedure.query(async ({ ctx }) => isEnabled('network', ctx.session?.user?.id ?? null)),

  /** Counts shown at the top of the directory. */
  stats: protectedProcedure.query(async ({ ctx }) => {
    await assertNetwork(ctx.session.user.id);
    const [[members], [hiring], [openToWork]] = await Promise.all([
      ctx.db.select({ n: count() }).from(jobseekerProfiles).where(listed()),
      ctx.db.select({ n: count() }).from(jobseekerProfiles).where(and(listed(), eq(jobseekerProfiles.isHiring, true))),
      ctx.db.select({ n: count() }).from(jobseekerProfiles).where(and(listed(), eq(jobseekerProfiles.openToWork, true))),
    ]);
    return { members: Number(members?.n ?? 0), hiring: Number(hiring?.n ?? 0), openToWork: Number(openToWork?.n ?? 0) };
  }),

  /** Member directory. Never returns phone, email, CV or salary. */
  members: protectedProcedure
    .input(z.object({
      q: z.string().max(120).optional(),
      category: z.string().max(40).optional(),
      emirate: z.string().max(40).optional(),
      availableFor: z.array(z.enum(NETWORK_AVAILABLE_FOR_KEYS)).max(8).optional(),
      openToWork: z.boolean().optional(),
      hiring: z.boolean().optional(),
      page: z.number().int().min(1).max(500).default(1),
    }))
    .query(async ({ ctx, input }) => {
      await assertNetwork(ctx.session.user.id);
      const conds = [listed()];
      if (input.category) conds.push(eq(jobseekerProfiles.categorySlug, input.category));
      if (input.emirate) conds.push(eq(jobseekerProfiles.emirateSlug, input.emirate));
      if (input.openToWork) conds.push(eq(jobseekerProfiles.openToWork, true));
      if (input.hiring) conds.push(eq(jobseekerProfiles.isHiring, true));
      for (const k of input.availableFor ?? []) conds.push(sql`${jobseekerProfiles.availableFor} @> ${JSON.stringify([k])}::jsonb`);
      if (input.q) {
        const like = `%${input.q}%`;
        conds.push(sql`(${jobseekerProfiles.headline} ILIKE ${like} OR ${jobseekerProfiles.skills}::text ILIKE ${like} OR EXISTS (SELECT 1 FROM ${users} u WHERE u.id = ${jobseekerProfiles.userId} AND u.name ILIKE ${like}))`);
      }
      const where = and(...conds);
      const [[total], rows] = await Promise.all([
        ctx.db.select({ n: count() }).from(jobseekerProfiles).where(where),
        ctx.db.query.jobseekerProfiles.findMany({
          where,
          orderBy: [desc(jobseekerProfiles.lastActive)],
          limit: PAGE_SIZE,
          offset: (input.page - 1) * PAGE_SIZE,
          with: { user: { columns: { name: true, image: true } } },
        }),
      ]);
      return {
        total: Number(total?.n ?? 0),
        page: input.page,
        pageSize: PAGE_SIZE,
        members: rows.map((r) => ({
          username: r.username as string,
          name: r.user?.name ?? 'Member',
          image: r.user?.image ?? null,
          headline: r.headline,
          emirateSlug: r.emirateSlug,
          categorySlug: r.categorySlug,
          yearsExperience: r.yearsExperience,
          skills: r.skills.slice(0, 5),
          availableFor: r.availableFor,
          openToWork: r.openToWork,
          isHiring: r.isHiring,
        })),
      };
    }),

  /** The current user's own network settings. */
  mySettings: protectedProcedure.query(async ({ ctx }) => {
    await assertNetwork(ctx.session.user.id);
    const p = await ctx.db.query.jobseekerProfiles.findFirst({
      where: eq(jobseekerProfiles.userId, ctx.session.user.id),
      columns: { networkOptIn: true, availableFor: true, isHiring: true, openToWork: true, username: true, headline: true, visibility: true },
    });
    return p ?? null;
  }),

  /** Join or leave the network and set what you can help with. Joining needs a username and headline. */
  updateMySettings: protectedProcedure
    .input(z.object({
      networkOptIn: z.boolean(),
      availableFor: z.array(z.enum(NETWORK_AVAILABLE_FOR_KEYS)).max(8),
      isHiring: z.boolean(),
    }))
    .mutation(async ({ ctx, input }) => {
      await assertNetwork(ctx.session.user.id);
      if (ctx.session.user.role !== 'jobseeker') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'The member network is open to jobseeker accounts for now.' });
      }
      const p = await ctx.db.query.jobseekerProfiles.findFirst({
        where: eq(jobseekerProfiles.userId, ctx.session.user.id),
        columns: { username: true, headline: true },
      });
      if (!p) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Complete your profile first.' });
      if (input.networkOptIn && (!p.username || !p.headline)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Add a headline and username to your profile before joining the network.' });
      }
      await ctx.db
        .update(jobseekerProfiles)
        // Joining makes the profile public (members open it at /talent/{username}); leaving keeps whatever visibility is set.
        .set({ networkOptIn: input.networkOptIn, availableFor: [...new Set(input.availableFor)], isHiring: input.isHiring, ...(input.networkOptIn ? { visibility: 'public' } : {}) })
        .where(eq(jobseekerProfiles.userId, ctx.session.user.id));
      return { ok: true };
    }),
});
