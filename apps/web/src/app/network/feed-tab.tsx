'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import type { inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from '@ddots/api';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';
import { Suggestions } from './suggestions';

type Scope = 'all' | 'following';

function ago(d: Date | string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
}

/** Network feed: plain-text posts, likes, comments, reposts, follow. */
export function FeedTab() {
  const utils = trpc.useUtils();
  const [scope, setScope] = useState<Scope>('all');
  const [body, setBody] = useState('');
  const [pageKey, setPageKey] = useState(0); // remounts the older-posts block after a refresh
  const first = trpc.networkFeed.feed.useQuery({ scope });
  const refresh = () => { setPageKey((k) => k + 1); void utils.networkFeed.feed.invalidate(); };
  const onErr = (e: { message: string }) => toast.error(e.message);
  const create = trpc.networkFeed.create.useMutation({ onSuccess: () => { setBody(''); refresh(); toast.success('Posted'); }, onError: onErr });
  const like = trpc.networkFeed.like.useMutation({ onSuccess: refresh, onError: onErr });
  const repost = trpc.networkFeed.repost.useMutation({ onSuccess: () => { toast.success('Reposted'); refresh(); }, onError: onErr });
  const remove = trpc.networkFeed.remove.useMutation({ onSuccess: refresh, onError: onErr });
  const follow = trpc.networkFeed.follow.useMutation({ onSuccess: refresh, onError: onErr });

  return (
    <div className="mt-6 max-w-2xl space-y-4">
      <Suggestions />
      <div className="rounded-xl border bg-white p-4">
        <textarea value={body} maxLength={2000} rows={3} onChange={(e) => setBody(e.target.value)} placeholder="Share an update, a tip or a vacancy you know about" className="w-full rounded-md border border-navy-200 p-2 text-sm" />
        <div className="mt-2 flex items-center justify-between text-xs text-navy-700/60">
          <span>{body.length}/2000 · plain text. Do not share phone numbers or personal data.</span>
          <Button size="sm" disabled={!body.trim() || create.isPending} onClick={() => create.mutate({ body })}>Post</Button>
        </div>
      </div>

      <div className="flex gap-2 text-sm">
        {(['all', 'following'] as Scope[]).map((s) => (
          <button key={s} type="button" onClick={() => { setScope(s); setPageKey((k) => k + 1); }} className={`rounded-full border px-3 py-1 ${scope === s ? 'border-teal-600 bg-teal-50 text-navy-900' : 'text-navy-700/70'}`}>{s === 'all' ? 'Everyone' : 'Following'}</button>
        ))}
      </div>

      {first.isLoading && <div className="text-sm text-navy-700/60">Loading…</div>}
      {first.isError && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">Could not load the feed.</div>}
      {first.data && !first.data.posts.length && <div className="rounded-lg border bg-white p-6 text-center text-sm text-navy-700/70">{scope === 'following' ? 'Follow members to see their posts here.' : 'No posts yet. Be the first to share something.'}</div>}

      {first.data?.posts.map((p) => (
        <PostCard key={p.id} p={p} onLike={() => like.mutate({ id: p.id, liked: !p.liked })} onRepost={() => repost.mutate({ id: p.id })} onDelete={() => { if (window.confirm('Delete this post?')) remove.mutate({ id: p.id }); }} onFollow={() => follow.mutate({ username: p.author.username, follow: !p.author.following })} />
      ))}
      <MorePages key={`${scope}-${pageKey}`} scope={scope} cursor={first.data?.nextCursor ?? null} />
    </div>
  );
}

type Post = inferRouterOutputs<AppRouter>['networkFeed']['feed']['posts'][number];

function PostCard({ p, onLike, onRepost, onDelete, onFollow }: { p: Post; onLike: () => void; onRepost: () => void; onDelete: () => void; onFollow: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Link href={`/talent/${p.author.username}`} className="font-semibold text-navy-900 hover:underline">{p.author.name}</Link>
          {p.author.headline && <div className="text-xs text-navy-700/70">{p.author.headline}</div>}
        </div>
        <div className="flex items-center gap-2 text-xs text-navy-700/60">
          <span>{ago(p.createdAt)}</span>
          {!p.author.isMe && <button type="button" onClick={onFollow} className="font-semibold text-teal-700 hover:underline">{p.author.following ? 'Following' : 'Follow'}</button>}
          {p.author.isMe && <button type="button" onClick={onDelete} className="hover:text-red-600">Delete</button>}
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-navy-800">{p.body}</p>
      {p.job && <Link href={`/jobs/${p.job.slug}`} className="mt-2 block rounded-lg bg-teal-50 p-2 text-sm font-semibold text-teal-800 hover:underline">Job: {p.job.title}</Link>}
      <div className="mt-3 flex gap-4 text-xs font-medium text-navy-700/70">
        <button type="button" onClick={onLike} className={p.liked ? 'text-teal-700' : 'hover:text-navy-900'}>{p.liked ? 'Liked' : 'Like'} · {p.likes}</button>
        <button type="button" onClick={() => setOpen(!open)} className="hover:text-navy-900">Comments · {p.comments}</button>
        <button type="button" onClick={onRepost} className="hover:text-navy-900">Repost</button>
      </div>
      {open && <Comments id={p.id} />}
    </div>
  );
}

function Comments({ id }: { id: string }) {
  const utils = trpc.useUtils();
  const [text, setText] = useState('');
  const list = trpc.networkFeed.comments.useQuery({ id });
  const done = () => { void utils.networkFeed.comments.invalidate({ id }); void utils.networkFeed.feed.invalidate(); };
  const add = trpc.networkFeed.comment.useMutation({ onSuccess: () => { setText(''); done(); }, onError: (e) => toast.error(e.message) });
  const del = trpc.networkFeed.removeComment.useMutation({ onSuccess: done });
  return (
    <div className="mt-3 space-y-2 border-t pt-3 text-sm">
      {list.data?.map((c) => (
        <div key={c.id} className="flex items-start justify-between gap-2">
          <div><Link href={`/talent/${c.username}`} className="font-semibold text-navy-900 hover:underline">{c.name}</Link> <span className="whitespace-pre-wrap break-words text-navy-800">{c.body}</span></div>
          {c.isMe && <button type="button" onClick={() => del.mutate({ id: c.id })} className="text-xs text-navy-700/50 hover:text-red-600">Delete</button>}
        </div>
      ))}
      <div className="flex gap-2">
        <input value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} placeholder="Write a comment" className="flex-1 rounded-md border border-navy-200 px-2 py-1" />
        <Button size="sm" disabled={!text.trim() || add.isPending} onClick={() => add.mutate({ id, body: text })}>Send</Button>
      </div>
    </div>
  );
}

/** Older pages: one query per cursor, appended in order. */
function MorePages({ scope, cursor }: { scope: Scope; cursor: string | null }) {
  const [shown, setShown] = useState(false);
  const q = trpc.networkFeed.feed.useQuery({ scope, cursor: cursor ?? undefined }, { enabled: shown && !!cursor });
  if (!cursor) return null;
  if (!shown) return <div className="text-center"><Button size="sm" variant="outline" onClick={() => setShown(true)}>Load older posts</Button></div>;
  return (
    <>
      {q.data?.posts.map((p) => (
        <div key={p.id} className="rounded-xl border bg-white p-4 text-sm">
          <Link href={`/talent/${p.author.username}`} className="font-semibold text-navy-900 hover:underline">{p.author.name}</Link>
          <span className="ml-2 text-xs text-navy-700/60">{ago(p.createdAt)}</span>
          <p className="mt-2 whitespace-pre-wrap break-words text-navy-800">{p.body}</p>
        </div>
      ))}
      {q.isLoading && <div className="text-sm text-navy-700/60">Loading…</div>}
    </>
  );
}
