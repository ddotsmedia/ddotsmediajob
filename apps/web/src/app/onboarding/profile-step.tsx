'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, ArrowRight } from 'lucide-react';
import { CATEGORIES, EMIRATES, NETWORK_AVAILABLE_FOR, type NetworkAvailableFor } from '@ddots/shared';
import { trpc } from '@/trpc/react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/primitives';
import { useFeatureFlag } from '@/context/FeatureFlagsContext';

const AVAIL_KEYS = Object.keys(NETWORK_AVAILABLE_FOR) as NetworkAvailableFor[];

/** Onboarding step: the professional profile. Also lets the member join the network when that flag is on. */
export function ProfileStep({ onDone }: { onDone: () => void }) {
  const { enabled: networkOn } = useFeatureFlag('network');
  const existing = trpc.jobseekers.getProfile.useQuery();
  const update = trpc.jobseekers.updateProfile.useMutation();
  const join = trpc.network.updateMySettings.useMutation();

  const [headline, setHeadline] = useState('');
  const [category, setCategory] = useState('');
  const [emirate, setEmirate] = useState('');
  const [years, setYears] = useState('');
  const [skills, setSkills] = useState('');
  const [bio, setBio] = useState('');
  const [joinNetwork, setJoinNetwork] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('network') === '1'); // ticked only if they chose it at sign-up
  const [avail, setAvail] = useState<NetworkAvailableFor[]>([]);
  const [filled, setFilled] = useState(false);

  // Prefill once (e.g. skills detected from the uploaded CV).
  useEffect(() => {
    const p = existing.data;
    if (!p || filled) return;
    setHeadline(p.headline ?? '');
    setCategory(p.categorySlug ?? '');
    setEmirate(p.emirateSlug ?? '');
    setYears(p.yearsExperience ? String(p.yearsExperience) : '');
    setSkills((p.skills ?? []).join(', '));
    setBio(p.bio ?? '');
    setFilled(true);
  }, [existing.data, filled]);

  const busy = update.isPending || join.isPending;
  const valid = headline.trim().length >= 5 && !!category && !!emirate;

  async function save() {
    if (!valid) { toast.error('Add a headline, your industry and your emirate.'); return; }
    try {
      await update.mutateAsync({
        headline: headline.trim(),
        categorySlug: category,
        emirateSlug: emirate,
        yearsExperience: years ? Number(years) : 0,
        skills: skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 50),
        bio: bio.trim() || undefined,
        openToWork: true,
      });
      if (networkOn && joinNetwork) {
        await join.mutateAsync({ networkOptIn: true, availableFor: avail, isHiring: false });
        toast.success('Profile saved. You are now in the network.');
      } else {
        toast.success('Profile saved.');
      }
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save your profile.');
    }
  }

  return (
    <div>
      <h1 className="text-center font-display text-2xl font-bold text-navy-900">Build your professional profile</h1>
      <p className="mt-2 text-center text-navy-700/60">This is how employers and other professionals will see you.</p>
      <div className="mt-6 space-y-4 rounded-2xl border bg-white p-5 text-sm">
        <div>
          <label className="mb-1 block font-semibold text-navy-900">Headline *</label>
          <Input value={headline} maxLength={160} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Staff Nurse, 5 years, DHA licensed" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold text-navy-900">Industry *</label>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Select industry</option>
              {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </Select>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-navy-900">Emirate *</label>
            <Select value={emirate} onChange={(e) => setEmirate(e.target.value)}>
              <option value="">Select emirate</option>
              {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
            </Select>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold text-navy-900">Years of experience</label>
            <Input type="number" min={0} max={60} value={years} onChange={(e) => setYears(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-navy-900">Skills (comma separated)</label>
            <Input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="ICU, triage, Excel" />
          </div>
        </div>
        <div>
          <label className="mb-1 block font-semibold text-navy-900">About you</label>
          <textarea value={bio} maxLength={4000} onChange={(e) => setBio(e.target.value)} rows={4} className="w-full rounded-md border border-navy-200 p-2" placeholder="A few lines about your work and what you are looking for." />
        </div>

        {networkOn && (
          <div className="rounded-xl bg-teal-50 p-4">
            <label className="flex items-start gap-2 font-semibold text-navy-900">
              <input type="checkbox" className="mt-1" checked={joinNetwork} onChange={(e) => setJoinNetwork(e.target.checked)} />
              <span>Join the Professional Network<span className="block text-xs font-normal text-navy-700/70">Your name, headline, industry and skills will be visible to other members. Your phone, email and CV stay private. You can leave any time.</span></span>
            </label>
            {joinNetwork && (
              <div className="mt-3">
                <div className="mb-1 text-xs font-semibold text-navy-900">I can help with</div>
                <div className="grid gap-1 sm:grid-cols-2">
                  {AVAIL_KEYS.map((k) => (
                    <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={avail.includes(k)} onChange={() => setAvail((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]))} />{NETWORK_AVAILABLE_FOR[k]}</label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="mt-6 flex items-center justify-between">
        <button type="button" onClick={onDone} className="text-sm font-semibold text-navy-700/70 hover:text-teal-600">Skip for now</button>
        <Button onClick={save} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Save and continue <ArrowRight className="h-4 w-4" /></>}</Button>
      </div>
    </div>
  );
}
