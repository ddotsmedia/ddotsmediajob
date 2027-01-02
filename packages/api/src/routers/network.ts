import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { jobseekerProfiles, users, networkConnections, networkSaved, networkBlocks, networkReports, eq, and, or, desc, count, inArray, sql } from '@ddots/db';
import { NETWORK_AVAILABLE_FOR_KEYS } from '@ddots/shared';
import { router, protectedProcedure, publicProcedure, adminProcedure } from '../trpc';
import { isEnabled } from '../lib/feature-flags-server';
import { notify } from '../lib/helpers';

const PAGE_SIZE = 12;
const MAX_PENDING_OUT = 25;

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

type Db = typeof import('@ddots/db').db;

/** Resolve a listed member's user id from their username (404 if not listed). */
async function listedUserId(db: Db, username: string): Promise<string> {
  const row = await db.query.jobseekerProfiles.findFirst({
    where: and(eq(jobseekerProfiles.username, username), listed()),
    columns: { userId: true },
  });
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found.' });
  return row.userId;
}

/** True when either member has blocked the other. */
async function isBlockedPair(db: Db, a: string, b: string): Promise<boolean> {
  const row = await db.query.networkBlocks.findFirst({
    where: or(and(eq(networkBlocks.blockerId, a), eq(networkBlocks.blockedId, b)), and(eq(networkBlocks.blockerId, b), eq(networkBlocks.blockedId, a))),
    columns: { id: true },
  });
  return !!row;
}

/** Network actions are for jobseeker accounts (same as joining). */
function assertMember(role: string | undefined) {
  if (role !== 'jobseeker') throw new TRPCError({ code: 'FORBIDDEN', message: 'The member network is open to jobseeker accounts for now.' });
}

export const networkRouter = router({
  /** Is the network turned on for the current viewer? (drives nav links and page gating) */
  enabled: publicProcedure.query(async ({ ctx }) => isEnabled('network', ctx.session?.user?.id ?? null)),

  /**
   * Public teaser for the landing page and homepage: totals, members per industry and a few featured
   * members. Only members who opted in to a public profile are ever included; no contact details.
   * Returns null when the network is off so callers render nothing.
   */
  overview: publicProcedure.query(async ({ ctx }) => {
    if (!(await isEnabled('network', ctx.session?.user?.id ?? null))) return null;
    const [[members], perCategory, featured] = await Promise.all([
      ctx.db.select({ n: count() }).from(jobseekerProfiles).where(listed()),
      ctx.db.select({ slug: jobseekerProfiles.categorySlug, n: count() }).from(jobseekerProfiles).where(and(listed(), sql`${jobseekerProfiles.categorySlug} IS NOT NULL`)).groupBy(jobseekerProfiles.categorySlug),
      ctx.db.query.jobseekerProfiles.findMany({
        where: listed(),
        orderBy: desc(jobseekerProfiles.updatedAt),
        limit: 6,
        with: { user: { columns: { name: true, image: true } } },
      }),
    ]);
    return {
      members: Number(members?.n ?? 0),
      categories: perCategory.filter((c) => c.slug).map((c) => ({ slug: c.slug as string, members: Number(c.n) })),
      featured: featured.map((r) => ({
        username: r.username as string,
        name: r.user?.name ?? 'Member',
        image: r.user?.image ?? null,
        headline: r.headline,
        categorySlug: r.categorySlug,
        emirateSlug: r.emirateSlug,
        openToWork: r.openToWork,
        isHiring: r.isHiring,
      })),
    };
  }),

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
      conds.push(sql`NOT EXISTS (SELECT 1 FROM ${networkBlocks} b WHERE (b.blocker_id = ${ctx.session.user.id} AND b.blocked_id = ${jobseekerProfiles.userId}) OR (b.blocked_id = ${ctx.session.user.id} AND b.blocker_id = ${jobseekerProfiles.userId}))`);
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
      const me = ctx.session.user.id;
      const ids = rows.map((r) => r.userId);
      const [conns, savedRows] = ids.length
        ? await Promise.all([
            ctx.db
              .select({ requesterId: networkConnections.requesterId, addresseeId: networkConnections.addresseeId, status: networkConnections.status })
              .from(networkConnections)
              .where(or(and(eq(networkConnections.requesterId, me), inArray(networkConnections.addresseeId, ids)), and(eq(networkConnections.addresseeId, me), inArray(networkConnections.requesterId, ids)))),
            ctx.db.select({ id: networkSaved.savedUserId }).from(networkSaved).where(and(eq(networkSaved.userId, me), inArray(networkSaved.savedUserId, ids))),
          ])
        : [[], []];
      const savedSet = new Set(savedRows.map((x) => x.id));
      const relationOf = (uid: string): 'none' | 'self' | 'pending_out' | 'pending_in' | 'connected' => {
        if (uid === me) return 'self';
        const c = conns.find((x) => (x.requesterId === me && x.addresseeId === uid) || (x.addresseeId === me && x.requesterId === uid));
        if (!c) return 'none';
        if (c.status === 'accepted') return 'connected';
        if (c.status === 'pending') return c.requesterId === me ? 'pending_out' : 'pending_in';
        return 'none'; // declined: shown as none, request endpoint silently ignores repeats
      };
      return {
        total: Number(total?.n ?? 0),
        page: input.page,
        pageSize: PAGE_SIZE,
        members: rows.map((r) => ({
          relation: relationOf(r.userId),
          saved: savedSet.has(r.userId),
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

  /** Send a connection request (or accept if they already asked you). */
  connect: protectedProcedure.input(z.object({ username: z.string().min(1).max(50) })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    assertMember(ctx.session.user.role);
    const target = await listedUserId(ctx.db, input.username);
    if (target === me) throw new TRPCError({ code: 'BAD_REQUEST', message: 'You cannot connect with yourself.' });
    if (await isBlockedPair(ctx.db, me, target)) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found.' });
    const existing = await ctx.db.query.networkConnections.findFirst({
      where: or(and(eq(networkConnections.requesterId, me), eq(networkConnections.addresseeId, target)), and(eq(networkConnections.requesterId, target), eq(networkConnections.addresseeId, me))),
    });
    if (existing) {
      if (existing.status === 'pending' && existing.addresseeId === me) {
        await ctx.db.update(networkConnections).set({ status: 'accepted', respondedAt: new Date() }).where(eq(networkConnections.id, existing.id));
        return { status: 'connected' as const };
      }
      return { status: existing.status === 'accepted' ? ('connected' as const) : ('pending_out' as const) };
    }
    const [{ value: pending } = { value: 0 }] = await ctx.db.select({ value: count() }).from(networkConnections).where(and(eq(networkConnections.requesterId, me), eq(networkConnections.status, 'pending')));
    if (pending >= MAX_PENDING_OUT) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'Too many pending requests. Wait for replies first.' });
    await ctx.db.insert(networkConnections).values({ requesterId: me, addresseeId: target }).onConflictDoNothing();
    await notify(target, 'network-request', `${ctx.session.user.name ?? 'A member'} wants to connect`, { link: '/network?tab=requests' });
    return { status: 'pending_out' as const };
  }),

  /** Accept or decline a request sent to you. */
  respond: protectedProcedure.input(z.object({ id: z.string().uuid(), accept: z.boolean() })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    const row = await ctx.db.query.networkConnections.findFirst({ where: and(eq(networkConnections.id, input.id), eq(networkConnections.addresseeId, me), eq(networkConnections.status, 'pending')) });
    if (!row) throw new TRPCError({ code: 'NOT_FOUND' });
    await ctx.db.update(networkConnections).set({ status: input.accept ? 'accepted' : 'declined', respondedAt: new Date() }).where(eq(networkConnections.id, row.id));
    if (input.accept) await notify(row.requesterId, 'network-accepted', `${ctx.session.user.name ?? 'A member'} accepted your request`, { link: '/network?tab=connections' });
    return { ok: true };
  }),

  /** Cancel your request or remove a connection. */
  removeConnection: protectedProcedure.input(z.object({ username: z.string().min(1).max(50) })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    const prof = await ctx.db.query.jobseekerProfiles.findFirst({ where: eq(jobseekerProfiles.username, input.username), columns: { userId: true } });
    if (!prof) throw new TRPCError({ code: 'NOT_FOUND' });
    await ctx.db.delete(networkConnections).where(or(and(eq(networkConnections.requesterId, me), eq(networkConnections.addresseeId, prof.userId)), and(eq(networkConnections.requesterId, prof.userId), eq(networkConnections.addresseeId, me))));
    return { ok: true };
  }),

  /** My accepted connections and incoming requests. Only still-listed members are shown. */
  myConnections: protectedProcedure.query(async ({ ctx }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    const rows = await ctx.db
      .select()
      .from(networkConnections)
      .where(and(or(eq(networkConnections.requesterId, me), eq(networkConnections.addresseeId, me)), inArray(networkConnections.status, ['pending', 'accepted'])))
      .orderBy(desc(networkConnections.createdAt))
      .limit(200);
    const otherIds = [...new Set(rows.map((r) => (r.requesterId === me ? r.addresseeId : r.requesterId)))];
    const profs = otherIds.length
      ? await ctx.db.query.jobseekerProfiles.findMany({
          where: and(inArray(jobseekerProfiles.userId, otherIds), listed()),
          columns: { userId: true, username: true, headline: true },
          with: { user: { columns: { name: true } } },
        })
      : [];
    const byId = new Map(profs.map((p) => [p.userId, p]));
    const shape = (uid: string) => { const p = byId.get(uid); return p ? { username: p.username as string, name: p.user?.name ?? 'Member', headline: p.headline } : null; };
    const connections = rows.filter((r) => r.status === 'accepted').flatMap((r) => { const m = shape(r.requesterId === me ? r.addresseeId : r.requesterId); return m ? [m] : []; });
    const requests = rows.filter((r) => r.status === 'pending' && r.addresseeId === me).flatMap((r) => { const m = shape(r.requesterId); return m ? [{ id: r.id, ...m }] : []; });
    const sent = rows.filter((r) => r.status === 'pending' && r.requesterId === me).flatMap((r) => { const m = shape(r.addresseeId); return m ? [m] : []; });
    return { connections, requests, sent };
  }),

  /** Save or unsave a member for later. */
  save: protectedProcedure.input(z.object({ username: z.string().min(1).max(50), saved: z.boolean() })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    assertMember(ctx.session.user.role);
    const target = await listedUserId(ctx.db, input.username);
    if (input.saved) await ctx.db.insert(networkSaved).values({ userId: me, savedUserId: target }).onConflictDoNothing();
    else await ctx.db.delete(networkSaved).where(and(eq(networkSaved.userId, me), eq(networkSaved.savedUserId, target)));
    return { ok: true };
  }),

  /** Members I saved (still listed only). */
  mySaved: protectedProcedure.query(async ({ ctx }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    const rows = await ctx.db.select({ id: networkSaved.savedUserId }).from(networkSaved).where(eq(networkSaved.userId, me)).orderBy(desc(networkSaved.createdAt)).limit(200);
    if (!rows.length) return [];
    const profs = await ctx.db.query.jobseekerProfiles.findMany({
      where: and(inArray(jobseekerProfiles.userId, rows.map((r) => r.id)), listed()),
      columns: { username: true, headline: true },
      with: { user: { columns: { name: true } } },
    });
    return profs.map((p) => ({ username: p.username as string, name: p.user?.name ?? 'Member', headline: p.headline }));
  }),

  /** Block a member: removes any connection and saved entry, hides both from each other. */
  block: protectedProcedure.input(z.object({ username: z.string().min(1).max(50) })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    const prof = await ctx.db.query.jobseekerProfiles.findFirst({ where: eq(jobseekerProfiles.username, input.username), columns: { userId: true } });
    if (!prof || prof.userId === me) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found.' });
    const other = prof.userId;
    await ctx.db.insert(networkBlocks).values({ blockerId: me, blockedId: other }).onConflictDoNothing();
    await ctx.db.delete(networkConnections).where(or(and(eq(networkConnections.requesterId, me), eq(networkConnections.addresseeId, other)), and(eq(networkConnections.requesterId, other), eq(networkConnections.addresseeId, me))));
    await ctx.db.delete(networkSaved).where(or(and(eq(networkSaved.userId, me), eq(networkSaved.savedUserId, other)), and(eq(networkSaved.userId, other), eq(networkSaved.savedUserId, me))));
    return { ok: true };
  }),

  unblock: protectedProcedure.input(z.object({ username: z.string().min(1).max(50) })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    const prof = await ctx.db.query.jobseekerProfiles.findFirst({ where: eq(jobseekerProfiles.username, input.username), columns: { userId: true } });
    if (!prof) throw new TRPCError({ code: 'NOT_FOUND' });
    await ctx.db.delete(networkBlocks).where(and(eq(networkBlocks.blockerId, me), eq(networkBlocks.blockedId, prof.userId)));
    return { ok: true };
  }),

  /** Members I blocked (so they can be unblocked). */
  myBlocks: protectedProcedure.query(async ({ ctx }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    const rows = await ctx.db.select({ id: networkBlocks.blockedId }).from(networkBlocks).where(eq(networkBlocks.blockerId, me)).limit(200);
    if (!rows.length) return [];
    const profs = await ctx.db.query.jobseekerProfiles.findMany({
      where: inArray(jobseekerProfiles.userId, rows.map((r) => r.id)),
      columns: { username: true },
      with: { user: { columns: { name: true } } },
    });
    return profs.filter((p) => p.username).map((p) => ({ username: p.username as string, name: p.user?.name ?? 'Member' }));
  }),

  /** Report a member to the moderators. Max 10 reports per day per reporter. */
  report: protectedProcedure
    .input(z.object({ username: z.string().min(1).max(50), reason: z.enum(['spam', 'fake', 'harassment', 'scam', 'other']), details: z.string().trim().max(1000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const me = ctx.session.user.id;
      await assertNetwork(me);
      const prof = await ctx.db.query.jobseekerProfiles.findFirst({ where: eq(jobseekerProfiles.username, input.username), columns: { userId: true } });
      if (!prof || prof.userId === me) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found.' });
      const [{ value: today } = { value: 0 }] = await ctx.db.select({ value: count() }).from(networkReports).where(and(eq(networkReports.reporterId, me), sql`${networkReports.createdAt} > now() - interval '1 day'`));
      if (today >= 10) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'Report limit reached for today.' });
      await ctx.db.insert(networkReports).values({ reporterId: me, reportedId: prof.userId, reason: input.reason, details: input.details });
      return { ok: true };
    }),

  /** Moderator view of open reports. */
  adminReports: adminProcedure.query(async ({ ctx }) => {
    return ctx.db.select().from(networkReports).where(eq(networkReports.status, 'open')).orderBy(desc(networkReports.createdAt)).limit(100);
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
