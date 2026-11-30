import type { Metadata } from 'next';
import { PostJobForm } from './post-job-form';

export const metadata: Metadata = { title: 'Post a Job', robots: { index: false } };

export default function PostJobPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-bold text-navy-900">Post a Job</h1>
      <p className="text-navy-700/60">Describe the role in plain English and let AI draft it — then review and publish.</p>
      <ul className="mt-4 grid gap-2 text-sm text-navy-800 sm:grid-cols-3">
        {['Free to post — no card needed', 'AI drafts the ad from one line', 'Candidates contact you on WhatsApp or email'].map((t) => (
          <li key={t} className="rounded-lg border bg-white px-3 py-2">✓ {t}</li>
        ))}
      </ul>
      <PostJobForm />
    </div>
  );
}
