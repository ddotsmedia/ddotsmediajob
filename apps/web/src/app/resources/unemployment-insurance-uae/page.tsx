import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { GuideView, type Guide } from '@/components/seo/guide-view';

const g: Guide = {
  path: '/resources/unemployment-insurance-uae',
  label: 'Unemployment Insurance',
  h1: 'UAE Unemployment Insurance (ILOE) 2026: Cost, Claim & Eligibility',
  intro:
    'The UAE Involuntary Loss of Employment (ILOE) scheme pays you 60% of your insured salary for up to 3 months if you lose your job through no fault of your own. It costs no more than AED 5 a month for most employees, and you must have paid for 12 continuous months before you can claim.',
  updated: '2026-12-08',
  steps: [
    { name: 'Subscribe', text: 'Subscribe through the official ILOE website or app, a Tasheel or Tawjeeh centre, or one of the other approved channels such as bank apps, kiosks or exchange houses.' },
    { name: 'Keep paying on time', text: 'Pay your premium on schedule. A claim needs 12 continuous months of subscription with all premiums paid.' },
    { name: 'Claim within 30 days', text: 'If you lose your job involuntarily, submit your claim within 30 days of the end of your employment.' },
    { name: 'Look for work', text: 'Compensation stops if you find a new job during the eligibility period.' },
  ],
  sections: [
    {
      h: 'How much does ILOE cost?',
      p: [
        'Category 1 covers employees whose basic salary is under AED 16,000, with a premium of no more than AED 5 a month. Category 2 covers basic salaries above AED 16,000, with a premium of no more than AED 10 a month.',
      ],
    },
    {
      h: 'How much do you receive?',
      p: [
        'You receive 60% of your insured salary for up to 3 months. Monthly payments are capped at AED 10,000 for Category 1 and AED 20,000 for Category 2.',
      ],
    },
    {
      h: 'When you cannot claim',
      p: [
        'ILOE does not pay if you resign, if you are dismissed for disciplinary reasons, if you are in the middle of a work-absence complaint, or if the claim involves fraud. Domestic workers, investors, temporary-contract workers and under-18s are not covered.',
        'Not subscribing can lead to a fine, so enrol as soon as you start work.',
      ],
      links: [
        { href: 'https://u.ae/en/information-and-services/jobs/Workplace-regulations/insurance/unemployment-insurance-scheme', label: 'Unemployment insurance scheme — u.ae (official)' },
        { href: '/resources/uae-labour-law', label: 'UAE labour law guide' },
        { href: '/jobs', label: 'Find your next job' },
      ],
    },
  ],
  faq: [
    { q: 'How much does UAE unemployment insurance cost?', a: 'No more than AED 5 a month for basic salaries under AED 16,000, and no more than AED 10 a month for higher salaries.' },
    { q: 'How much is the ILOE payout?', a: '60% of your insured salary for up to 3 months, capped at AED 10,000 a month (Category 1) or AED 20,000 a month (Category 2).' },
    { q: 'How long must I subscribe before I can claim?', a: '12 continuous months with all premiums paid on time.' },
    { q: 'Can I claim ILOE if I resign?', a: 'No. Resignation and disciplinary dismissal are not covered.' },
    { q: 'How long do I have to submit a claim?', a: '30 days from the end of your employment.' },
    { q: 'Where can I subscribe to ILOE?', a: 'Through the official ILOE website and app, Tasheel and Tawjeeh centres, bank apps, kiosks and approved exchange houses.' },
  ],
  related: [
    { href: '/resources/uae-labour-law', label: 'UAE labour law guide' },
    { href: '/resources/mohre-complaint', label: 'MOHRE complaint guide' },
    { href: '/tools/gratuity-calculator', label: 'Gratuity calculator' },
    { href: '/resources/job-on-visit-visa-uae', label: 'Job on a visit visa' },
  ],
};

export const metadata: Metadata = {
  title: { absolute: 'UAE Unemployment Insurance (ILOE) 2026 — Cost & Claim' },
  description: g.intro,
  keywords: ['unemployment insurance uae', 'iloe', 'iloe claim', 'uae job loss insurance', 'iloe subscription'],
  alternates: { canonical: `${SITE.url}${g.path}` },
};

export default function Page() {
  return <GuideView g={g} />;
}
