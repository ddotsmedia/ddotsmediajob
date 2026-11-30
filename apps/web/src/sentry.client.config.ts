// Browser Sentry init — only when a public DSN is configured. The SDK is imported lazily so
// visitors don't download it when Sentry is off (NEXT_PUBLIC_* is inlined at build time).
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  void import('@sentry/nextjs').then((Sentry) =>
    Sentry.init({
      dsn,
      tracesSampleRate: 0.1,
      enabled: process.env.NODE_ENV === 'production',
      ignoreErrors: [
        'NEXT_NOT_FOUND',
        'NEXT_REDIRECT',
        'AbortError',
        'The user aborted a request',
        'Load failed',
        'ResizeObserver loop',
      ],
    }),
  );
}

export {};
