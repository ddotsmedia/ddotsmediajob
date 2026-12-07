import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { GuideView, type Guide } from '@/components/seo/guide-view';

const g: Guide = {
  path: '/resources/how-to-find-a-job-in-uae',
  label: 'How to Find a Job in UAE',
  h1: 'How to Find a Job in the UAE in 2026 — Step-by-Step Guide',
  intro: 'The fastest way to get a job in the UAE is a UAE-style CV, daily applications to fresh vacancies, WhatsApp job groups and job alerts, and being ready to interview quickly. Here is the full process.',
  updated: '2026-12-07',
  steps: [
    { name: 'Pick your target roles and emirates', text: 'Choose two or three job titles you are qualified for and the emirates you can work in. Dubai has the most vacancies, followed by Abu Dhabi and Sharjah.' },
    { name: 'Write a UAE-style CV', text: 'Keep it to 1–2 pages with a professional photo, phone with WhatsApp, nationality, visa status, notice period, languages and driving licence if you have one. Use the job title wording employers use.' },
    { name: 'Check your CV passes ATS filters', text: 'Many employers screen CVs with software. Run your CV through a free ATS checker and add missing keywords from the job ads you target.' },
    { name: 'Apply daily to new vacancies', text: 'Most hiring happens within days of a post going live. Apply to fresh listings every day; on DdotsMediaJobs listings expire after 7 days, so everything you see is recent.' },
    { name: 'Join WhatsApp job groups and set alerts', text: 'Join job groups for your profession and emirate, and set an email job alert so new matching vacancies reach you immediately.' },
    { name: 'Go to walk-in interviews', text: 'Walk-in interviews are common for hospitality, retail, driving, security and healthcare roles. Bring printed CVs, passport copy and certificates.' },
    { name: 'Prepare for the interview and the offer', text: 'Practise common interview questions, know the salary range for your role, and check the offer covers visa, medical insurance, leave and end-of-service benefits.' },
  ],
  sections: [
    {
      h: 'Where UAE employers advertise jobs',
      p: [
        'Private-sector employers post on job portals, LinkedIn, their own career pages and WhatsApp groups. Recruitment agencies licensed by MOHRE also hire for many companies; a licensed agency never charges the candidate a fee.',
        'Government entities recruit through official portals — see the government jobs guide for links.',
      ],
      links: [
        { href: '/jobs', label: 'Browse all jobs in UAE' },
        { href: '/whatsapp-groups', label: 'UAE WhatsApp job groups' },
        { href: '/walk-in-interviews', label: 'Walk-in interviews this week' },
      ],
    },
    {
      h: 'Documents you will need',
      p: [
        'Passport with at least six months validity, passport-size photos, educational and experience certificates, and for many professions attested degree certificates. Healthcare, engineering and teaching roles need a licence or equivalency from the relevant UAE authority.',
      ],
    },
    {
      h: 'Avoid job scams',
      p: [
        'Never pay for a job offer, visa or interview. Be careful with offers that come without an interview, ask for money for "processing", or use free email addresses for well-known companies.',
      ],
      links: [{ href: '/tools/job-scam-checker', label: 'Check a job offer with the scam checker' }],
    },
  ],
  faq: [
    { q: 'How long does it take to find a job in the UAE?', a: 'It depends on the role and your experience. Candidates who apply daily, use WhatsApp groups and attend walk-in interviews often get interviews within a few weeks.' },
    { q: 'Can I find a job in the UAE without experience?', a: 'Yes. Retail, hospitality, sales, customer service, admin and warehouse employers hire freshers and train them on the job.' },
    { q: 'Do I need to be in the UAE to get a job?', a: 'No. Many employers hire from abroad and arrange the employment visa. Being in the UAE on a visit or jobseeker visa helps you attend interviews faster.' },
    { q: 'Is it free to apply for jobs on DdotsMediaJobs?', a: 'Yes. Searching, applying, job alerts and the WhatsApp job groups are free for jobseekers.' },
  ],
  related: [
    { href: '/resources/job-on-visit-visa-uae', label: 'Getting a job on a visit visa' },
    { href: '/resources/government-jobs-uae', label: 'UAE government jobs guide' },
    { href: '/tools/ats-checker', label: 'Free ATS CV checker' },
    { href: '/cv-builder', label: 'Free CV builder' },
    { href: '/interview-prep', label: 'Interview preparation' },
    { href: '/jobs/fresher-jobs-uae', label: 'Fresher jobs in UAE' },
  ],
};

export const metadata: Metadata = {
  title: { absolute: 'How to Find a Job in UAE 2026 — Step-by-Step Guide | DdotsMediaJobs' },
  description: g.intro,
  alternates: { canonical: `${SITE.url}${g.path}` },
};

export default function Page() {
  return <GuideView g={g} />;
}
