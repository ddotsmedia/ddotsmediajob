import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import { ZodError } from 'zod';
import type { Context } from './context';
import { isIpBlocked } from './lib/security-log';
import { users, eq } from '@ddots/db';

const ipOf = (ctx: Context) => ctx.headers?.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const router = t.router;
export const createCallerFactory = t.createCallerFactory;

/** Base procedure with fail-open IP blocking (only active when ENABLE_IP_BLOCKING=true). */
const ipGuard = t.procedure.use(async ({ ctx, next }) => {
  if (await isIpBlocked(ipOf(ctx))) throw new TRPCError({ code: 'FORBIDDEN', message: 'Access temporarily blocked.' });
  return next();
});

export const publicProcedure = ipGuard;

/** Requires an authenticated user. */
export const protectedProcedure = ipGuard.use(async ({ ctx, next }) => {
  if (!ctx.session?.user) {
    console.error('[auth] protectedProcedure: no session on request — cookie not received or token invalid.');
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'You must be signed in.' });
  }
  // The JWT role can be stale (admin changed it) or tampered via session.update(); the database is the
  // source of truth. One primary-key lookup per signed-in call also makes bans take effect immediately.
  const dbUser = await ctx.db.query.users.findFirst({ where: eq(users.id, ctx.session.user.id), columns: { role: true, isBanned: true } });
  if (!dbUser || dbUser.isBanned) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Your account is not active. Please contact support.' });
  return next({ ctx: { ...ctx, session: { ...ctx.session, user: { ...ctx.session.user, role: dbUser.role } } } });
});

/** Requires the employer role. */
export const employerProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.session.user.role !== 'employer' && ctx.session.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Employer access required.' });
  }
  return next({ ctx });
});

/** Requires the admin role. */
export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.session.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required.' });
  }
  return next({ ctx });
});
