// ─── Profession hubs + forums ─────────────────────────────
// Each profession gets a hub at /professionals/[slug] with its own forum, live jobs,
// WhatsApp groups and a "getting started in the UAE" guide. Add a profession here to launch it.

export const FORUM_TOPICS = [
  { slug: 'licensing', name: 'Licensing & certification' },
  { slug: 'salary', name: 'Salary & benefits' },
  { slug: 'interviews', name: 'Interviews' },
  { slug: 'visa', name: 'Visa & moving' },
  { slug: 'employers', name: 'Employers' },
  { slug: 'career', name: 'Career growth' },
  { slug: 'freelance', name: 'Freelance & side work' },
] as const;
export type ForumTopic = (typeof FORUM_TOPICS)[number]['slug'];
export const FORUM_TOPIC_SLUGS = FORUM_TOPICS.map((t) => t.slug) as [ForumTopic, ...ForumTopic[]];

export type Profession = {
  slug: string;
  name: string; // plural, e.g. "Nurses"
  singular: string; // e.g. "Nurse"
  categorySlug?: string; // closest job category
  jobQuery: string; // keyword search for live jobs
  groupQuery: string; // WhatsApp group name match
  tagline: string;
  topics: ForumTopic[];
  starter: { h: string; p: string }[]; // "Getting started in the UAE"
  faq: { q: string; a: string }[];
  links: { href: string; label: string }[];
};

export const PROFESSIONS: Profession[] = [
  {
    slug: 'accountants',
    name: 'Accountants',
    singular: 'Accountant',
    categorySlug: 'finance',
    jobQuery: 'accountant',
    groupQuery: 'account',
    tagline: 'Jobs, salary talk and advice for accountants, auditors and finance professionals in the UAE.',
    topics: ['salary', 'interviews', 'licensing', 'career', 'employers', 'visa'],
    starter: [
      { h: 'Qualifications employers ask for', p: 'A degree in accounting or finance is the usual minimum. Professional qualifications such as ACCA, CMA or CPA are widely valued and often required for senior roles.' },
      { h: 'Skills in demand', p: 'UAE VAT and corporate tax knowledge, ERP systems (SAP, Oracle, Tally, Zoho, QuickBooks), Excel and month-end close experience come up in most job ads.' },
      { h: 'Typical roles', p: 'Accounts assistant, accountant, accounts payable/receivable, senior accountant, auditor, finance manager and chief accountant.' },
    ],
    faq: [
      { q: 'Do accountants need a licence to work in the UAE?', a: 'Employed accountants do not usually need a personal licence. Auditing firms and some regulated roles have their own registration requirements, so check the employer’s requirements.' },
      { q: 'Which certification helps most for accounting jobs in the UAE?', a: 'ACCA, CMA and CPA are the most commonly requested. Knowledge of UAE VAT and corporate tax also strengthens an application.' },
      { q: 'Where can I find accountant jobs in Dubai?', a: 'Live accountant vacancies are listed on this page and on the accountant jobs pages for Dubai, Abu Dhabi and Sharjah.' },
    ],
    links: [
      { href: '/jobs/accountant-jobs-dubai', label: 'Accountant jobs in Dubai' },
      { href: '/jobs/accountant-jobs-in-abu-dhabi', label: 'Accountant jobs in Abu Dhabi' },
      { href: '/jobs/accountant-jobs-in-sharjah', label: 'Accountant jobs in Sharjah' },
      { href: '/salary-guide', label: 'UAE salary guide' },
    ],
  },
  {
    slug: 'nurses',
    name: 'Nurses',
    singular: 'Nurse',
    categorySlug: 'healthcare',
    jobQuery: 'nurse',
    groupQuery: 'nurs',
    tagline: 'Licensing help, jobs and peer advice for nurses working or moving to the UAE.',
    topics: ['licensing', 'interviews', 'salary', 'employers', 'visa', 'career'],
    starter: [
      { h: 'You need a UAE health licence', p: 'Nurses must be licensed by the health authority for the emirate they work in: DHA in Dubai, DOH in Abu Dhabi, or MOHAP for the other emirates. Requirements include qualification checks, experience and an assessment.' },
      { h: 'Documents to prepare', p: 'Nursing degree or diploma, home-country registration, experience certificates and a good-standing certificate. Documents usually need verification (primary source verification) as part of licensing.' },
      { h: 'Typical roles', p: 'Staff nurse, ICU / ER / OT nurse, school nurse, home-care nurse, clinic nurse and nurse supervisor.' },
    ],
    faq: [
      { q: 'Which licence do nurses need in the UAE?', a: 'It depends on the emirate: DHA for Dubai, DOH for Abu Dhabi, and MOHAP for Sharjah, Ajman, Ras Al Khaimah, Fujairah and Umm Al Quwain. Check the authority’s official website for current requirements.' },
      { q: 'Can I apply for nurse jobs before getting my licence?', a: 'Yes. Many employers hire candidates with an eligibility letter or who are in the licensing process, and some support the licensing steps.' },
      { q: 'Where can I find nurse jobs in the UAE?', a: 'Live nursing vacancies from hospitals and clinics are listed on this page, and you can set an alert for new nurse jobs.' },
    ],
    links: [
      { href: '/jobs/nurse-jobs-uae', label: 'Nurse jobs in UAE' },
      { href: '/jobs/nurse-jobs-in-dubai', label: 'Nurse jobs in Dubai' },
      { href: '/jobs/nurse-jobs-in-abu-dhabi', label: 'Nurse jobs in Abu Dhabi' },
      { href: '/jobs/nurse-jobs-in-sharjah', label: 'Nurse jobs in Sharjah' },
    ],
  },
  {
    slug: 'pharmacists',
    name: 'Pharmacists',
    singular: 'Pharmacist',
    categorySlug: 'healthcare',
    jobQuery: 'pharmacist',
    groupQuery: 'pharma',
    tagline: 'Licensing, jobs and career advice for pharmacists and pharmacy assistants in the UAE.',
    topics: ['licensing', 'interviews', 'salary', 'employers', 'career', 'visa'],
    starter: [
      { h: 'You need a UAE health licence', p: 'Pharmacists are licensed by DHA (Dubai), DOH (Abu Dhabi) or MOHAP (other emirates). Expect qualification and experience checks and a licensing exam.' },
      { h: 'Where pharmacists work', p: 'Retail pharmacy chains, hospital and clinic pharmacies, pharmaceutical companies (medical representative, regulatory affairs) and distributors.' },
      { h: 'Skills that stand out', p: 'Customer counselling, inventory and pharmacy software, Arabic or other community languages, and experience with insurance claims.' },
    ],
    faq: [
      { q: 'Do pharmacists need a licence in the UAE?', a: 'Yes. Pharmacists need a licence from the health authority for their emirate: DHA, DOH or MOHAP. Check the official website for current requirements.' },
      { q: 'What jobs can pharmacists do besides retail?', a: 'Hospital pharmacy, medical representative, regulatory affairs, quality and pharmaceutical sales roles are common alternatives.' },
      { q: 'Where can I find pharmacist jobs in the UAE?', a: 'Live pharmacist vacancies are listed on this page, and you can set an alert for new pharmacist jobs.' },
    ],
    links: [
      { href: '/jobs/pharmacist-jobs-uae', label: 'Pharmacist jobs in UAE' },
      { href: '/jobs/healthcare-jobs-in-dubai', label: 'Healthcare jobs in Dubai' },
      { href: '/salary-guide', label: 'UAE salary guide' },
    ],
  },
  {
    slug: 'graphic-designers',
    name: 'Graphic Designers',
    singular: 'Graphic Designer',
    jobQuery: 'graphic designer',
    groupQuery: 'design',
    tagline: 'Jobs, portfolio feedback and freelance advice for graphic designers in the UAE.',
    topics: ['interviews', 'salary', 'freelance', 'career', 'employers', 'visa'],
    starter: [
      { h: 'Your portfolio matters most', p: 'UAE employers hire designers mainly on portfolio. Show 8–12 strong pieces, including social media, branding and print work, and bilingual (English/Arabic) layouts if you have them.' },
      { h: 'Tools employers ask for', p: 'Adobe Photoshop, Illustrator and InDesign are standard; Figma, After Effects, Premiere Pro and Canva come up often for social media and agency roles.' },
      { h: 'Freelancing legally', p: 'To freelance in the UAE you need the right permit or licence, for example a free zone freelance permit, or permission from your employer if you are on an employment visa.' },
    ],
    faq: [
      { q: 'What do UAE employers look for in a graphic designer?', a: 'A strong portfolio, Adobe Creative Suite skills, social media design experience and, for many roles, motion graphics or Arabic typography.' },
      { q: 'Can I freelance as a graphic designer in the UAE?', a: 'Yes, with a freelance permit or licence (for example from a free zone) or with your employer’s permission if you are employed.' },
      { q: 'Where can I find graphic designer jobs in Dubai?', a: 'Live design vacancies from agencies and companies are listed on this page, and you can set an alert for new ones.' },
    ],
    links: [
      { href: '/jobs/graphic-designer-jobs-dubai', label: 'Graphic designer jobs in Dubai' },
      { href: '/jobs/remote', label: 'Remote jobs UAE' },
      { href: '/jobs/part-time-jobs-dubai', label: 'Part-time jobs in Dubai' },
    ],
  },
  {
    slug: 'digital-marketing',
    name: 'Digital Marketers',
    singular: 'Digital Marketer',
    categorySlug: 'sales',
    jobQuery: 'digital marketing',
    groupQuery: 'market',
    tagline: 'Jobs, salary insight and career advice for SEO, social media, performance and content marketers.',
    topics: ['interviews', 'salary', 'career', 'freelance', 'employers', 'visa'],
    starter: [
      { h: 'Skills in demand', p: 'Performance marketing (Google and Meta ads), SEO, social media management, content and email marketing, plus analytics with GA4 and Looker Studio.' },
      { h: 'Show results, not just tools', p: 'Employers want numbers: leads, ROAS, traffic growth or follower growth from campaigns you ran. A short case-study portfolio helps a lot.' },
      { h: 'Certifications that help', p: 'Google Ads and Analytics, Meta Blueprint and HubSpot certifications are free or low-cost and commonly listed in UAE job ads.' },
    ],
    faq: [
      { q: 'Which digital marketing skills are in demand in the UAE?', a: 'Paid ads (Google and Meta), SEO, social media, content and analytics are the most requested, with Arabic content skills a plus.' },
      { q: 'Do I need certifications for digital marketing jobs?', a: 'They are not mandatory, but Google, Meta and HubSpot certifications strengthen an application, especially for juniors.' },
      { q: 'Where can I find digital marketing jobs in Dubai?', a: 'Live digital marketing vacancies are listed on this page, and you can set an alert for new ones.' },
    ],
    links: [
      { href: '/jobs/digital-marketing-jobs-dubai', label: 'Digital marketing jobs in Dubai' },
      { href: '/jobs/sales-jobs-uae', label: 'Sales jobs UAE' },
      { href: '/jobs/remote', label: 'Remote jobs UAE' },
    ],
  },
];

export const PROFESSION_SLUGS = PROFESSIONS.map((p) => p.slug);
export const professionBySlug = (slug: string | null | undefined) => PROFESSIONS.find((p) => p.slug === slug);
export const forumTopicName = (slug: string | null | undefined) => FORUM_TOPICS.find((t) => t.slug === slug)?.name;
