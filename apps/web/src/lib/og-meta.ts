import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';

/** Self-canonical + per-page OpenGraph/Twitter so shares and Google see this page, not the homepage. */
export function ogMeta(title: string, description: string, path: string): Pick<Metadata, 'alternates' | 'openGraph' | 'twitter'> {
  return {
    alternates: { canonical: path },
    openGraph: { type: 'website', locale: 'en_AE', siteName: SITE.name, title, description, url: path },
    twitter: { card: 'summary_large_image', title, description },
  };
}
