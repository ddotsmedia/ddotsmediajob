import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { ToolLandingView, type ToolConfig } from '@/components/seo/tool-landing-view';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: { absolute: 'Free AI Job Description Generator UAE | DdotsMediaJobs' },
  description: 'Write a UAE job description in seconds. Describe the role in one line and AI drafts the ad with duties, requirements, salary and benefits. Free to post.',
  alternates: { canonical: `${SITE.url}/tools/job-description-generator` },
};

const config: ToolConfig = {
  canonical: '/tools/job-description-generator',
  h1: 'Free AI Job Description Generator for UAE Employers',
  subtitle: 'Describe the role in one line and get a ready-to-post job ad, free.',
  ctaHref: '/employer/post',
  ctaLabel: 'Generate My Job Ad Free',
  intro: [
    'A clear job description brings in better applicants and fewer unsuitable ones. Our AI drafts the full ad from a single line, such as "Sales executive in Dubai, 5,000 AED, visa provided".',
    'The draft covers a role summary, key duties, requirements and benefits, written for the UAE market. You review and edit everything before it goes live.',
    'Salary is required on every post, which helps candidates trust the listing and apply with confidence. Posting is free and applicants contact you by WhatsApp or email.',
  ],
  how: [
    'Open the post-a-job form.',
    'Type one line describing the role, emirate and salary.',
    'Let AI draft the description, requirements and benefits.',
    'Edit anything you like and add visa or accommodation details.',
    'Publish. Our team reviews the listing before it goes live.',
  ],
  faq: [
    { q: 'Is the job description generator free?', a: 'Yes. Drafting and posting a job on DdotsMediaJobs is free for employers.' },
    { q: 'Can I edit what the AI writes?', a: 'Yes. The AI output is a draft. You can change every field before publishing.' },
    { q: 'Do I have to include a salary?', a: 'Yes. A salary range is required on every job post on this site.' },
    { q: 'Is a login needed?', a: 'You create a free employer account when you publish, so you can manage applicants.' },
  ],
};

export default function Page() {
  return <ToolLandingView config={config} />;
}
