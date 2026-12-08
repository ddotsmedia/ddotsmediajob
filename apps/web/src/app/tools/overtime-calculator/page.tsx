import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { CalculatorPage, type CalcPage } from '@/components/seo/calculator-page';
import { OvertimeCalculator } from '@/components/tools/labour-calculators';

export const metadata: Metadata = {
  title: { absolute: 'Overtime Calculator UAE 2026 — Overtime Pay Rates' },
  description: 'Calculate UAE overtime pay: basic hourly wage +25%, +50% between 10pm and 4am, and rest-day work. Free calculator based on UAE Labour Law.',
  keywords: ['overtime calculation uae', 'overtime calculator uae', 'uae overtime rules', 'working hours in uae'],
  alternates: { canonical: `${SITE.url}/tools/overtime-calculator` },
};

const c: CalcPage = {
  path: '/tools/overtime-calculator',
  name: 'Overtime Calculator UAE',
  h1: 'UAE Overtime Calculator — Overtime Pay Rates 2026',
  answer:
    'UAE overtime is paid at your basic hourly wage plus at least 25%, rising to plus 50% for overtime between 10pm and 4am (except for shift workers). Overtime is limited to 2 hours a day, and normal working hours are 8 a day or 48 a week.',
  sections: [
    {
      h: 'How overtime pay is calculated',
      p: [
        'Your basic hourly wage is your monthly basic salary ÷ 30 ÷ 8. Multiply it by 1.25 for normal overtime hours and by 1.5 for hours worked between 10pm and 4am.',
        'If you work on your rest day, your employer must give you a substitute day off or pay the day’s wage plus at least 50% of the basic wage for that day.',
        'Example: a basic salary of AED 4,800 gives AED 20 an hour. Ten hours of normal overtime pays AED 250.',
      ],
    },
    {
      h: 'UAE working hours rules',
      p: [
        'Normal maximum working hours in the private sector are 8 hours a day or 48 hours a week. You cannot work more than 5 consecutive hours without a break, and total hours including overtime must not exceed 144 hours over any three weeks.',
        'Working hours are reduced by 2 hours a day during Ramadan, and the summer midday break bans outdoor work from 12:30pm to 3pm between 15 June and 15 September.',
      ],
    },
  ],
  faq: [
    { q: 'How is overtime calculated in the UAE?', a: 'Basic hourly wage (monthly basic ÷ 30 ÷ 8) plus at least 25% for normal overtime, or plus at least 50% for overtime between 10pm and 4am.' },
    { q: 'What is the maximum overtime in the UAE?', a: 'Two hours a day, and total working hours must not exceed 144 hours in any three-week period.' },
    { q: 'What are normal working hours in the UAE?', a: 'Eight hours a day or 48 hours a week in the private sector, reduced by 2 hours a day during Ramadan.' },
    { q: 'Do I get extra pay for working on my day off?', a: 'Yes. You must get a substitute rest day or be paid the day’s wage plus at least 50% of the basic wage for that day.' },
  ],
  related: [{ href: '/tools/salary-calculator', label: 'UAE Salary Calculator' }],
};

export default function Page() {
  return (
    <CalculatorPage c={c}>
      <OvertimeCalculator />
    </CalculatorPage>
  );
}
