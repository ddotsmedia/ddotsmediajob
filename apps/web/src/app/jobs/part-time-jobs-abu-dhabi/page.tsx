import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { IntentJobsView, type IntentConfig } from '@/components/seo/intent-jobs-view';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: { absolute: "Part Time Jobs in Abu Dhabi 2026 \u2014 Flexible Vacancies | DdotsMediaJobs" },
  description: "Part time jobs in Abu Dhabi and Al Ain: hourly, evening and weekend roles in retail, hospitality, tutoring and admin. Apply free.",
  alternates: { canonical: `${SITE.url}/jobs/part-time-jobs-abu-dhabi` },
};

const config: IntentConfig = {
  canonical: '/jobs/part-time-jobs-abu-dhabi',
  h1: "Part Time Jobs in Abu Dhabi 2026",
  subtitle: "Hourly, evening and weekend roles in Abu Dhabi and Al Ain.",
  listInput: { jobType: 'part-time', emirate: 'abu-dhabi' },
  intro: [
    "Abu Dhabi employers increasingly offer part-time and flexible roles, especially in retail, hospitality, education support, events and administration across Abu Dhabi city and Al Ain.",
    "This page lists part-time vacancies in Abu Dhabi live on DdotsMediaJobs, refreshed daily, with pay, location and how to apply.",
    "A MOHRE part-time work permit or your sponsor's permission is required before you start. Confirm the hours, pay basis and transport before accepting.",
  ],
  faq: [
    { q: "Are there part time jobs in Abu Dhabi?", a: "Yes. Retail, cafes, tutoring centres, event companies and offices in Abu Dhabi and Al Ain hire part-time staff, often for evenings and weekends." },
    { q: "Do I need a permit for part time work in Abu Dhabi?", a: "Yes. You need a MOHRE part-time work permit or written permission from your sponsor." },
    { q: "How do I apply for part time jobs in Abu Dhabi?", a: "Open a listing on this page and apply on the site or directly on WhatsApp. Set a job alert to hear about new roles first." },
  ],
};

export default function Page() {
  return <IntentJobsView config={config} />;
}
