import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { GuideView, type Guide } from '@/components/seo/guide-view';

const g: Guide = {
  path: '/resources/job-on-visit-visa-uae',
  label: 'Job on a Visit Visa',
  h1: 'Can You Get a Job in UAE on a Visit Visa? 2026 Guide',
  intro: 'Yes — you can look for work and attend interviews in the UAE on a visit visa or a jobseeker visa, but you can only start working after your employer gets your work permit and employment visa.',
  updated: '2026-12-07',
  steps: [
    { name: 'Choose the right visa', text: 'A tourist visit visa lets you attend interviews. The UAE jobseeker visit visa is designed for job hunting and does not need a sponsor or host in the UAE; check eligibility on the official u.ae page.' },
    { name: 'Plan your search before you arrive', text: 'Prepare your CV, shortlist employers and set job alerts so you can book interviews in your first days in the country.' },
    { name: 'Interview and receive an offer', text: 'Once selected, the employer issues an offer letter and applies for your work permit through MOHRE (or the free zone authority).' },
    { name: 'Change status to an employment visa', text: 'Your employer arranges the entry permit or in-country status change, medical test and Emirates ID. Do not start work before the permit is approved.' },
  ],
  sections: [
    {
      h: 'Visit visa vs jobseeker visa',
      p: [
        'A regular visit visa is meant for tourism and short visits; you may attend interviews but cannot work. The jobseeker visit visa is issued for 60, 90 or 120 days for eligible skilled workers and recent graduates of top universities, and you can apply without a UAE sponsor.',
        'Requirements and fees change, so always confirm the current rules on the official UAE government portal before applying.',
      ],
      links: [
        { href: 'https://u.ae/en/information-and-services/visa-and-emirates-id/visit-visas/jobseeker-visit-visa', label: 'Jobseeker visit visa — u.ae (official)' },
        { href: '/visa-guide', label: 'UAE visa guide 2026' },
      ],
    },
    {
      h: 'Important: do not work on a visit visa',
      p: [
        'Working without a valid work permit can lead to fines and deportation for the worker and penalties for the employer. Probation, training or "trial days" also count as work. Wait until your employer confirms your permit is approved.',
      ],
    },
    {
      h: 'Find employers hiring now',
      p: ['Focus on fresh listings and walk-in interviews so you use your visa days efficiently.'],
      links: [
        { href: '/walk-in-interviews', label: 'Walk-in interviews' },
        { href: '/jobs/urgent-job-vacancies-dubai', label: 'Urgent job vacancies in Dubai' },
        { href: '/jobs/visa-provided', label: 'Jobs with visa provided' },
      ],
    },
  ],
  faq: [
    { q: 'Can I get a job in UAE on a visit visa?', a: 'Yes. You can search and interview on a visit visa. After you are hired, your employer applies for your work permit and employment visa; you start work only once it is approved.' },
    { q: 'Can I work in Dubai on a visit visa?', a: 'No. Working on a visit visa is not allowed. You must wait for your employment visa or work permit.' },
    { q: 'Does my visit visa need to be cancelled before the work visa?', a: 'Your employer can usually change your status inside the UAE or issue a new entry permit. Ask your employer or the PRO which process applies to you.' },
    { q: 'Who can apply for the UAE jobseeker visa?', a: 'It is aimed at skilled workers and recent graduates of top-ranked universities. Check the latest eligibility list on u.ae before applying.' },
  ],
  related: [
    { href: '/resources/how-to-find-a-job-in-uae', label: 'How to find a job in UAE' },
    { href: '/visa-guide', label: 'UAE visa guide' },
    { href: '/resources/labour-rights', label: 'UAE labour rights' },
    { href: '/jobs/visa-provided', label: 'Visa provided jobs' },
  ],
};

export const metadata: Metadata = {
  title: { absolute: 'Can I Get a Job in UAE on a Visit Visa? 2026 Guide | DdotsMediaJobs' },
  description: g.intro,
  alternates: { canonical: `${SITE.url}${g.path}` },
};

export default function Page() {
  return <GuideView g={g} />;
}
