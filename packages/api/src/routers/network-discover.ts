import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { sql } from '@ddots/db';
import { router, protectedProcedure } from '../trpc';
import { isEnabled } from '../lib/feature-flags-server';

type Row = { user_id: string; name: string | null; username: string; headline: string | null; mutual: number };
const rowsOf = (res: unknown): Row[] => ((res as { rows?: Row[] }).rows ?? (res as Row[])) as Row[];

/** Accepted connections of a user (either direction). */
const friends = (uid: unknown) => sql`SELECT CASE WHEN c.requester_id = ${uid} THEN c.addressee_id ELSE c.requester_id END AS fid FROM network_connections c WHERE c.status = 'accepted' AND (c.requester_id = ${uid} OR c.addressee_id = ${uid})`;

/** Listed members only (opted in, public, handle, jobseeker), same rule as the directory. */
const LISTED = sql`p.network_opt_in = true AND p.visibility = 'public' AND p.username IS NOT NULL AND u.role = 'jobseeker'`;

export const networkDiscoverRouter = router({
  /** People you may know: most mutual connections first, then same category/emirate. Excludes yourself, connected, pending and blocked. */
  suggestions: protectedProcedure.input(z.object({ limit: z.number().int().min(1).max(20).default(8) }).optional()).query(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    if (!(await isEnabled('network', me))) throw new TRPCError({ code: 'NOT_FOUND' });
    const res = await ctx.db.execute(sql`
      SELECT p.user_id, u.name, p.username, p.headline,
        (SELECT count(*)::int FROM network_connections c2
          WHERE c2.status = 'accepted'
            AND ((c2.requester_id = p.user_id AND c2.addressee_id IN (${friends(me)}))
              OR (c2.addressee_id = p.user_id AND c2.requester_id IN (${friends(me)})))) AS mutual
      FROM jobseeker_profiles p
      JOIN users u ON u.id = p.user_id
      JOIN jobseeker_profiles mine ON mine.user_id = ${me}
      WHERE ${LISTED}
        AND p.user_id <> ${me}
        AND NOT EXISTS (SELECT 1 FROM network_connections c WHERE (c.requester_id = ${me} AND c.addressee_id = p.user_id) OR (c.addressee_id = ${me} AND c.requester_id = p.user_id))
        AND NOT EXISTS (SELECT 1 FROM network_blocks b WHERE (b.blocker_id = ${me} AND b.blocked_id = p.user_id) OR (b.blocked_id = ${me} AND b.blocker_id = p.user_id))
      ORDER BY mutual DESC,
        (p.category_slug IS NOT NULL AND p.category_slug = mine.category_slug) DESC,
        (p.emirate_slug IS NOT NULL AND p.emirate_slug = mine.emirate_slug) DESC,
        p.last_active DESC NULLS LAST
      LIMIT ${input?.limit ?? 8}`);
    return rowsOf(res).map((r) => ({ name: r.name ?? 'Member', username: r.username, headline: r.headline, mutual: Number(r.mutual) }));
  }),

  /** Connections you share with another listed member. */
  mutuals: protectedProcedure.input(z.object({ username: z.string().min(1).max(50) })).query(async ({ ctx, input }) => {
    const me = ctx.session.user.id;
    if (!(await isEnabled('network', me))) throw new TRPCError({ code: 'NOT_FOUND' });
    const res = await ctx.db.execute(sql`
      SELECT p.user_id, u.name, p.username, p.headline, 0 AS mutual
      FROM jobseeker_profiles t
      JOIN jobseeker_profiles p ON p.user_id IN (${friends(me)})
      JOIN users u ON u.id = p.user_id
      WHERE t.username = ${input.username} AND ${LISTED}
        AND p.user_id IN (${friends(sql`t.user_id`)})
      LIMIT 50`);
    return rowsOf(res).map((r) => ({ name: r.name ?? 'Member', username: r.username, headline: r.headline }));
  }),
});
