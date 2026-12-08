'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Search, Trash2, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { USER_ROLES, formatRelative } from '@ddots/shared';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';
import { Input, Select, Badge } from '@/components/ui/primitives';

type Role = (typeof USER_ROLES)[number];

export default function AdminUsersPage() {
  const utils = trpc.useUtils();
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRoleFilter] = useState<Role | ''>('');
  const [status, setStatus] = useState<'' | 'active' | 'banned'>('');
  const [page, setPage] = useState(1);

  // Debounce typing so every keystroke doesn't hit the server.
  useEffect(() => {
    const t = setTimeout(() => { setSearch(q.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const users = trpc.admin.users.useQuery(
    { q: search || undefined, role: role || undefined, status: status || undefined, page },
    { placeholderData: (prev) => prev },
  );
  const refresh = () => utils.admin.users.invalidate();
  const onError = (e: { message: string }) => toast.error(e.message);

  const setRole = trpc.admin.setUserRole.useMutation({ onSuccess: () => { refresh(); toast.success('Role updated'); }, onError });
  const setBan = trpc.admin.setUserBan.useMutation({ onSuccess: (_d, v) => { refresh(); toast.success(v.banned ? 'User banned' : 'User unbanned'); }, onError });
  const del = trpc.admin.deleteUser.useMutation({ onSuccess: () => { refresh(); toast.success('User deleted'); }, onError });

  const data = users.data;
  const busy = setRole.isPending || setBan.isPending || del.isPending;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Users</h1>
        {data && <p className="text-sm text-navy-700/60">{data.total.toLocaleString('en-AE')} user{data.total === 1 ? '' : 's'}</p>}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-lg border bg-white px-3 sm:max-w-md">
          <Search className="h-4 w-4 text-navy-700/40" />
          <Input className="border-0 focus-visible:ring-0" placeholder="Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
        </div>
        <Select className="h-10 w-40" value={role} onChange={(e) => { setRoleFilter(e.target.value as Role | ''); setPage(1); }} aria-label="Filter by role">
          <option value="">All roles</option>
          {USER_ROLES.map((r) => <option key={r} value={r} className="capitalize">{r}</option>)}
        </Select>
        <Select className="h-10 w-36" value={status} onChange={(e) => { setStatus(e.target.value as '' | 'active' | 'banned'); setPage(1); }} aria-label="Filter by status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="banned">Banned</option>
        </Select>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border bg-white">
        {users.isLoading ? (
          <Loader2 className="m-6 animate-spin text-teal-500" />
        ) : users.isError ? (
          <div className="flex items-center gap-3 p-6 text-sm text-red-700">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>Could not load users: {users.error.message}</span>
            <Button size="sm" variant="outline" className="ml-auto" onClick={() => users.refetch()}>Retry</Button>
          </div>
        ) : !data?.rows.length ? (
          <p className="p-8 text-center text-sm text-navy-700/60">No users match these filters.</p>
        ) : (
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b bg-navy-50 text-left text-navy-700">
              <tr>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Joined</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.rows.map((u) => {
                const isMe = u.id === data.me;
                return (
                  <tr key={u.id} className="border-b last:border-0">
                    <td className="px-5 py-3 font-medium text-navy-900">{u.name ?? '—'}{isMe && <span className="ml-2 text-xs font-normal text-navy-700/50">(you)</span>}</td>
                    <td className="px-5 py-3 text-navy-700/70">{u.email}</td>
                    <td className="px-5 py-3">
                      <Select
                        className="h-8 w-32 text-xs"
                        value={u.role}
                        disabled={isMe || busy}
                        aria-label={`Role for ${u.email}`}
                        onChange={(e) => {
                          const next = e.target.value as Role;
                          if (next === 'admin' && !window.confirm(`Give ${u.email} full admin access?`)) { e.target.value = u.role; return; }
                          setRole.mutate({ userId: u.id, role: next });
                        }}
                      >
                        {USER_ROLES.map((r) => <option key={r} value={r} className="capitalize">{r}</option>)}
                      </Select>
                    </td>
                    <td className="px-5 py-3">
                      {u.isBanned ? <Badge variant="urgent">Banned</Badge> : <Badge variant="success">Active</Badge>}
                    </td>
                    <td className="px-5 py-3 text-xs text-navy-700/60" title={u.lastLoginAt ? `Last login ${formatRelative(u.lastLoginAt)}` : 'Never logged in'}>{formatRelative(u.createdAt)}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      {!isMe && (
                        <Button variant="ghost" size="sm" disabled={busy} onClick={() => setBan.mutate({ userId: u.id, banned: !u.isBanned })}>
                          {u.isBanned ? 'Unban' : 'Ban'}
                        </Button>
                      )}
                      {u.role !== 'admin' && !isMe && (
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={busy}
                          aria-label={`Delete ${u.email}`}
                          onClick={() => {
                            if (window.confirm(`Permanently delete ${u.email}? This removes their jobs, applications and profile. This cannot be undone.`)) del.mutate({ userId: u.id });
                          }}
                        >
                          <Trash2 className="text-red-500" />
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {data && data.pages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1 || users.isFetching} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /> Prev</Button>
          <span className="text-navy-700/70">Page {data.page} of {data.pages}</span>
          <Button size="sm" variant="outline" disabled={page >= data.pages || users.isFetching} onClick={() => setPage((p) => p + 1)}>Next <ChevronRight className="h-4 w-4" /></Button>
        </div>
      )}
    </div>
  );
}
