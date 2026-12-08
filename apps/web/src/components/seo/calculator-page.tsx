import Link from 'next/link';
import { SITE } from '@ddots/shared';

export type CalcPage = {
  path: string;
  name: string; // breadcrumb + WebApplication name
  h1: string;
  answer: string; // answer-first summary (AEO)
  sections: { h: string; p: string[] }[];
  faq: { q: string; a: string }[];
  related: { href: string; label: string }[];
};

export const LABOUR_LINKS: { href: string; label: string }[] = [
  { href: '/tools/gratuity-calculator', label: 'UAE Gratuity Calculator' },
  { href: '/tools/leave-salary-calculator', label: 'Leave Salary Calculator' },
  { href: '/tools/overtime-calculator', label: 'Overtime Calculator UAE' },
  { href: '/resources/uae-labour-law', label: 'UAE Labour Law Guide' },
  { href: '/resources/mohre-complaint', label: 'How to File a MOHRE Complaint' },
  { href: '/resources/unemployment-insurance-uae', label: 'UAE Unemployment Insurance' },
];

/** Interactive calculator landing page: WebApplication + FAQPage + Breadcrumb schema, answer-first copy. */
export function CalculatorPage({ c, children }: { c: CalcPage; children: React.ReactNode }) {
  const url = `${SITE.url}${c.path}`;
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE.url },
        { '@type': 'ListItem', position: 2, name: 'Tools', item: `${SITE.url}/resources` },
        { '@type': 'ListItem', position: 3, name: c.name, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: c.name,
      url,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      description: c.answer,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'AED' },
      publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: c.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];
  const related = [...c.related, ...LABOUR_LINKS.filter((l) => l.href !== c.path && !c.related.some((r) => r.href === l.href))];

  return (
    <div className="bg-navy-50/30">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="border-b bg-navy-900 py-10">
        <div className="mx-auto max-w-4xl px-4">
          <nav className="text-xs text-navy-100/60" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-white">Home</Link> / <Link href="/resources" className="hover:text-white">Tools</Link> / <span className="text-navy-100/90">{c.name}</span>
          </nav>
          <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl md:text-4xl">{c.h1}</h1>
          <p className="mt-3 max-w-3xl text-navy-100/80">{c.answer}</p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-8">
        {children}
        <p className="mt-3 text-xs text-navy-700/60">
          For guidance only — not legal advice. Your contract, payslips and any MOHRE ruling take priority.
        </p>

        {c.sections.map((s) => (
          <section key={s.h} className="mt-8">
            <h2 className="font-display text-xl font-bold text-navy-900">{s.h}</h2>
            <div className="mt-2 space-y-2 text-sm leading-relaxed text-navy-700/80">
              {s.p.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </section>
        ))}

        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-navy-900">Frequently asked questions</h2>
          <div className="mt-4 space-y-3">
            {c.faq.map((f) => (
              <details key={f.q} className="rounded-xl border bg-white p-4">
                <summary className="cursor-pointer font-semibold text-navy-900">{f.q}</summary>
                <p className="mt-2 text-sm leading-relaxed text-navy-700/80">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-xl border bg-white p-5">
          <h2 className="font-display text-lg font-bold text-navy-900">Related tools & guides</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {related.map((l) => (
              <li key={l.href}><Link href={l.href} className="text-sm font-medium text-teal-700 hover:underline">{l.label} →</Link></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
