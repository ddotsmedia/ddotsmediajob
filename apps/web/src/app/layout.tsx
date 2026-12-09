import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { SITE } from '@ddots/shared';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { PostJobFab } from '@/components/post-job-fab';
import { AnnouncementBanner } from '@/components/announcement-banner';
import { MobileBottomNav } from '@/components/mobile-bottom-nav';
import { DeferredWidgets } from '@/components/deferred-widgets';
import { ErrorBoundary } from '@/components/error-boundary';
import './globals.css';

// Plus Jakarta Sans for headings/logo, DM Sans for body. Loaded at runtime from Google Fonts
// (not next/font/google) so a Google Fonts hiccup can never fail the CI build.
const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
const FONT_VARS = { '--font-jakarta': "'Plus Jakarta Sans'", '--font-dm': "'DM Sans'" } as React.CSSProperties;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — ${SITE.tagline}`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  keywords: ['jobs in UAE', 'jobs in Dubai', 'job vacancies in Dubai', 'jobs in Abu Dhabi', 'jobs in Sharjah', 'jobs in Ajman', 'jobs in Al Ain', 'UAE job vacancies 2026', 'urgent hiring Dubai', 'walk-in interview Dubai', 'part time jobs UAE', 'driver jobs UAE', 'visa provided jobs UAE', 'jobs for freshers UAE', 'WhatsApp job groups UAE', 'job portal UAE'],
  authors: [{ name: SITE.name }],
  // No title/description/url here: they would leak the homepage card into every page.
  // Pages set their own via ogMeta(); pages without it fall back to <title>/description.
  openGraph: { type: 'website', locale: 'en_AE', siteName: SITE.name },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
  verification: { google: 'fiL1uWQdtfFe_yEmZhYLeak6z02DmgRo_FKjPcl_q3o' },
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'DdotsJobs' },
};

export const viewport: Viewport = {
  themeColor: '#2a9aa4',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover', // required for env(safe-area-inset-*) on notched iPhones
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="overflow-x-hidden" style={FONT_VARS} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS_CSS} />
      </head>
      <body className="flex min-h-screen flex-col">
        <Providers>
          <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-900 focus:shadow">Skip to content</a>
          <AnnouncementBanner />
          <SiteHeader />
          <main id="main-content" tabIndex={-1} className="flex-1 pb-16 outline-none md:pb-0"><ErrorBoundary>{children}</ErrorBoundary></main>
          <SiteFooter />
          <MobileBottomNav />
          <PostJobFab />
          <DeferredWidgets />
        </Providers>
        {process.env.NEXT_PUBLIC_UMAMI_ID && (
          <Script
            src={`${process.env.NEXT_PUBLIC_UMAMI_URL ?? 'https://analytics.ddotsmediajobs.com'}/script.js`}
            data-website-id={process.env.NEXT_PUBLIC_UMAMI_ID}
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
