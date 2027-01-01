import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { jobseekerProfiles, users, jobs, networkPosts, networkPostLikes, networkPostComments, networkFollows, networkBlocks, eq, and, or, desc, lt, count, inArray, isNull, sql } from '@ddots/db';
import { router, protectedProcedure } from '../trpc';
import { isEnabled } from '../lib/feature-flags-server';
import { notify } from '../lib/helpers';

const PAGE = 15;
const MAX_POST = 2000;
const MAX_COMMENT = 1000;

async function assertNetwork(userId: string) {
  if (!(await isEnabled('network', userId))) throw new TRPCError({ code: 'NOT_FOUND' });
}

function assertMember(role: string | undefined) {
  if (role !== 'jobseeker') throw new TRPCError({ code: 'FORBIDDEN', message: 'The member network is open to jobseeker accounts for now.' });
}

/** Authors shown in the feed: opted in, public, real jobseeker (same rule as the directory). */
const authorListed = and(
  eq(jobseekerProfiles.networkOptIn, true),
  eq(jobseekerProfiles.visibility, 'public'),
  sql`${jobseekerProfiles.username} IS NOT NULL`,
);

const notBlocked = (me: string) =>
  sql`NOT EXISTS (SELECT 1 FROM ${networkBlocks} b WHERE (b.blocker_id = ${me} AND b.blocked_id = ${networkPosts.authorId}) OR (b.blocked_id = ${me} AND b.blocker_id = ${networkPosts.authorId}))`;

/** Posting limit per member per day. */
async function assertPostRate(db: typeof import('@ddots/db').db, me: string) {
  const [{ n } = { n: 0 }] = await db.select({ n: count() }).from(networkPosts).where(and(eq(networkPosts.authorId, me), sql`${networkPosts.createdAt} > now() - interval '1 day'`));
  if (Number(n) >= 20) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'Daily post limit reached.' });
}

export const networkFeedRouter = router({
  /** Feed, newest first, cursor = ISO time of the last post seen. scope=following shows only followed members and yourself. */
  feed: protectedProcedure
    .input(z.object({ scope: z.enum(['all', 'following']).default('all'), cursor: z.string().datetime().optional() }))
    .query(async ({ ctx, input }) => {
      const me = ctx.session.user.id;
      await assertNetwork(me);
      const conds = [isNull(networkPosts.deletedAt), authorListed, notBlocked(me)];
      if (input.cursor) conds.push(lt(networkPosts.createdAt, new Date(input.cursor)));
      if (input.scope === 'following') conds.push(sql`(${networkPosts.authorId} = ${me} OR EXISTS (SELECT 1 FROM ${networkFollows} f WHERE f.follower_id = ${me} AND f.followee_id = ${networkPosts.authorId}))`);
      const rows = await ctx.db
        .select({
          id: networkPosts.id,
          authorId: networkPosts.authorId,
          body: networkPosts.body,
          jobId: networkPosts.jobId,
          repostOfId: networkPosts.repostOfId,
          createdAt: networkPosts.createdAt,
          name: users.name,
          username: jobseekerProfiles.username,
          headline: jobseekerProfiles.headline,
        })
        .from(networkPosts)
        .innerJoin(jobseekerProfiles, eq(jobseekerProfiles.userId, networkPosts.authorId))
        .innerJoin(users, eq(users.id, networkPosts.authorId))
        .where(and(...conds))
        .orderBy(desc(networkPosts.createdAt))
        .limit(PAGE + 1);
      const page = rows.slice(0, PAGE);
      const ids = page.map((r) => r.id);
      const jobIds = page.map((r) => r.jobId).filter((x): x is string => !!x);
      const [likes, mine, comments, following, jobRows] = ids.length
        ? await Promise.all([
            ctx.db.select({ postId: networkPostLikes.postId, n: count() }).from(networkPostLikes).where(inArray(networkPostLikes.postId, ids)).groupBy(networkPostLikes.postId),
            ctx.db.select({ postId: networkPostLikes.postId }).from(networkPostLikes).where(and(eq(networkPostLikes.userId, me), inArray(networkPostLikes.postId, ids))),
            ctx.db.select({ postId: networkPostComments.postId, n: count() }).from(networkPostComments).where(and(inArray(networkPostComments.postId, ids), isNull(networkPostComments.deletedAt))).groupBy(networkPostComments.postId),
            ctx.db.select({ id: networkFollows.followeeId }).from(networkFollows).where(eq(networkFollows.followerId, me)),
            jobIds.length ? ctx.db.select({ id: jobs.id, title: jobs.title, slug: jobs.slug, status: jobs.status }).from(jobs).where(and(inArray(jobs.id, jobIds), eq(jobs.status, 'active'))) : Promise.resolve([]),
          ])
        : [[], [], [], [], []];
      const likeN = new Map(likes.map((l) => [l.postId, Number(l.n)]));
      const mineSet = new Set(mine.map((m) => m.postId));
      const comN = new Map(comments.map((c) => [c.postId, Number(c.n)]));
      const followSet = new Set(following.map((f) => f.id));
      const jobMap = new Map(jobRows.map((j) => [j.id, j]));
      return {
        nextCursor: rows.length > PAGE ? page[page.length - 1]!.createdAt.toISOString() : null,
        posts: page.map((r) => ({
          id: r.id,
          body: r.body,
          createdAt: r.createdAt,
          author: { name: r.name ?? 'Member', username: r.username as string, headline: r.headline, isMe: r.authorId === me, following: followSet.has(r.authorId) },
          job: r.jobId ? (jobMap.get(r.jobId) ? { title: jobMap.get(r.jobId)!.title, slug: jobMap.get(r.jobId)!.slug } : null) : null,
          likes: likeN.get(r.id) ?? 0,
          liked: mineSet.has(r.id),
          comments: comN.get(r.id) ?? 0,
        })),
      };
    }),

  /** Create a post. Plain text only; optionally attach one of your own active job posts. */
  create: protectedProcedure
    .input(z.object({ body: z.string().trim().min(1).max(MAX_POST), jobId: z.string().uuid().optional() }))
    .mutation(async ({ ctx, input }) => {
      const me = ctx.session.user.id;
      await assertNetwork(me);
      assertMember(ctx.session.user.role);
      const prof = await ctx.db.query.jobseekerProfiles.findFirst({ where: and(eq(jobseekerProfiles.userId, me), authorListed), columns: { userId: true } });
      if (!prof) throw new TRPCError({ code: 'FORBIDDEN', message: 'Join the network with a public profile to post.' });
      await assertPostRate(ctx.db, me);
      const [row] = await ctx.db.insert(networkPosts).values({ authorId: me, body: input.body, jobId: input.jobId ?? null }).returning({ id: networkPosts.id });
      return { id: row!.id };
    }),

  remove: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    await ctx.db.update(networkPosts).set({ deletedAt: new Date() }).where(and(eq(networkPosts.id, input.id), eq(networkPosts.authorId, me)));
    return { ok: true };
  }),

  /** Repost: a new post that quotes the original (optional comment). */
  repost: protectedProcedure.input(z.object({ id: z.string().uuid(), body: z.string().trim().max(MAX_POST).optional() })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    assertMember(ctx.session.user.role);
    const orig = await ctx.db.query.networkPosts.findFirst({ where: and(eq(networkPosts.id, input.id), isNull(networkPosts.deletedAt)), columns: { id: true, body: true, authorId: true } });
    if (!orig) throw new TRPCError({ code: 'NOT_FOUND' });
    const blocked = await ctx.db.query.networkBlocks.findFirst({ where: or(and(eq(networkBlocks.blockerId, me), eq(networkBlocks.blockedId, orig.authorId)), and(eq(networkBlocks.blockerId, orig.authorId), eq(networkBlocks.blockedId, me))), columns: { id: true } });
    if (blocked) throw new TRPCError({ code: 'NOT_FOUND' });
    await assertPostRate(ctx.db, me);
    const quote = orig.body.length > 280 ? `${orig.body.slice(0, 277)}...` : orig.body;
    await ctx.db.insert(networkPosts).values({ authorId: me, body: `${input.body ? `${input.body}\n\n` : ''}Reposted: ${quote}`, repostOfId: orig.id });
    return { ok: true };
  }),

  like: protectedProcedure.input(z.object({ id: z.string().uuid(), liked: z.boolean() })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    assertMember(ctx.session.user.role);
    if (input.liked) await ctx.db.insert(networkPostLikes).values({ postId: input.id, userId: me }).onConflictDoNothing();
    else await ctx.db.delete(networkPostLikes).where(and(eq(networkPostLikes.postId, input.id), eq(networkPostLikes.userId, me)));
    return { ok: true };
  }),

  comments: protectedProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    const rows = await ctx.db
      .select({ id: networkPostComments.id, body: networkPostComments.body, createdAt: networkPostComments.createdAt, authorId: networkPostComments.authorId, name: users.name, username: jobseekerProfiles.username })
      .from(networkPostComments)
      .innerJoin(users, eq(users.id, networkPostComments.authorId))
      .innerJoin(jobseekerProfiles, eq(jobseekerProfiles.userId, networkPostComments.authorId))
      .where(and(eq(networkPostComments.postId, input.id), isNull(networkPostComments.deletedAt), sql`NOT EXISTS (SELECT 1 FROM ${networkBlocks} b WHERE (b.blocker_id = ${me} AND b.blocked_id = ${networkPostComments.authorId}) OR (b.blocked_id = ${me} AND b.blocker_id = ${networkPostComments.authorId}))`))
      .orderBy(networkPostComments.createdAt)
      .limit(100);
    return rows.map((r) => ({ id: r.id, body: r.body, createdAt: r.createdAt, name: r.name ?? 'Member', username: r.username, isMe: r.authorId === me }));
  }),

  comment: protectedProcedure.input(z.object({ id: z.string().uuid(), body: z.string().trim().min(1).max(MAX_COMMENT) })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    assertMember(ctx.session.user.role);
    const post = await ctx.db.query.networkPosts.findFirst({ where: and(eq(networkPosts.id, input.id), isNull(networkPosts.deletedAt)), columns: { authorId: true } });
    if (!post) throw new TRPCError({ code: 'NOT_FOUND' });
    const blocked = await ctx.db.query.networkBlocks.findFirst({ where: or(and(eq(networkBlocks.blockerId, me), eq(networkBlocks.blockedId, post.authorId)), and(eq(networkBlocks.blockerId, post.authorId), eq(networkBlocks.blockedId, me))), columns: { id: true } });
    if (blocked) throw new TRPCError({ code: 'NOT_FOUND' });
    const [{ n } = { n: 0 }] = await ctx.db.select({ n: count() }).from(networkPostComments).where(and(eq(networkPostComments.authorId, me), sql`${networkPostComments.createdAt} > now() - interval '1 hour'`));
    if (Number(n) >= 30) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'Too many comments. Try again later.' });
    await ctx.db.insert(networkPostComments).values({ postId: input.id, authorId: me, body: input.body });
    if (post.authorId !== me) await notify(post.authorId, 'network-comment', `${ctx.session.user.name ?? 'A member'} commented on your post`, { link: '/network?tab=feed' });
    return { ok: true };
  }),

  removeComment: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    await ctx.db.update(networkPostComments).set({ deletedAt: new Date() }).where(and(eq(networkPostComments.id, input.id), eq(networkPostComments.authorId, me)));
    return { ok: true };
  }),

  follow: protectedProcedure.input(z.object({ username: z.string().min(1).max(50), follow: z.boolean() })).mutation(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    await assertNetwork(me);
    assertMember(ctx.session.user.role);
    const prof = await ctx.db.query.jobseekerProfiles.findFirst({ where: and(eq(jobseekerProfiles.username, input.username), authorListed), columns: { userId: true } });
    if (!prof || prof.userId === me) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found.' });
    if (input.follow) await ctx.db.insert(networkFollows).values({ followerId: me, followeeId: prof.userId }).onConflictDoNothing();
    else await ctx.db.delete(networkFollows).where(and(eq(networkFollows.followerId, me), eq(networkFollows.followeeId, prof.userId)));
    return { ok: true };
  }),
});
