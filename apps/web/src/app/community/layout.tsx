import type { Metadata } from 'next';
import { ogMeta } from '@/lib/og-meta';

const title = 'UAE Jobs Community — Questions, Advice & Discussions';
const description = 'Ask questions, share job-hunting tips and get advice from people working across the UAE.';
export const metadata: Metadata = { title: { absolute: `${title} | DdotsMediaJobs` }, description, ...ogMeta(title, description, '/community') };

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
