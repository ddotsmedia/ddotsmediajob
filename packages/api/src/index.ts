export { appRouter, type AppRouter } from './root';
export { createContext, type Context } from './context';
export { createCallerFactory } from './trpc';
import { appRouter } from './root';
import { createCallerFactory } from './trpc';
import { createContext } from './context';
import { db } from '@ddots/db';

/** Server-side caller for use inside React Server Components / server actions. */
export const createCaller = createCallerFactory(appRouter);
export { createContext as createTRPCContext };

export async function createServerCaller() {
  const ctx = await createContext();
  return createCaller(ctx);
}

/**
 * Caller with no session. Reading the session reads cookies, which makes Next render a page on
 * every request; public pages that only call public, session-free procedures use this instead so
 * their `revalidate` (ISR) caching actually works.
 */
export function createPublicCaller() {
  return createCaller({ db, session: null, headers: undefined });
}
