import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { CalculatorPage, type CalcPage } from '@/components/seo/calculator-page';
import { LeaveSalaryCalculator } from '@/components/tools/labour-calculators';

export const metadata: Metadata = {
  title: { absolute: 'Leave Salary Calculator UAE 2026 — Annual Leave Pay' },
  description: 'Calculate your UAE leave salary and annual leave entitlement: 2 days a month after 6 months, 30 days a year after one year. Free calculator.',
  keywords: ['leave salary calculator uae', 'annual leave uae', 'leave salary calculation uae', 'annual leave entitlement uae'],
  alternates: { canonical: `${SITE.url}/tools/leave-salary-calculator` },
};

const c: CalcPage = {
  path: '/tools/leave-salary-calculator',
  name: 'Leave Salary Calculator',
  h1: 'UAE Leave Salary Calculator — Annual Leave Pay',
  answer:
    'In the UAE you earn 2 days of paid annual leave per month after six months of service, and 30 days per year once you complete one year. Leave salary is your daily wage (monthly salary ÷ 30) multiplied by the leave days, and unused leave is paid out on your basic wage when the contract ends.',
  sections: [
    {
      h: 'How leave salary is calculated',
      p: [
        'Divide your monthly salary by 30 to get a daily rate and multiply by the number of leave days. Some contracts include the housing allowance in leave pay — tick it in only if yours does.',
        'Example: a basic salary of AED 4,000 and 30 days of leave gives AED 4,000 of leave salary.',
      ],
    },
    {
      h: 'Annual leave rules in the UAE',
      p: [
        'Employees with less than six months of service do not yet earn annual leave. Between six months and one year, leave builds up at 2 days per month. After the first year, the entitlement is 30 calendar days a year.',
        'When you leave a job, any unused leave you have earned must be paid in your final settlement.',
      ],
    },
  ],
  faq: [
    { q: 'How many days of annual leave do I get in the UAE?', a: '30 calendar days per year after one year of service, and 2 days per month for service between six months and one year.' },
    { q: 'Is leave salary paid on basic or gross salary?', a: 'Payment for unused leave at the end of service is calculated on the basic wage. Some contracts are more generous and include allowances.' },
    { q: 'Can my employer refuse to pay unused leave?', a: 'No. Earned but unused annual leave must be paid when your employment ends. If it is not, you can complain to MOHRE.' },
    { q: 'Do public holidays count as annual leave?', a: 'No. Official public holidays are paid days off and are separate from your annual leave.' },
  ],
  related: [{ href: '/tools/gratuity-calculator', label: 'UAE Gratuity Calculator' }],
};

export default function Page() {
  return (
    <CalculatorPage c={c}>
      <LeaveSalaryCalculator />
    </CalculatorPage>
  );
}
