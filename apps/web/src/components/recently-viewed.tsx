'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { History, X } from 'lucide-react';

export type RecentJob = { slug: string; title: string; company?: string; emirate?: string; at: number };
const KEY = 'ddots-recent-jobs';
const MAX = 8;

/** Remember a viewed job in this browser (newest first, max 8). Safe when storage is blocked. */
export function rememberJob(j: Omit<RecentJob, 'at'>) {
  try {
    const list: RecentJob[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    const next = [{ ...j, at: Date.now() }, ...list.filter((x) => x.slug !== j.slug)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
}

/** "Recently viewed jobs" strip — renders nothing until the visitor has viewed a job. */
export function RecentlyViewed({ className = '' }: { className?: string }) {
  const [items, setItems] = useState<RecentJob[]>([]);
  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem(KEY) || '[]'));
    } catch {
      /* ignore */
    }
  }, []);
  if (!items.length) return null;
  const clear = () => {
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    setItems([]);
  };
  return (
    <section className={className} aria-label="Recently viewed jobs">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900"><History className="h-5 w-5 text-teal-600" /> Recently viewed</h2>
        <button type="button" onClick={clear} className="flex items-center gap-1 text-xs text-navy-700/60 hover:text-navy-900"><X className="h-3.5 w-3.5" /> Clear</button>
      </div>
      <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
        {items.map((j) => (
          <Link key={j.slug} href={`/jobs/${j.slug}`} className="w-60 shrink-0 rounded-xl border bg-white p-3 transition hover:border-teal-500">
            <p className="line-clamp-2 text-sm font-semibold text-navy-900">{j.title}</p>
            <p className="mt-1 truncate text-xs text-navy-700/60">{[j.company, j.emirate].filter(Boolean).join(' · ')}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
