'use client';

import Link from 'next/link';
import { ArrowRight, Users, MessageSquare, Handshake, FileCheck2 } from 'lucide-react';
import { CATEGORIES, categoryBySlug, emirateBySlug } from '@ddots/shared';
import { trpc } from '@/trpc/react';
import { CategoryGlyph, catColor } from '@/components/category-icon';
import { avatarFor } from '@/components/job-card';

/** Round avatar: photo when present, coloured initials otherwise. */
export function MemberAvatar({ name, image, size = 48 }: { name: string; image?: string | null; size?: number }) {
  const a = avatarFor(name);
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${a.color}`} style={{ width: size, height: size, fontSize: size / 2.6 }} aria-hidden="true">
      {a.initials}
    </span>
  );
}

const PERKS = [
  { Icon: Users, title: 'Meet UAE professionals', text: 'Browse members by industry and emirate.' },
  { Icon: FileCheck2, title: 'CV reviews', text: 'Ask peers to look over your CV.' },
  { Icon: Handshake, title: 'Mentoring & referrals', text: 'Find mentors and job referrals.' },
  { Icon: MessageSquare, title: 'Feed & advice', text: 'Share posts and get career advice.' },
];

/** Industry tiles. `onPick` filters in place (members tab); otherwise they link to the network page. */
export function CategoryTiles({ counts, onPick, active }: { counts?: Record<string, number>; onPick?: (slug: string) => void; active?: string }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {CATEGORIES.map((c, i) => {
        const col = catColor(i);
        const n = counts?.[c.slug] ?? 0;
        const cls = `flex items-center gap-3 rounded-xl border bg-white p-3 text-left transition hover:border-teal-500 hover:shadow-sm ${active === c.slug ? 'border-teal-600 ring-2 ring-teal-200' : ''}`;
        const body = (
          <>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${col.bg} ${col.fg}`}><CategoryGlyph slug={c.slug} className="h-5 w-5" /></span>
            <span className="min-w-0"><span className="block truncate text-sm font-semibold text-navy-900">{c.name}</span><span className="block text-xs text-navy-700/60">{n} member{n === 1 ? '' : 's'}</span></span>
          </>
        );
        return onPick
          ? <button key={c.slug} type="button" onClick={() => onPick(active === c.slug ? '' : c.slug)} className={cls}>{body}</button>
          : <Link key={c.slug} href={`/network?category=${c.slug}`} className={cls}>{body}</Link>;
      })}
    </div>
  );
}

/** Public landing for visitors who are logged out: what the network is, industries, a few members, join CTA. */
export function NetworkLanding() {
  const ov = trpc.network.overview.useQuery(undefined, { staleTime: 120_000 });
  const counts = Object.fromEntries((ov.data?.categories ?? []).map((c) => [c.slug, c.members]));
  return (
    <div>
      <section className="bg-gradient-to-br from-navy-900 to-teal-700 text-white">
        <div className="mx-auto max-w-5xl px-4 py-14 text-center">
          <h1 className="font-display text-3xl font-bold sm:text-4xl">The UAE Professional Network</h1>
          <p className="mx-auto mt-3 max-w-2xl text-white/85">Meet professionals in your industry, get your CV reviewed, find a mentor and ask for job referrals. Free for jobseekers.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/register?callbackUrl=/onboarding&network=1" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-teal-50">Join the network <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/login?callbackUrl=/network" className="rounded-lg border border-white/60 px-5 py-2.5 text-sm font-semibold hover:bg-white/10">Log in</Link>
          </div>
          {!!ov.data?.members && <p className="mt-4 text-sm text-white/75">{ov.data.members.toLocaleString('en-AE')} member{ov.data.members === 1 ? '' : 's'} and growing</p>}
        </div>
      </section>
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PERKS.map(({ Icon, title, text }) => (
            <div key={title} className="rounded-xl border bg-white p-4"><Icon className="h-6 w-6 text-teal-600" /><div className="mt-2 font-semibold text-navy-900">{title}</div><div className="text-sm text-navy-700/70">{text}</div></div>
          ))}
        </div>
        <div>
          <h2 className="mb-3 font-display text-xl font-bold text-navy-900">Browse by industry</h2>
          <CategoryTiles counts={counts} />
        </div>
        {!!ov.data?.featured.length && (
          <div>
            <h2 className="mb-3 font-display text-xl font-bold text-navy-900">Recently active members</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ov.data.featured.map((m) => (
                <Link key={m.username} href={`/talent/${m.username}`} className="flex items-center gap-3 rounded-xl border bg-white p-3 hover:border-teal-500">
                  <MemberAvatar name={m.name} image={m.image} />
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-navy-900">{m.name}</div>
                    {m.headline && <div className="truncate text-sm text-navy-700/70">{m.headline}</div>}
                    <div className="truncate text-xs text-navy-700/50">{[m.categorySlug && categoryBySlug(m.categorySlug)?.name, m.emirateSlug && emirateBySlug(m.emirateSlug)?.name].filter(Boolean).join(' · ')}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
