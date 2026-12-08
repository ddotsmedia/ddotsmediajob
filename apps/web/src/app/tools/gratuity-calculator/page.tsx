import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { CalculatorPage, type CalcPage } from '@/components/seo/calculator-page';
import { GratuityCalculator } from '@/components/tools/labour-calculators';

export const metadata: Metadata = {
  title: { absolute: 'Gratuity Calculator UAE 2026 — End of Service Benefits' },
  description: 'Free UAE gratuity calculator. Estimate your end of service benefits under the UAE Labour Law: 21 days’ basic pay per year for 5 years, 30 days after.',
  keywords: ['gratuity calculator uae', 'end of service calculator uae', 'uae gratuity calculation', 'end of service benefits uae', 'gratuity calculator dubai'],
  alternates: { canonical: `${SITE.url}/tools/gratuity-calculator` },
};

const c: CalcPage = {
  path: '/tools/gratuity-calculator',
  name: 'UAE Gratuity Calculator',
  h1: 'UAE Gratuity Calculator 2026 — End of Service Benefits',
  answer:
    'UAE gratuity is 21 days of basic salary for each of the first five years of service and 30 days of basic salary for each year after that, paid pro rata for part-years. You must complete at least one year, and the total cannot exceed two years of basic salary.',
  sections: [
    {
      h: 'How UAE gratuity is calculated',
      p: [
        'Gratuity is worked out on your last basic salary — allowances such as housing and transport are not included. Divide your monthly basic by 30 to get a daily wage, then multiply by 21 for each of your first five years and by 30 for each later year.',
        'Example: with a basic salary of AED 6,000 and exactly 3 years of service, the daily wage is AED 200 and gratuity is 3 × 21 = 63 days, or AED 12,600.',
        'Days of unpaid leave are not counted as service. Any amounts you legally owe your employer can be deducted from the final settlement.',
      ],
    },
    {
      h: 'Resignation and termination',
      p: [
        'Under Federal Decree-Law No. 33 of 2021, which replaced the old limited and unlimited contract rules, the gratuity formula is the same however the contract ends, and your employer cannot withhold gratuity just because you resigned. You still need one full year of continuous service.',
        'Your employer must pay your final dues, including gratuity, within 14 days of the end of the contract. If they do not, you can file a complaint with the Ministry of Human Resources and Emiratisation (MOHRE).',
      ],
    },
  ],
  faq: [
    { q: 'How much gratuity will I get after 5 years in UAE?', a: 'After exactly five years you receive 105 days of basic salary (21 days × 5 years). With a basic salary of AED 5,000 that is about AED 17,500.' },
    { q: 'Is gratuity calculated on basic or gross salary in UAE?', a: 'On basic salary only. Housing, transport and other allowances are excluded.' },
    { q: 'Do I get gratuity if I resign in the UAE?', a: 'Yes. Under the current UAE Labour Law gratuity is due after one year of continuous service, and an employer cannot withhold it because you resigned.' },
    { q: 'Do I get gratuity if I worked less than one year?', a: 'No. Gratuity is only payable once you complete at least one year of continuous service.' },
    { q: 'Is there a maximum gratuity in the UAE?', a: 'Yes. Total gratuity cannot exceed two years of basic salary.' },
    { q: 'When must gratuity be paid?', a: 'Within 14 days of the end of the employment contract, together with any other final dues.' },
  ],
  related: [{ href: '/tools/salary-calculator', label: 'UAE Salary Calculator' }],
};

export default function Page() {
  return (
    <CalculatorPage c={c}>
      <GratuityCalculator />
    </CalculatorPage>
  );
}
