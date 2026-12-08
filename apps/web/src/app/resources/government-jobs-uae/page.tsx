import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { GuideView, type Guide } from '@/components/seo/guide-view';

const g: Guide = {
  path: '/resources/government-jobs-uae',
  label: 'UAE Government Jobs',
  h1: 'How to Apply for Government Jobs in UAE & Dubai (2026)',
  intro: 'UAE federal and local government entities recruit through their own official career portals. Emiratis get priority for many roles, but expats are hired too — especially in healthcare, education, engineering and specialist fields.',
  updated: '2026-12-07',
  steps: [
    { name: 'Find the official portal', text: 'Start from the UAE government portal (u.ae), which lists official recruitment channels for federal and local government jobs.' },
    { name: 'Create a profile', text: 'Register on the portal, upload an up-to-date CV and your attested certificates, and fill in your education and experience in full.' },
    { name: 'Apply and track', text: 'Apply only through the official portal or the entity\'s own careers page and track your application status there.' },
    { name: 'Prepare for assessments', text: 'Government hiring often includes written tests, competency interviews and background checks, so the process can take longer than in the private sector.' },
  ],
  sections: [
    {
      h: 'Official places to search',
      p: [
        'Use official sources only. The UAE government portal explains how to search for government sector jobs and links to the official channels. Dubai Government entities advertise on Dubai Careers.',
      ],
      links: [
        { href: 'https://u.ae/en/information-and-services/jobs/working-in-uae-government-sector/search-for-a-job-in-government-sector', label: 'Search for a job in the government sector — u.ae (official)' },
        { href: 'https://government.ae/en/resources/government-jobs', label: 'Government jobs — government.ae (official)' },
        { href: 'https://dubaicareers.ae', label: 'Dubai Careers — Dubai Government jobs portal' },
      ],
    },
    {
      h: 'Beware of fake government job offers',
      p: [
        'Government entities never ask candidates to pay for applications, interviews or visas, and they do not recruit through social media messages from personal accounts. Treat any request for money as a scam.',
      ],
      links: [{ href: '/tools/job-scam-checker', label: 'Check an offer with the job scam checker' }],
    },
    {
      h: 'Private-sector alternatives',
      p: ['Semi-government companies and government contractors also hire in large numbers through regular job portals.'],
      links: [
        { href: '/jobs', label: 'Browse all UAE jobs' },
        { href: '/companies', label: 'Companies hiring in UAE' },
      ],
    },
  ],
  faq: [
    { q: 'Can expats get government jobs in the UAE?', a: 'Yes. Emiratis have priority for many roles, but government entities hire expats, particularly for specialist roles in healthcare, education and engineering.' },
    { q: 'How do I apply for Dubai government jobs?', a: 'Apply through Dubai Careers, the Dubai Government jobs portal, or directly on the careers page of the government entity.' },
    { q: 'Do I need attested certificates for a government job?', a: 'Usually yes. Prepare attested degree certificates and any professional licence required for your field.' },
    { q: 'Are government job ads on WhatsApp genuine?', a: 'Treat them with caution. Always confirm a vacancy on the entity\'s official website before applying, and never pay any fee.' },
  ],
  related: [
    { href: '/resources/how-to-find-a-job-in-uae', label: 'How to find a job in UAE' },
    { href: '/jobs/emiratization', label: 'Emiratisation jobs' },
    { href: '/nafis-guide', label: 'Nafis guide' },
    { href: '/salary-guide', label: 'UAE salary guide' },
  ],
};

export const metadata: Metadata = {
  title: { absolute: 'UAE Government Jobs 2026 — How to Apply in Dubai & Abu Dhabi | DdotsMediaJobs' },
  description: g.intro,
  alternates: { canonical: `${SITE.url}${g.path}` },
};

export default function Page() {
  return <GuideView g={g} />;
}
