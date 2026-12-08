import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, Calculator, FileText, Scale, Plane, Landmark, Search, ShieldCheck, Mic, MapPin, Wallet, Briefcase } from 'lucide-react';
import { SITE } from '@ddots/shared';

export const metadata: Metadata = {
  title: { absolute: 'UAE Career Resources — Guides, Tools & Calculators' },
  description: 'Free UAE career resources: how to find a job in UAE, visit visa and government job guides, CV builder, ATS checker, salary and gratuity calculators, labour rights and visa guides.',
  alternates: { canonical: `${SITE.url}/resources` },
};

type Item = { href: string; title: string; desc: string; icon: typeof BookOpen };

const GUIDES: Item[] = [
  { href: '/resources/how-to-find-a-job-in-uae', title: 'How to Find a Job in UAE', desc: 'Step-by-step plan from CV to offer.', icon: Search },
  { href: '/resources/job-on-visit-visa-uae', title: 'Getting a Job on a Visit Visa', desc: 'Visit vs jobseeker visa, and when you can start work.', icon: Plane },
  { href: '/resources/government-jobs-uae', title: 'UAE Government Jobs', desc: 'Official portals and how to apply.', icon: Landmark },
  { href: '/visa-guide', title: 'UAE Visa Guide 2026', desc: 'Work, jobseeker, Golden and Green visas explained.', icon: FileText },
  { href: '/resources/labour-rights', title: 'Labour Rights Guide', desc: 'Unpaid salary, termination, gratuity — what to do.', icon: Scale },
  { href: '/resources/medical-licence-uae', title: 'Medical Licences: DHA, DOH, MOHAP', desc: 'How health professionals get licensed, from official sources.', icon: ShieldCheck },
  { href: '/resources/uae-labour-law', title: 'UAE Labour Law 2026', desc: 'Hours, probation, leave, overtime and gratuity.', icon: Scale },
  { href: '/resources/mohre-complaint', title: 'File a MOHRE Complaint', desc: 'Step-by-step guide for unpaid salary and gratuity.', icon: Scale },
  { href: '/resources/unemployment-insurance-uae', title: 'Unemployment Insurance (ILOE)', desc: 'Cost, eligibility and how to claim.', icon: ShieldCheck },
  { href: '/resources/relocation-advisor', title: 'Relocation Advisor', desc: 'Plan your move to the UAE.', icon: MapPin },
  { href: '/nafis-guide', title: 'Nafis & Emiratisation', desc: 'For UAE nationals and employers.', icon: Briefcase },
];

const TOOLS: Item[] = [
  { href: '/cv-builder', title: 'CV Builder', desc: 'Build a UAE-style CV in minutes.', icon: FileText },
  { href: '/tools/ats-checker', title: 'ATS CV Checker', desc: 'See if your CV passes screening software.', icon: ShieldCheck },
  { href: '/tools/salary-calculator', title: 'Salary Calculator', desc: 'Compare salary packages.', icon: Wallet },
  { href: '/tools/gratuity-calculator', title: 'Gratuity Calculator', desc: 'Estimate your end-of-service benefits.', icon: Wallet },
  { href: '/tools/leave-salary-calculator', title: 'Leave Salary Calculator', desc: 'Annual leave days and pay.', icon: Wallet },
  { href: '/tools/overtime-calculator', title: 'Overtime Calculator', desc: 'Overtime pay at 25% and 50% rates.', icon: Wallet },
  { href: '/wps-calculator', title: 'WPS & Gratuity Calculator', desc: 'Estimate end-of-service gratuity.', icon: Calculator },
  { href: '/salary-guide', title: 'Salary Guide', desc: 'Typical pay by role and emirate.', icon: Wallet },
  { href: '/interview-prep', title: 'Interview Preparation', desc: 'Practise common UAE interview questions.', icon: Mic },
  { href: '/tools/job-scam-checker', title: 'Job Scam Checker', desc: 'Check an offer before you reply.', icon: ShieldCheck },
];

function Grid({ items }: { items: Item[] }) {
  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ href, title, desc, icon: Icon }) => (
        <Link key={href} href={href} className="group flex gap-3 rounded-xl border bg-white p-4 transition hover:border-teal-500 hover:shadow-sm">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700"><Icon className="h-5 w-5" /></span>
          <span>
            <span className="block font-semibold text-navy-900 group-hover:text-teal-700">{title}</span>
            <span className="mt-0.5 block text-sm text-navy-700/70">{desc}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export default function ResourcesPage() {
  return (
    <div className="bg-navy-50/30">
      <div className="border-b bg-navy-900 py-10">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex items-center gap-2 text-teal-300"><BookOpen className="h-5 w-5" /><span className="text-sm font-medium">Resources</span></div>
          <h1 className="mt-2 font-display text-3xl font-bold text-white md:text-4xl">UAE Career Resources</h1>
          <p className="mt-2 max-w-2xl text-navy-100/80">Free guides and tools to help you find a job in the UAE, understand your visa and rights, and negotiate a better offer.</p>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="font-display text-2xl font-bold text-navy-900">Guides</h2>
        <Grid items={GUIDES} />
        <h2 className="mt-12 font-display text-2xl font-bold text-navy-900">Free tools</h2>
        <Grid items={TOOLS} />
      </div>
    </div>
  );
}
