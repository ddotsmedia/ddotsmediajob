import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { IntentJobsView, type IntentConfig } from '@/components/seo/intent-jobs-view';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: { absolute: "Part Time Jobs in Dubai 2026 \u2014 Evening & Weekend Work | DdotsMediaJobs" },
  description: "Part time jobs in Dubai: evening, weekend and hourly vacancies in retail, hospitality, tutoring, delivery and promotions. Apply free via WhatsApp.",
  alternates: { canonical: `${SITE.url}/jobs/part-time-jobs-dubai` },
};

const config: IntentConfig = {
  canonical: '/jobs/part-time-jobs-dubai',
  h1: "Part Time Jobs in Dubai 2026",
  subtitle: "Flexible, hourly and weekend roles across Dubai \u2014 updated daily.",
  listInput: { jobType: 'part-time', emirate: 'dubai' },
  intro: [
    "Dubai has the largest part-time job market in the UAE. Retail outlets in malls, cafes and restaurants, event companies, tutoring centres and delivery platforms regularly hire part-time staff for evening, weekend and shift work.",
    "This page lists part-time vacancies in Dubai currently live on DdotsMediaJobs. Each listing shows the role, pay where disclosed, area and how to apply, often directly on WhatsApp.",
    "To work part-time legally in Dubai you need either your sponsor's permission or a MOHRE part-time work permit. Students on a family visa can also work part-time with the right permit.",
  ],
  faq: [
    { q: "Can I work part time in Dubai?", a: "Yes. You need a MOHRE part-time work permit or permission from your current sponsor. Many retail, hospitality, tutoring and event roles in Dubai are offered part-time." },
    { q: "How much do part time jobs in Dubai pay?", a: "Hourly pay commonly ranges from about AED 25 to AED 60 depending on the role; tutoring and specialised work can pay more. Check the salary shown on each listing." },
    { q: "Can students get part time jobs in Dubai?", a: "Yes. Students on a family or student visa can work part-time with the required permit. Retail, cafes, events and tutoring are the most common options." },
    { q: "Where can I find part time jobs in Dubai near me?", a: "Use the listings on this page, filter by area on the jobs page, and join our free WhatsApp job groups to get new Dubai part-time vacancies as soon as they are posted." },
  ],
};

export default function Page() {
  return <IntentJobsView config={config} />;
}
