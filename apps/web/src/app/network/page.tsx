import type { Metadata } from 'next';
import { NetworkClient } from './network-client';

export const metadata: Metadata = {
  title: { absolute: 'Professional Network | DdotsMediaJobs' },
  description: 'Meet UAE professionals: find mentors, CV reviews, career advice and job referrals.',
  robots: { index: false, follow: false }, // members-only while in pilot
};

export default function NetworkPage() {
  return <NetworkClient />;
}
