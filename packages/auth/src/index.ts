import NextAuth, { type DefaultSession } from 'next-auth';
import type { JWT } from 'next-auth/jwt';
import Google from 'next-auth/providers/google';
import Facebook from 'next-auth/providers/facebook';
import LinkedIn from 'next-auth/providers/linkedin';
import Twitter from 'next-auth/providers/twitter';
import Credentials from 'next-auth/providers/credentials';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { db, users, accounts, sessions, verificationTokens, securityLogs, jobseekerProfiles, eq, sql, count } from '@ddots/db';
import { loginSchema, type UserRole } from '@ddots/shared';
import { verifyPassword } from './password';
import { decryptSecret, verifyTotp, consumeBackupCode } from './totp';

export * from './totp';

/** Which OAuth providers are actually configured — drives which social buttons render.
 *  Mirrors the conditional provider registration below (single source of truth for the UI). */
export const socialProviders = {
  google: !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
  facebook: !!(process.env.AUTH_FACEBOOK_ID && process.env.AUTH_FACEBOOK_SECRET),
  linkedin: !!(process.env.AUTH_LINKEDIN_ID && process.env.AUTH_LINKEDIN_SECRET),
  twitter: !!(process.env.AUTH_TWITTER_ID && process.env.AUTH_TWITTER_SECRET),
} as const;
export type SocialProvider = keyof typeof socialProviders;

// Pure-JS (cyrb53) so this file stays edge-bundle safe (no node:crypto); only used to bucket failed logins per account.
const emailKey = (email: string) => {
  const s = email.toLowerCase();
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
};

/** Record a failed login (fail-open — never throws, never blocks sign-in). Stores a hash of the email, never the email. */
async function logFailedLogin(req: Request | undefined, reason: string, email?: string): Promise<void> {
  try {
    const ip = req?.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
    await db.insert(securityLogs).values({ event: 'FAILED_LOGIN', ip, metadata: { reason, ...(email ? { e: emailKey(email) } : {}) }, severity: 'warn' });
  } catch { /* never block auth on logging failure */ }
}

/** Brute-force throttle: 10 failures per account or 40 per IP in 15 minutes locks sign-in for the rest of the window. Fail-open if the DB check errors. */
async function isLockedOut(req: Request | undefined, email: string): Promise<boolean> {
  try {
    const ip = req?.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
    const since = sql`now() - interval '15 minutes'`;
    const [[byEmail], [byIp]] = await Promise.all([
      db.select({ n: count() }).from(securityLogs).where(sql`${securityLogs.event} = 'FAILED_LOGIN' AND ${securityLogs.createdAt} > ${since} AND ${securityLogs.metadata}->>'e' = ${emailKey(email)}`),
      ip ? db.select({ n: count() }).from(securityLogs).where(sql`${securityLogs.event} = 'FAILED_LOGIN' AND ${securityLogs.createdAt} > ${since} AND ${securityLogs.ip} = ${ip}`) : Promise.resolve([{ n: 0 }]),
    ]);
    return Number(byEmail?.n ?? 0) >= 10 || Number(byIp?.n ?? 0) >= 40;
  } catch {
    return false;
  }
}

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      needsOnboarding?: boolean;
    } & DefaultSession['user'];
  }
  interface User {
    role?: UserRole;
    createdAt?: Date | string | null;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: UserRole;
    needsOnboarding?: boolean;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: { strategy: 'jwt' },
  trustHost: true,
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
    // Extra OAuth providers register only when their credentials are configured — an
    // unconfigured provider must never reach NextAuth (it would break auth site-wide).
    ...(process.env.AUTH_FACEBOOK_ID && process.env.AUTH_FACEBOOK_SECRET
      ? [Facebook({ clientId: process.env.AUTH_FACEBOOK_ID, clientSecret: process.env.AUTH_FACEBOOK_SECRET, allowDangerousEmailAccountLinking: true })]
      : []),
    ...(process.env.AUTH_LINKEDIN_ID && process.env.AUTH_LINKEDIN_SECRET
      ? [LinkedIn({ clientId: process.env.AUTH_LINKEDIN_ID, clientSecret: process.env.AUTH_LINKEDIN_SECRET, allowDangerousEmailAccountLinking: true })]
      : []),
    ...(process.env.AUTH_TWITTER_ID && process.env.AUTH_TWITTER_SECRET
      ? [Twitter({ clientId: process.env.AUTH_TWITTER_ID, clientSecret: process.env.AUTH_TWITTER_SECRET, allowDangerousEmailAccountLinking: true })]
      : []),
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        totp: { label: '2FA code', type: 'text' },
      },
      authorize: async (raw, request) => {
        const req = request as unknown as Request | undefined;
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) { await logFailedLogin(req, 'invalid_input'); return null; }
        const { email, password } = parsed.data;
        if (await isLockedOut(req, email)) return null;

        const user = await db.query.users.findFirst({
          where: eq(users.email, email),
        });
        if (!user || !user.passwordHash || user.isBanned) { await logFailedLogin(req, 'no_user_or_banned', email); return null; }

        const ok = await verifyPassword(password, user.passwordHash);
        if (!ok) { await logFailedLogin(req, 'bad_password', email); return null; }

        // TOTP 2FA — only enforced for accounts that opted in (totpEnabled).
        // Accounts without 2FA are unaffected and log in exactly as before.
        if (user.totpEnabled && user.totpSecret) {
          const code = typeof raw.totp === 'string' ? raw.totp.trim() : '';
          if (!code) { await logFailedLogin(req, '2fa_required'); return null; }
          const secret = await decryptSecret(user.totpSecret);
          const totpOk = secret ? await verifyTotp(code, secret) : false;
          if (!totpOk) {
            // Allow a single-use backup code as fallback.
            const usedHash = await consumeBackupCode(code, user.totpBackupCodes ?? []);
            if (!usedHash) { await logFailedLogin(req, '2fa_invalid', email); return null; }
            await db
              .update(users)
              .set({ totpBackupCodes: (user.totpBackupCodes ?? []).filter((h) => h !== usedHash) })
              .where(eq(users.id, user.id));
          }
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id as string;
        token.role = (user.role ?? 'jobseeker') as UserRole;
        // Flag brand-new accounts (OAuth or credentials) so middleware routes them through onboarding once.
        const createdAt = (user as { createdAt?: Date | string | null }).createdAt;
        const created = createdAt ? new Date(createdAt).getTime() : 0;
        if (created && Date.now() - created < 60_000) token.needsOnboarding = true;
      }
      // session.update({ role }) after a server-side role change: never trust the client value —
      // re-read the role from the database (update runs in the Node auth route, not edge middleware).
      if (trigger === 'update' && session?.role && token.id) {
        const dbUser = await db.query.users.findFirst({ where: eq(users.id, token.id), columns: { role: true } });
        if (dbUser) token.role = dbUser.role as UserRole;
      }
      // Onboarding page calls update({ onboarded: true }) when finished — clear the flag.
      if (trigger === 'update' && session?.onboarded) {
        token.needsOnboarding = false;
      }
      // OAuth first sign-in: backfill role from DB.
      if (token.id && !token.role) {
        const dbUser = await db.query.users.findFirst({ where: eq(users.id, token.id) });
        token.role = (dbUser?.role ?? 'jobseeker') as UserRole;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.id) session.user.id = token.id;
      if (token.role) session.user.role = token.role;
      if (token.needsOnboarding) session.user.needsOnboarding = true;
      return session;
    },
  },
  events: {
    // On any sign-in (esp. first OAuth), ensure a jobseeker profile shell exists so the dashboard never hangs.
    // Runs only in the Node auth handler, never in edge middleware — safe to touch the DB here.
    async signIn({ user }) {
      if (!user?.id) return;
      // Only actual jobseekers get a profile shell. Creating one for every
      // user put employers into talent search (jobseekers.talentSearch reads
      // this table). Undefined role falls back to 'jobseeker', matching the
      // jwt/session callbacks above, so genuine signups are never skipped.
      if ((user.role ?? 'jobseeker') !== 'jobseeker') return;
      await db
        .insert(jobseekerProfiles)
        .values({ userId: user.id })
        .onConflictDoNothing({ target: jobseekerProfiles.userId });
    },
  },
});
