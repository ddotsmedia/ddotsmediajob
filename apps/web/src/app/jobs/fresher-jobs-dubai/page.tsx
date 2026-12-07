import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { IntentJobsView, type IntentConfig } from '@/components/seo/intent-jobs-view';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: { absolute: "Jobs in Dubai for Freshers 2026 \u2014 No Experience Needed | DdotsMediaJobs" },
  description: "Jobs in Dubai for freshers with no experience: sales, retail, admin, hospitality, customer service and driving roles. Visa-provided options. Apply free.",
  alternates: { canonical: `${SITE.url}/jobs/fresher-jobs-dubai` },
};

const config: IntentConfig = {
  canonical: '/jobs/fresher-jobs-dubai',
  h1: "Jobs in Dubai for Freshers 2026",
  subtitle: "Entry-level Dubai vacancies that welcome candidates with little or no experience.",
  listInput: { isFresher: true, emirate: 'dubai' },
  intro: [
    "Dubai employers hire freshers every day for retail, sales, hospitality, customer service, admin and warehouse roles, where training is provided on the job.",
    "This page lists fresher-friendly vacancies in Dubai currently live on DdotsMediaJobs, with salary where disclosed and how to apply.",
    "Keep your CV to one or two pages, add a professional photo, list your visa status and languages, and apply quickly \u2014 fresher roles in Dubai fill fast.",
  ],
  faq: [
    { q: "Can I get a job in Dubai without experience?", a: "Yes. Retail, sales, hospitality, customer service, admin and warehouse employers in Dubai regularly hire freshers and train them." },
    { q: "What is the salary for freshers in Dubai?", a: "Entry-level salaries in Dubai commonly range from about AED 2,000 to AED 5,000 per month depending on the role, plus benefits such as visa, accommodation or transport." },
    { q: "Do Dubai fresher jobs include a visa?", a: "Many do. Look for the \"Visa provided\" badge on each listing and confirm the full package before accepting." },
  ],
};

export default function Page() {
  return <IntentJobsView config={config} />;
}
