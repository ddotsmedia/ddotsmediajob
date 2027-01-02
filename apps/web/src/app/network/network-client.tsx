'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { CATEGORIES, EMIRATES, NETWORK_AVAILABLE_FOR, emirateBySlug, categoryBySlug, type NetworkAvailableFor } from '@ddots/shared';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/primitives';
import { FeedTab } from './feed-tab';
import { CategoryTiles, MemberAvatar, NetworkLanding } from '@/components/network-showcase';

type Tab = 'feed' | 'members' | 'connections' | 'saved';
const AVAIL_KEYS = Object.keys(NETWORK_AVAILABLE_FOR) as NetworkAvailableFor[];

export function NetworkClient() {
  const { status } = useSession();
  const enabled = trpc.network.enabled.useQuery();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState(() => {
    const c = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('category') ?? '';
    return CATEGORIES.some((x) => x.slug === c) ? c : '';
  });
  const [emirate, setEmirate] = useState('');
  const [avail, setAvail] = useState<NetworkAvailableFor[]>([]);
  const [openToWork, setOpenToWork] = useState(false);
  const [hiring, setHiring] = useState(false);
  const [page, setPage] = useState(1);
  const signedIn = status === 'authenticated' && enabled.data === true;
  const [tab, setTab] = useState<Tab>(() => {
    const t = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('tab');
    return t === 'connections' || t === 'requests' || t === 'saved' || t === 'members' ? (t === 'requests' ? 'connections' : t) : typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('category') ? 'members' : 'feed';
  });
  const utils = trpc.useUtils();
  const refresh = () => { void utils.network.members.invalidate(); void utils.network.myConnections.invalidate(); void utils.network.mySaved.invalidate(); };
  const onErr = (e: { message: string }) => toast.error(e.message);
  const connect = trpc.network.connect.useMutation({ onSuccess: (r) => { toast.success(r.status === 'connected' ? 'Connected' : 'Request sent'); refresh(); }, onError: onErr });
  const removeConn = trpc.network.removeConnection.useMutation({ onSuccess: refresh, onError: onErr });
  const respond = trpc.network.respond.useMutation({ onSuccess: refresh, onError: onErr });
  const save = trpc.network.save.useMutation({ onSuccess: refresh, onError: onErr });
  const [reporting, setReporting] = useState<string | null>(null);
  const [reason, setReason] = useState<'spam' | 'fake' | 'harassment' | 'scam' | 'other'>('spam');
  const block = trpc.network.block.useMutation({ onSuccess: () => { toast.success('Member blocked'); refresh(); void utils.network.myBlocks.invalidate(); }, onError: onErr });
  const unblock = trpc.network.unblock.useMutation({ onSuccess: () => { refresh(); void utils.network.myBlocks.invalidate(); }, onError: onErr });
  const report = trpc.network.report.useMutation({ onSuccess: () => { toast.success('Report sent. Thank you.'); setReporting(null); }, onError: onErr });
  const myBlocks = trpc.network.myBlocks.useQuery(undefined, { enabled: signedIn && tab === 'connections' });
  const myConns = trpc.network.myConnections.useQuery(undefined, { enabled: signedIn });
  const mySaved = trpc.network.mySaved.useQuery(undefined, { enabled: signedIn && tab === 'saved' });

  const overview = trpc.network.overview.useQuery(undefined, { enabled: signedIn, staleTime: 120_000 });
  const stats = trpc.network.stats.useQuery(undefined, { enabled: signedIn });
  const list = trpc.network.members.useQuery(
    { q: q || undefined, category: category || undefined, emirate: emirate || undefined, availableFor: avail.length ? avail : undefined, openToWork: openToWork || undefined, hiring: hiring || undefined, page },
    { enabled: signedIn },
  );

  if (enabled.isLoading || status === 'loading') return <div className="mx-auto max-w-5xl px-4 py-20 text-center text-sm text-navy-700/60">Loading…</div>;
  if (!enabled.data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-navy-900">Professional Network</h1>
        <p className="mt-2 text-navy-700/70">The member network is not open yet.</p>
      </div>
    );
  }
  if (status !== 'authenticated') return <NetworkLanding />;

  const reset = () => setPage(1);
  const toggleAvail = (k: NetworkAvailableFor) => { setAvail((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k])); reset(); };
  const total = list.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / (list.data?.pageSize ?? 12)));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold text-navy-900">Professional Network</h1>
      <p className="mt-1 text-navy-700/70">Meet professionals in the UAE. Ask for a CV review, mentoring, advice or a referral.</p>

      <div className="mt-5 grid grid-cols-3 gap-3 text-center">
        {[['members', stats.data?.members], ['hiring', stats.data?.hiring], ['open to work', stats.data?.openToWork]].map(([l, n]) => (
          <div key={l as string} className="rounded-xl bg-teal-50 p-4"><div className="text-2xl font-bold text-navy-900">{n ?? '—'}</div><div className="text-sm text-navy-700/70">{l}</div></div>
        ))}
      </div>

      <MySettings />

      <div className="mt-6 flex gap-2 border-b text-sm">
        {([['feed', 'Feed'], ['members', 'Members'], ['connections', `My connections${myConns.data?.requests.length ? ` (${myConns.data.requests.length} new)` : ''}`], ['saved', 'Saved']] as [Tab, string][]).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 font-medium ${tab === k ? 'border-teal-600 text-navy-900' : 'border-transparent text-navy-700/60 hover:text-navy-900'}`}>{l}</button>
        ))}
      </div>

      {tab === 'connections' && (
        <div className="mt-6 space-y-6">
          {myConns.isLoading && <div className="text-sm text-navy-700/60">Loading…</div>}
          {!!myConns.data?.requests.length && (
            <div>
              <h2 className="mb-2 font-semibold text-navy-900">Requests for you</h2>
              {myConns.data.requests.map((r) => (
                <div key={r.id} className="mb-2 flex items-center justify-between gap-3 rounded-xl border bg-white p-3">
                  <div><Link href={`/talent/${r.username}`} className="font-semibold text-navy-900 hover:underline">{r.name}</Link>{r.headline && <div className="text-sm text-navy-700/70">{r.headline}</div>}</div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => respond.mutate({ id: r.id, accept: true })}>Accept</Button>
                    <Button size="sm" variant="outline" onClick={() => respond.mutate({ id: r.id, accept: false })}>Decline</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div>
            <h2 className="mb-2 font-semibold text-navy-900">Connections</h2>
            {myConns.data && !myConns.data.connections.length && <div className="rounded-lg border bg-white p-6 text-center text-sm text-navy-700/70">No connections yet. Find people in the Members tab and send a request.</div>}
            {myConns.data?.connections.map((c) => (
              <div key={c.username} className="mb-2 flex items-center justify-between gap-3 rounded-xl border bg-white p-3">
                <div><Link href={`/talent/${c.username}`} className="font-semibold text-navy-900 hover:underline">{c.name}</Link>{c.headline && <div className="text-sm text-navy-700/70">{c.headline}</div>}</div>
                <Button size="sm" variant="outline" onClick={() => removeConn.mutate({ username: c.username })}>Remove</Button>
              </div>
            ))}
          </div>
          {!!myBlocks.data?.length && (
            <div>
              <h2 className="mb-2 font-semibold text-navy-900">Blocked members</h2>
              {myBlocks.data.map((c) => (
                <div key={c.username} className="mb-2 flex items-center justify-between gap-3 rounded-xl border bg-white p-3">
                  <div className="font-semibold text-navy-900">{c.name}</div>
                  <Button size="sm" variant="outline" onClick={() => unblock.mutate({ username: c.username })}>Unblock</Button>
                </div>
              ))}
            </div>
          )}
          {!!myConns.data?.sent.length && (
            <div>
              <h2 className="mb-2 font-semibold text-navy-900">Waiting for a reply</h2>
              {myConns.data.sent.map((c) => (
                <div key={c.username} className="mb-2 flex items-center justify-between gap-3 rounded-xl border bg-white p-3">
                  <div className="font-semibold text-navy-900">{c.name}</div>
                  <Button size="sm" variant="outline" onClick={() => removeConn.mutate({ username: c.username })}>Cancel request</Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'feed' && <FeedTab />}

      {tab === 'saved' && (
        <div className="mt-6">
          {mySaved.data && !mySaved.data.length && <div className="rounded-lg border bg-white p-6 text-center text-sm text-navy-700/70">No saved members yet. Use Save on a member card.</div>}
          {mySaved.data?.map((c) => (
            <div key={c.username} className="mb-2 flex items-center justify-between gap-3 rounded-xl border bg-white p-3">
              <div><Link href={`/talent/${c.username}`} className="font-semibold text-navy-900 hover:underline">{c.name}</Link>{c.headline && <div className="text-sm text-navy-700/70">{c.headline}</div>}</div>
              <Button size="sm" variant="outline" onClick={() => save.mutate({ username: c.username, saved: false })}>Unsave</Button>
            </div>
          ))}
        </div>
      )}

      {tab === 'members' && (

      <div className="mt-6 grid gap-6 md:grid-cols-[240px_1fr]">
        <div className="md:col-span-2"><CategoryTiles counts={Object.fromEntries((overview.data?.categories ?? []).map((c) => [c.slug, c.members]))} active={category} onPick={(slug) => { setCategory(slug); reset(); }} /></div>
        <aside className="space-y-4 text-sm">
          <Input placeholder="Search by name, skill or job title" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} />
          <div>
            <div className="mb-2 font-semibold text-navy-900">Available for</div>
            {AVAIL_KEYS.map((k) => (
              <label key={k} className="flex items-center gap-2 py-0.5"><input type="checkbox" checked={avail.includes(k)} onChange={() => toggleAvail(k)} />{NETWORK_AVAILABLE_FOR[k]}</label>
            ))}
          </div>
          <Select value={category} onChange={(e) => { setCategory(e.target.value); reset(); }}>
            <option value="">All industries</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </Select>
          <Select value={emirate} onChange={(e) => { setEmirate(e.target.value); reset(); }}>
            <option value="">All emirates</option>
            {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </Select>
          <label className="flex items-center gap-2"><input type="checkbox" checked={openToWork} onChange={(e) => { setOpenToWork(e.target.checked); reset(); }} />Open to work</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={hiring} onChange={(e) => { setHiring(e.target.checked); reset(); }} />Hiring</label>
        </aside>

        <section>
          <div className="mb-3 text-sm text-navy-700/70">{list.isLoading ? 'Loading…' : `${total} member${total === 1 ? '' : 's'}`}</div>
          {list.isError && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">Could not load members. Please try again.</div>}
          {list.data && total === 0 && <div className="rounded-lg border bg-white p-6 text-center text-sm text-navy-700/70">No members match yet. Members appear here once they join the network from this page.</div>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.data?.members.map((m) => (
              <div key={m.username} className="rounded-xl border bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3"><MemberAvatar name={m.name} image={m.image} /><div className="text-base font-semibold text-navy-900">{m.name}</div></div>
                  <div className="flex shrink-0 gap-1">
                    {m.openToWork && <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">Open to work</span>}
                    {m.isHiring && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">Hiring</span>}
                  </div>
                </div>
                {m.headline && <div className="mt-1 text-sm text-navy-700">{m.headline}</div>}
                <div className="mt-1 text-xs text-navy-700/60">
                  {[m.emirateSlug && emirateBySlug(m.emirateSlug)?.name, m.categorySlug && categoryBySlug(m.categorySlug)?.name, m.yearsExperience ? `${m.yearsExperience}+ yrs` : null].filter(Boolean).join(' · ')}
                </div>
                {m.skills.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{m.skills.map((s) => <span key={s} className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">{s}</span>)}</div>}
                {m.availableFor.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{m.availableFor.map((k) => <span key={k} className="rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-800">{NETWORK_AVAILABLE_FOR[k as NetworkAvailableFor] ?? k}</span>)}</div>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline"><Link href={`/talent/${m.username}`}>View profile</Link></Button>
                  {m.relation === 'none' && <Button size="sm" disabled={connect.isPending} onClick={() => connect.mutate({ username: m.username })}>Connect</Button>}
                  {m.relation === 'pending_in' && <Button size="sm" onClick={() => connect.mutate({ username: m.username })}>Accept</Button>}
                  {m.relation === 'pending_out' && <Button size="sm" variant="outline" onClick={() => removeConn.mutate({ username: m.username })}>Requested · Cancel</Button>}
                  {m.relation === 'connected' && <span className="self-center text-xs font-medium text-teal-700">Connected</span>}
                  {m.relation !== 'self' && <Button size="sm" variant="ghost" onClick={() => save.mutate({ username: m.username, saved: !m.saved })}>{m.saved ? 'Saved' : 'Save'}</Button>}
                  {m.relation !== 'self' && <Button size="sm" variant="ghost" onClick={() => setReporting(reporting === m.username ? null : m.username)}>Report</Button>}
                  {m.relation !== 'self' && <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Block ${m.name}? You will not see each other in the network.`)) block.mutate({ username: m.username }); }}>Block</Button>}
                </div>
                {reporting === m.username && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-gray-50 p-2 text-xs">
                    <Select value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
                      <option value="spam">Spam</option><option value="fake">Fake profile</option><option value="harassment">Harassment</option><option value="scam">Scam</option><option value="other">Other</option>
                    </Select>
                    <Button size="sm" disabled={report.isPending} onClick={() => report.mutate({ username: m.username, reason })}>Send report</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {pages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-3 text-sm">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <span>Page {page} of {pages}</span>
              <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          )}
        </section>
      </div>
      )}
    </div>
  );
}

function MySettings() {
  const utils = trpc.useUtils();
  const mine = trpc.network.mySettings.useQuery();
  const save = trpc.network.updateMySettings.useMutation({
    onSuccess: () => { toast.success('Network settings saved'); void utils.network.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const [draft, setDraft] = useState<{ optIn: boolean; avail: NetworkAvailableFor[]; hiring: boolean } | null>(null);
  if (mine.isLoading || !mine.data) return null; // employers/admins or missing profile: nothing to edit here
  const cur = draft ?? { optIn: mine.data.networkOptIn, avail: mine.data.availableFor as NetworkAvailableFor[], hiring: mine.data.isHiring };

  return (
    <div className="mt-6 rounded-xl border bg-white p-4 text-sm">
      <div className="font-semibold text-navy-900">Your network profile</div>
      <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={cur.optIn} onChange={(e) => setDraft({ ...cur, optIn: e.target.checked })} />List me in the member network. This makes my profile public (name, headline, area, skills); my phone, email and CV stay private</label>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {AVAIL_KEYS.map((k) => (
          <label key={k} className="flex items-center gap-1.5"><input type="checkbox" checked={cur.avail.includes(k)} onChange={() => setDraft({ ...cur, avail: cur.avail.includes(k) ? cur.avail.filter((x) => x !== k) : [...cur.avail, k] })} />{NETWORK_AVAILABLE_FOR[k]}</label>
        ))}
      </div>
      <label className="mt-3 flex items-center gap-2"><input type="checkbox" checked={cur.hiring} onChange={(e) => setDraft({ ...cur, hiring: e.target.checked })} />I am hiring</label>
      <Button size="sm" className="mt-3" disabled={save.isPending || !draft} onClick={() => draft && save.mutate({ networkOptIn: draft.optIn, availableFor: draft.avail, isHiring: draft.hiring })}>Save</Button>
    </div>
  );
}
