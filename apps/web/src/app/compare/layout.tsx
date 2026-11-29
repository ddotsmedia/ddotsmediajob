import type { Metadata } from 'next';

// Per-user comparison tray — no indexable content.
export const metadata: Metadata = { title: 'Compare Jobs', alternates: { canonical: '/compare' }, robots: { index: false, follow: true } };

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
