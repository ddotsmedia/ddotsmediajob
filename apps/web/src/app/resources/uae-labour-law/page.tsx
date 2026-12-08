import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { GuideView, type Guide } from '@/components/seo/guide-view';

const g: Guide = {
  path: '/resources/uae-labour-law',
  label: 'UAE Labour Law',
  h1: 'UAE Labour Law 2026: Working Hours, Probation, Leave & Gratuity',
  intro:
    'Private-sector jobs in the UAE are governed by Federal Decree-Law No. 33 of 2021. In short: 8 working hours a day, probation of up to 6 months, 30 days of annual leave after a year, overtime paid at least 25% extra, and end-of-service gratuity after one year.',
  updated: '2026-12-08',
  sections: [
    {
      h: 'Working hours and overtime',
      p: [
        'Normal working hours are a maximum of 8 a day or 48 a week. You cannot work more than 5 consecutive hours without a break of at least one hour in total, and you are entitled to at least one paid weekend day.',
        'Overtime is limited to 2 hours a day and 144 hours over any three weeks. It is paid at your basic wage plus at least 25%, or plus at least 50% between 10pm and 4am (shift workers excluded). Work on your weekend requires a substitute day off or the day’s wage plus at least 50%.',
        'Hours are reduced by 2 a day during Ramadan, and outdoor work is banned from 12:30pm to 3pm between 15 June and 15 September.',
      ],
      links: [{ href: '/tools/overtime-calculator', label: 'Calculate your overtime pay' }],
    },
    {
      h: 'Probation period',
      p: [
        'Probation can last up to 6 months, and an employer can only put you on probation once. Your employer can end the contract during probation with at least 14 days’ written notice.',
        'To move to another UAE employer during probation you must give your current employer at least one month’s written notice, and the new employer usually compensates the old one. To leave the country you give at least 14 days’ notice.',
      ],
    },
    {
      h: 'Notice period and termination',
      p: [
        'After probation, the notice period set in your contract must be between 30 and 90 days. Both sides must follow it, or pay compensation equal to the wages for the notice period.',
      ],
    },
    {
      h: 'Annual leave',
      p: [
        'You earn 2 days of leave a month once you have completed 6 months, and 30 days a year after one year of service. Official public holidays are separate paid days off. Unused earned leave is paid when your contract ends.',
      ],
      links: [{ href: '/tools/leave-salary-calculator', label: 'Calculate your leave salary' }],
    },
    {
      h: 'End-of-service gratuity',
      p: [
        'After at least one year of continuous service you receive 21 days of basic wage for each of the first five years and 30 days for each year after that, pro rata for part-years, up to a maximum of two years’ wage. Gratuity is paid on basic wage only, and your employer must pay all final dues within 14 days of the contract ending.',
      ],
      links: [{ href: '/tools/gratuity-calculator', label: 'Calculate your gratuity' }],
    },
    {
      h: 'If your rights are not respected',
      p: [
        'Document the problem in writing, raise it with your employer and, if it is not solved, file a complaint with the Ministry of Human Resources and Emiratisation (MOHRE).',
      ],
      links: [
        { href: '/resources/mohre-complaint', label: 'How to file a MOHRE complaint' },
        { href: '/resources/labour-rights', label: 'Labour rights guide' },
        { href: 'https://u.ae/en/information-and-services/jobs/Sector-of-employment/employment-in-the-private-sector/working-hours', label: 'Working hours and overtime — u.ae (official)' },
      ],
    },
  ],
  faq: [
    { q: 'What are the normal working hours in the UAE?', a: '8 hours a day or 48 hours a week in the private sector, reduced by 2 hours a day during Ramadan.' },
    { q: 'How long can probation be in the UAE?', a: 'Up to 6 months, and only once with the same employer. The employer must give at least 14 days’ written notice to end the contract during probation.' },
    { q: 'What is the notice period in the UAE?', a: 'Between 30 and 90 days after probation, as set in your employment contract.' },
    { q: 'How many days of annual leave do I get?', a: '30 days a year after one year of service, and 2 days a month after 6 months of service.' },
    { q: 'How is overtime paid in the UAE?', a: 'Basic wage plus at least 25%, or plus at least 50% between 10pm and 4am. Overtime is limited to 2 hours a day.' },
    { q: 'When do I get gratuity?', a: 'After one full year of service. You receive 21 days of basic wage per year for the first five years and 30 days per year after that, capped at two years’ wage.' },
  ],
  related: [
    { href: '/tools/gratuity-calculator', label: 'Gratuity calculator' },
    { href: '/tools/overtime-calculator', label: 'Overtime calculator' },
    { href: '/resources/mohre-complaint', label: 'MOHRE complaint guide' },
    { href: '/resources/unemployment-insurance-uae', label: 'Unemployment insurance' },
  ],
};

export const metadata: Metadata = {
  title: { absolute: 'UAE Labour Law 2026 — Hours, Leave, Gratuity Guide' },
  description: g.intro,
  keywords: ['uae labour law', 'uae labour law 2026', 'probation period uae', 'notice period uae', 'working hours in uae', 'annual leave uae'],
  alternates: { canonical: `${SITE.url}${g.path}` },
};

export default function Page() {
  return <GuideView g={g} />;
}
