import type { Metadata } from 'next';

// Staff-only tool: keep it out of search results.
export const metadata: Metadata = { title: 'Quick Post (staff)', robots: { index: false, follow: false } };

export default function QuickPostLayout({ children }: { children: React.ReactNode }) {
  return children;
}
