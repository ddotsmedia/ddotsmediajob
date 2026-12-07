import type { MetadataRoute } from 'next';
import { SITE } from '@ddots/shared';

const DISALLOW = ['/dashboard/', '/employer/', '/admin/', '/api/'];
// AI search/answer crawlers, listed explicitly so answer engines can cite public job pages (GEO/AEO).
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'DuckAssistBot'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: DISALLOW },
      { userAgent: AI_BOTS, allow: ['/', '/llms.txt'], disallow: DISALLOW },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
