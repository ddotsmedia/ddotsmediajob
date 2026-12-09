import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Circle, ArrowRight, Info } from 'lucide-react';
import type { AttentionItem, ChecklistItem } from '@ddots/shared';

const SEV: Record<AttentionItem['severity'], string> = {
  high: 'border-red-200 bg-red-50 text-red-700',
  medium: 'border-amber-200 bg-amber-50 text-amber-700',
  low: 'border-navy-100 bg-navy-50 text-navy-700',
};

/** "Needs your attention" list + getting-started checklist for the employer dashboard. */
export function AttentionPanel({ items, checklist }: { items: AttentionItem[]; checklist: ChecklistItem[] }) {
  const done = checklist.filter((c) => c.done).length;
  const allDone = done === checklist.length;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="rounded-2xl border bg-white p-5 lg:col-span-2" aria-labelledby="attention-h">
        <h2 id="attention-h" className="mb-3 font-display text-lg font-bold text-navy-900">Needs your attention</h2>
        {items.length === 0 ? (
          <p className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            <CheckCircle2 className="h-4 w-4" /> You&apos;re all caught up. Nothing needs action right now.
          </p>
        ) : (
          <ul className="space-y-2">
            {items.slice(0, 6).map((i) => (
              <li key={i.id}>
                <Link href={i.href} className={`flex items-start justify-between gap-3 rounded-lg border p-3 transition hover:shadow-sm ${SEV[i.severity]}`}>
                  <span className="flex gap-2">
                    {i.severity === 'high' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <Info className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span>
                      <span className="block text-sm font-semibold">{i.title}</span>
                      <span className="block text-xs opacity-80">{i.detail}</span>
                    </span>
                  </span>
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!allDone && (
        <section className="rounded-2xl border bg-white p-5" aria-labelledby="setup-h">
          <h2 id="setup-h" className="font-display text-lg font-bold text-navy-900">Get set up</h2>
          <p className="mb-3 text-xs text-navy-700/60">{done} of {checklist.length} done</p>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-navy-100">
            <div className="h-full bg-teal-500" style={{ width: `${(done / checklist.length) * 100}%` }} />
          </div>
          <ul className="space-y-1.5">
            {checklist.map((c) => (
              <li key={c.id}>
                <Link href={c.href} className={`flex items-center gap-2 text-sm ${c.done ? 'text-navy-700/50 line-through' : 'text-navy-900 hover:text-teal-700'}`}>
                  {c.done ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <Circle className="h-4 w-4 text-navy-300" />}
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
