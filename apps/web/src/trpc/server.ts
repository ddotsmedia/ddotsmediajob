import 'server-only';
import { cache } from 'react';
import { createServerCaller, createPublicCaller } from '@ddots/api';

/**
 * Server-side tRPC caller for React Server Components.
 * `cache` dedupes the caller within a single request.
 */
export const getApi = cache(async () => createServerCaller());

/**
 * Session-free caller for public pages (no cookies read), so they can be statically cached and
 * revalidated. Only use it on pages whose procedures never read ctx.session.
 */
export const getPublicApi = cache(async () => createPublicCaller());
