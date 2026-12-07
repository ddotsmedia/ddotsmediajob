import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { IntentJobsView, type IntentConfig } from '@/components/seo/intent-jobs-view';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: { absolute: "Urgent Job Vacancies in Dubai 2026 \u2014 Immediate Hiring | DdotsMediaJobs" },
  description: "Urgent job vacancies in Dubai with immediate joining: drivers, sales, hospitality, security, cleaners and technicians. Apply today via WhatsApp.",
  alternates: { canonical: `${SITE.url}/jobs/urgent-job-vacancies-dubai` },
};

const config: IntentConfig = {
  canonical: '/jobs/urgent-job-vacancies-dubai',
  h1: "Urgent Job Vacancies in Dubai",
  subtitle: "Dubai employers hiring immediately \u2014 apply today.",
  listInput: { isUrgent: true, emirate: 'dubai' },
  intro: [
    "These Dubai vacancies are marked urgent by employers who need to fill them quickly, often with immediate joining. Common urgent roles include drivers, sales staff, hospitality, security, cleaners and technicians.",
    "Listings are refreshed daily and expire after 7 days, so everything here is current. Many employers accept applications directly on WhatsApp.",
    "Have your CV, passport copy and visa details ready so you can apply and attend interviews the same day.",
  ],
  faq: [
    { q: "How can I find urgent jobs in Dubai?", a: "Check this page daily, join our free WhatsApp job groups and set a job alert. Urgent Dubai vacancies are posted every day." },
    { q: "Can I join immediately on a visit visa?", a: "Some employers hire candidates on a visit visa and process the employment visa after selection. Check each listing for visa details." },
    { q: "Are urgent jobs in Dubai genuine?", a: "Listings are reviewed before publishing. Never pay any fee to an employer or agent for a job; report any listing that asks for money." },
  ],
};

export default function Page() {
  return <IntentJobsView config={config} />;
}
