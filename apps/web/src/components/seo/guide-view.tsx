import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { SITE } from '@ddots/shared';

export type Guide = {
  path: string; // e.g. /resources/how-to-find-a-job-in-uae
  label: string; // breadcrumb label
  h1: string;
  intro: string;
  updated: string; // ISO date
  steps?: { name: string; text: string }[]; // rendered as numbered steps + HowTo schema
  sections: { h: string; p: string[]; links?: { href: string; label: string }[] }[];
  faq: { q: string; a: string }[];
  related: { href: string; label: string }[];
};

/** Shared layout for long-form career guides: Article + FAQPage (+ HowTo) schema, answer-first copy. */
export function GuideView({ g }: { g: Guide }) {
  const url = `${SITE.url}${g.path}`;
  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE.url },
        { '@type': 'ListItem', position: 2, name: 'Resources', item: `${SITE.url}/resources` },
        { '@type': 'ListItem', position: 3, name: g.label, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: g.h1,
      description: g.intro,
      dateModified: g.updated,
      mainEntityOfPage: url,
      author: { '@type': 'Organization', name: SITE.name, url: SITE.url },
      publisher: { '@type': 'Organization', name: SITE.name, logo: { '@type': 'ImageObject', url: `${SITE.url}/icon/512` } },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: g.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];
  if (g.steps?.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: g.h1,
      description: g.intro,
      step: g.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text })),
    });
  }

  return (
    <div className="bg-navy-50/30">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="border-b bg-navy-900 py-10">
        <div className="mx-auto max-w-4xl px-4">
          <nav className="text-xs text-navy-100/70">
            <Link href="/" className="hover:underline">Home</Link> › <Link href="/resources" className="hover:underline">Resources</Link> › {g.label}
          </nav>
          <div className="mt-3 flex items-center gap-2 text-teal-300"><BookOpen className="h-5 w-5" /><span className="text-sm font-medium">Career guide</span></div>
          <h1 className="mt-2 font-display text-3xl font-bold text-white md:text-4xl">{g.h1}</h1>
          <p className="mt-3 max-w-2xl text-navy-100/80">{g.intro}</p>
          <p className="mt-2 text-xs text-navy-100/60">Updated {new Date(g.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      <div className="mx-auto grid max-w-4xl gap-8 px-4 py-8 lg:grid-cols-[1fr_220px]">
        <article className="min-w-0 space-y-8 text-[15px] leading-relaxed text-navy-700/90">
          {g.steps?.length ? (
            <section>
              <h2 className="font-display text-xl font-bold text-navy-900">Step by step</h2>
              <ol className="mt-4 space-y-3">
                {g.steps.map((s, i) => (
                  <li key={s.name} className="flex gap-3 rounded-xl border bg-white p-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">{i + 1}</span>
                    <div>
                      <p className="font-semibold text-navy-900">{s.name}</p>
                      <p className="mt-1 text-sm">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {g.sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-display text-xl font-bold text-navy-900">{s.h}</h2>
              {s.p.map((p) => <p key={p.slice(0, 40)} className="mt-3">{p}</p>)}
              {s.links?.length ? (
                <ul className="mt-3 list-disc space-y-1 pl-5">
                  {s.links.map((l) => (
                    <li key={l.href}>
                      {l.href.startsWith('http') ? (
                        <a href={l.href} target="_blank" rel="noopener noreferrer" className="font-medium text-teal-700 hover:underline">{l.label}</a>
                      ) : (
                        <Link href={l.href} className="font-medium text-teal-700 hover:underline">{l.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900">Frequently asked questions</h2>
            <div className="mt-4 divide-y rounded-xl border bg-white">
              {g.faq.map((f) => (
                <details key={f.q} className="px-5 py-4">
                  <summary className="cursor-pointer list-none font-semibold text-navy-900">{f.q}</summary>
                  <p className="mt-2 text-sm">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
          <p className="text-xs text-navy-700/60">General guidance only. Rules and fees change; confirm current requirements on official UAE government websites before you act.</p>
        </article>

        <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <p className="text-sm font-semibold text-navy-900">Related</p>
          <ul className="space-y-2 text-sm">
            {g.related.map((l) => (
              <li key={l.href}><Link href={l.href} className="text-teal-700 hover:underline">{l.label}</Link></li>
            ))}
          </ul>
          <Link href="/jobs" className="mt-4 block rounded-lg bg-teal-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-700">Browse live jobs</Link>
        </aside>
      </div>
    </div>
  );
}
