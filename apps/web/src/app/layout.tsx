import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Plus_Jakarta_Sans, DM_Sans } from 'next/font/google';
import { SITE } from '@ddots/shared';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { PostJobFab } from '@/components/post-job-fab';
import { AnnouncementBanner } from '@/components/announcement-banner';
import { MobileBottomNav } from '@/components/mobile-bottom-nav';
import { AccessibilityWidget } from '@/components/accessibility-widget';
import { CompareBar } from '@/components/compare-bar';
import { InstallPrompt } from '@/components/install-prompt';
import { ErrorBoundary } from '@/components/error-boundary';
import './globals.css';

// Plus Jakarta Sans for headings/logo, DM Sans for body.
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-jakarta', display: 'swap' });
const dmSans = DM_Sans({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-dm', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — ${SITE.tagline}`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  keywords: ['UAE jobs', 'Dubai jobs', 'Abu Dhabi jobs', 'job portal UAE', 'careers UAE', 'vacancies'],
  authors: [{ name: SITE.name }],
  // No title/description/url here: they would leak the homepage card into every page.
  // Pages set their own via ogMeta(); pages without it fall back to <title>/description.
  openGraph: { type: 'website', locale: 'en_AE', siteName: SITE.name },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
  verification: { google: 'fiL1uWQdtfFe_yEmZhYLeak6z02DmgRo_FKjPcl_q3o' },
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'DdotsJobs' },
  icons: { icon: '/logo-mark.png', apple: '/logo-mark.png' },
};

export const viewport: Viewport = {
  themeColor: '#2a9aa4',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover', // required for env(safe-area-inset-*) on notched iPhones
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${dmSans.variable} overflow-x-hidden`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <Providers>
          <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-900 focus:shadow">Skip to content</a>
          <AnnouncementBanner />
          <SiteHeader />
          <main id="main-content" tabIndex={-1} className="flex-1 pb-16 outline-none md:pb-0"><ErrorBoundary>{children}</ErrorBoundary></main>
          <SiteFooter />
          <MobileBottomNav />
          <PostJobFab />
          <CompareBar />
          <InstallPrompt />
          <AccessibilityWidget />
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
