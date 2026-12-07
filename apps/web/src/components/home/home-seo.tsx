import Link from 'next/link';

/** Popular-search links (internal linking for high-volume UAE job keywords). */
const POPULAR_SEARCHES: { href: string; label: string }[] = [
  { href: '/jobs-in/dubai', label: 'Jobs in Dubai' },
  { href: '/jobs-in/abu-dhabi', label: 'Jobs in Abu Dhabi' },
  { href: '/jobs-in/sharjah', label: 'Jobs in Sharjah' },
  { href: '/jobs-in/ajman', label: 'Jobs in Ajman' },
  { href: '/jobs-in/ras-al-khaimah', label: 'Jobs in Ras Al Khaimah' },
  { href: '/jobs-in/fujairah', label: 'Jobs in Fujairah' },
  { href: '/jobs/urgent-job-vacancies-dubai', label: 'Urgent Job Vacancies Dubai' },
  { href: '/jobs/walk-in-interview-dubai', label: 'Walk-in Interviews Dubai' },
  { href: '/jobs/part-time-jobs-dubai', label: 'Part Time Jobs Dubai' },
  { href: '/jobs/part-time-jobs-abu-dhabi', label: 'Part Time Jobs Abu Dhabi' },
  { href: '/jobs/fresher-jobs-dubai', label: 'Jobs in Dubai for Freshers' },
  { href: '/jobs/fresher-jobs-uae', label: 'Fresher Jobs UAE' },
  { href: '/jobs/visa-provided', label: 'Visa Provided Jobs' },
  { href: '/jobs/remote', label: 'Remote Jobs UAE' },
  { href: '/jobs/driver-jobs-in-dubai', label: 'Driver Jobs Dubai' },
  { href: '/jobs/driver-jobs-in-abu-dhabi', label: 'Driver Jobs Abu Dhabi' },
  { href: '/jobs/driver-jobs-in-uae', label: 'Driver Jobs UAE' },
  { href: '/jobs/accountant-jobs-in-dubai', label: 'Accountant Jobs Dubai' },
  { href: '/jobs/nurse-jobs-uae', label: 'Nurse Jobs UAE' },
  { href: '/jobs/teacher-jobs-dubai', label: 'Teaching Jobs Dubai' },
  { href: '/jobs/security-guard-jobs-uae', label: 'Security Guard Jobs' },
  { href: '/jobs/office-boy-jobs-dubai', label: 'Office Boy Jobs Dubai' },
  { href: '/jobs/medical-coding-jobs-uae', label: 'Medical Coding Jobs UAE' },
  { href: '/jobs/sales-jobs-uae', label: 'Sales Jobs UAE' },
];

/** Answer-first FAQ for common "how to get a job in UAE" questions (AEO). Rendered visibly + as FAQPage. */
export const HOME_FAQ: { q: string; a: string }[] = [
  {
    q: 'How do I find a job in the UAE?',
    a: 'Search live vacancies on DdotsMediaJobs by role and emirate, create a free profile with an ATS-friendly CV, set a job alert, and join our free WhatsApp job groups. Most employers on the site accept applications online or directly on WhatsApp.',
  },
  {
    q: 'Is DdotsMediaJobs free for jobseekers?',
    a: 'Yes. Searching and applying for jobs, job alerts, the CV builder and the WhatsApp job groups are all free. Genuine UAE employers never ask candidates to pay for a job.',
  },
  {
    q: 'Can I get a job in the UAE on a visit visa?',
    a: 'Yes. Many employers in Dubai, Abu Dhabi and Sharjah interview candidates who are on a visit visa and then apply for the employment visa after selection. Your employer must arrange the work permit before you start working.',
  },
  {
    q: 'Which jobs are in demand in the UAE in 2026?',
    a: 'Drivers, nurses and healthcare staff, accountants, sales executives, engineers, IT professionals, hospitality staff, security guards and technicians are among the most frequently posted roles on DdotsMediaJobs.',
  },
  {
    q: 'Can freshers get jobs in Dubai without experience?',
    a: 'Yes. Retail, sales, hospitality, customer service, admin and warehouse employers regularly hire freshers. Use the fresher jobs pages to see entry-level vacancies that welcome candidates with no experience.',
  },
  {
    q: 'How long do job listings stay open?',
    a: 'Listings on DdotsMediaJobs expire automatically 7 days after posting, so every vacancy you see is recent. Apply early and set an alert to be notified of new jobs.',
  },
  {
    q: 'How do employers post a job?',
    a: 'Employers can post a job for free from the Post a Job page. Listings are reviewed, published on the site and shared with WhatsApp job groups of 120,000+ members across the UAE.',
  },
];

export function HomeSeo() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <h2 className="font-display text-2xl font-bold text-navy-900 md:text-3xl">Popular Job Searches in the UAE</h2>
      <div className="mt-1.5 h-1 w-12 rounded-full bg-teal-500" />
      <ul className="mt-6 flex flex-wrap gap-2">
        {POPULAR_SEARCHES.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-block rounded-full border border-[#E5EEF0] bg-white px-3 py-1.5 text-sm text-navy-700 hover:border-teal-500 hover:text-teal-700">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 font-display text-2xl font-bold text-navy-900 md:text-3xl">UAE Jobs — Frequently Asked Questions</h2>
      <div className="mt-1.5 h-1 w-12 rounded-full bg-teal-500" />
      <div className="mt-6 divide-y divide-[#E5EEF0] rounded-xl border border-[#E5EEF0] bg-white">
        {HOME_FAQ.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="cursor-pointer list-none font-semibold text-navy-900 marker:hidden">{f.q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/80">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
