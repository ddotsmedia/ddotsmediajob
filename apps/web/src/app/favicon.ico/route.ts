import { brandIcon } from '@/lib/brand-icon';

// Browsers request /favicon.ico on every site regardless of <link rel=icon>; serve a real 32px
// icon instead of a 404 page.
export const dynamic = 'force-static';

export function GET() {
  return brandIcon(32);
}
