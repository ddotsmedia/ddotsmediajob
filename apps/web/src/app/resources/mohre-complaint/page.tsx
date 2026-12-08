import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { GuideView, type Guide } from '@/components/seo/guide-view';

const g: Guide = {
  path: '/resources/mohre-complaint',
  label: 'MOHRE Complaint',
  h1: 'How to File a MOHRE Labour Complaint in the UAE (2026)',
  intro:
    'If your employer has not paid your salary, gratuity or leave, you can file a labour complaint with MOHRE, the Ministry of Human Resources and Emiratisation. You can file through the MOHRE app, the MOHRE website, a Tawseel centre or the call centre on 80060.',
  updated: '2026-12-08',
  steps: [
    { name: 'Document the problem', text: 'Write down what is owed and when it started. Keep your contract, payslips, bank statements and any messages or emails with your employer.' },
    { name: 'Raise it with your employer', text: 'Tell your employer in writing, for example by email, and give them a reasonable chance to fix it.' },
    { name: 'File the complaint', text: 'If it is not solved, file through the MOHRE app, the MOHRE website, a Tawseel service centre or by calling 80060. Advice is available on the Labour Claims and Advisory call centre, 80084.' },
    { name: 'Attend mediation', text: 'MOHRE usually contacts both sides by phone or video to try to reach a settlement.' },
    { name: 'Escalate if needed', text: 'If mediation fails, MOHRE decides claims up to AED 50,000 and refers larger claims to the Labour Court. Free zone employees go through the free zone authority first.' },
  ],
  sections: [
    {
      h: 'Who can file a MOHRE complaint',
      p: [
        'Employees of mainland private-sector companies can complain to MOHRE. If your employer is in a free zone such as DMCC or JAFZA, start with that free zone’s own mediation department instead.',
        'Common complaints include unpaid or late salary, unpaid gratuity or leave pay, unlawful termination and contract disputes.',
      ],
    },
    {
      h: 'Time limit for a labour claim',
      p: ['Labour claims should be filed within two years of the date the issue arose, so do not wait.'],
    },
    {
      h: 'Watch out for passport retention and scams',
      p: [
        'Employers are not allowed to keep your passport. This is a matter for the police, not the labour court. Never pay anyone who offers to “fast-track” a labour complaint.',
      ],
      links: [
        { href: '/resources/labour-rights', label: 'Labour rights guide' },
        { href: '/tools/job-scam-checker', label: 'Job scam checker' },
        { href: 'https://u.ae/en/information-and-services/jobs/Sector-of-employment/employment-in-the-private-sector/labour-dispute', label: 'Labour disputes — u.ae (official)' },
      ],
    },
  ],
  faq: [
    { q: 'How do I file a complaint against my employer in the UAE?', a: 'Use the MOHRE app or website, visit a Tawseel service centre or call 80060. MOHRE will contact you and your employer to try to settle the dispute.' },
    { q: 'What is the MOHRE complaint number?', a: 'The MOHRE call centre is 80060, and the Labour Claims and Advisory call centre is 80084.' },
    { q: 'How long do I have to file a labour complaint?', a: 'Within two years from when the issue arose.' },
    { q: 'What happens if MOHRE cannot settle my complaint?', a: 'Claims up to AED 50,000 get a binding MOHRE decision. Larger claims are referred to the Labour Court, and you must register the case within 14 days of the referral.' },
    { q: 'Can I file a complaint if I work in a free zone?', a: 'Not with MOHRE first. Free zone employees go through their free zone authority’s mediation department.' },
  ],
  related: [
    { href: '/resources/labour-rights', label: 'Labour rights guide' },
    { href: '/resources/uae-labour-law', label: 'UAE labour law guide' },
    { href: '/tools/gratuity-calculator', label: 'Gratuity calculator' },
    { href: '/resources/unemployment-insurance-uae', label: 'Unemployment insurance' },
  ],
};

export const metadata: Metadata = {
  title: { absolute: 'MOHRE Complaint UAE 2026 — How to File Step by Step' },
  description: g.intro,
  keywords: ['mohre complaint', 'labour complaint uae', 'how to file labour complaint uae', 'mohre complaint number', 'unpaid salary uae'],
  alternates: { canonical: `${SITE.url}${g.path}` },
};

export default function Page() {
  return <GuideView g={g} />;
}
