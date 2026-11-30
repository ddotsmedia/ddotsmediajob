import Link from 'next/link';
import { MapPin, Clock, Banknote, Zap, BadgeCheck, CalendarClock, Footprints } from 'lucide-react';
import { formatSalary, salaryBadge, formatJobDate, isNew, emirateBySlug, categoryBySlug, expiryDaysLeft, matchBadge, getJobEmoji } from '@ddots/shared';
import { Badge } from './ui/primitives';
import { WhatsappApplyButton } from './whatsapp-apply-button';
import { QuickApplyButton } from './quick-apply-button';
import { CompareButton } from './compare-button';
import { SaveJobButton } from './save-job-button';
import { cn } from '@/lib/utils';

export type JobCardData = {
  id?: string;
  slug: string;
  title: string;
  emirateSlug: string;
  categorySlug: string;
  location: string | null;
  jobType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryPeriod: string;
  salaryHidden: boolean;
  salaryNegotiable?: boolean;
  isRemote: boolean;
  isUrgent: boolean;
  isFresher: boolean;
  visaProvided?: boolean;
  applicantLocation?: string | null;
  isFeatured: boolean;
  freeZone?: boolean;
  freeZoneName?: string | null;
  isAnonymous?: boolean;
  source?: string | null;
  walkIn?: boolean;
  walkInDate?: string | null;
  walkInTimeStart?: string | null;
  walkInTimeEnd?: string | null;
  applyWhatsapp?: string | null;
  contactWhatsapp?: string | null;
  applicationCount?: number;
  publishedAt: Date | string | null;
  expiresAt?: Date | string | null;
  createdAt: Date | string;
  matchScore?: number;
  company?: { name: string | null; logoUrl?: string | null; isVerified?: boolean | null } | null;
};

const AVATAR_COLORS = ['bg-teal-600', 'bg-navy-700', 'bg-orange-500', 'bg-green-600', 'bg-amber-500', 'bg-rose-500', 'bg-sky-600', 'bg-violet-600'];
export function avatarFor(name?: string | null): { initials: string; color: string } {
  const n = (name ?? '').trim();
  const initials = n.replace(/[^a-zA-Z ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'DE';
  const color = AVATAR_COLORS[(n.charCodeAt(0) || 0) % AVATAR_COLORS.length]!;
  return { initials, color };
}

/** "2026-06-25" -> "25 Jun". Returns raw string if unparseable. */
export function formatWalkinDate(d: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
  if (!m) return d;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(m[3])} ${months[Number(m[2]) - 1] ?? ''}`.trim();
}

export function JobCard({ job }: { job: JobCardData }) {
  const emirate = emirateBySlug(job.emirateSlug);
  const category = categoryBySlug(job.categorySlug);
  return (
    <div
      className={cn(
        'group relative min-h-[120px] rounded-xl border border-t-2 border-slate-100 bg-white p-5 transition-all hover:border-[#3a9ea5] hover:shadow-md',
        // brand top-border by job type
        job.walkIn ? 'border-t-[#e8623a]' : job.isUrgent ? 'border-t-[#f5c842]' : job.visaProvided ? 'border-t-[#8dc63f]' : 'border-t-[#3a9ea5]',
        job.isFeatured && 'ring-1 ring-teal-200',
      )}
    >
      <div className="flex items-start gap-4">
        {job.company?.logoUrl && !job.isAnonymous ? (
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg sm:h-10 sm:w-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img loading="lazy" decoding="async" src={job.company.logoUrl} alt="" className="h-full w-full object-cover" />
          </div>
        ) : (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-teal-100 bg-teal-50 text-xl sm:h-10 sm:w-10">
            {getJobEmoji(job.title, job.categorySlug)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-teal-600">
              <Link href={`/jobs/${job.slug}`} className="line-clamp-2 after:absolute after:inset-0" title={job.title}>
                {job.title}
              </Link>
            </h3>
            {isNew(job.publishedAt ?? job.createdAt) && (
              <span className="shrink-0 rounded-full bg-[#f0fafa] px-2 py-0.5 text-[10px] font-semibold text-[#3a9ea5]">New</span>
            )}
            {job.isFeatured && <Badge>Featured</Badge>}
            <ExpiryBadge expiresAt={job.expiresAt} />
            {(() => {
              const b = typeof job.matchScore === 'number' ? matchBadge(job.matchScore) : null;
              return b ? <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${b.cls}`}>{b.label}</span> : null;
            })()}
          </div>
          <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.1em] text-slate-400">
            {job.isAnonymous ? 'Confidential Company' : (job.company?.name ?? 'Direct Employer')}
            {!job.isAnonymous && job.company?.isVerified && (
              <span title="Verified Employer"><BadgeCheck className="h-4 w-4 text-teal-500" /></span>
            )}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {job.location ?? emirate?.name}
            </span>
            <span className="inline-flex items-center gap-1 capitalize">
              <Clock className="h-3.5 w-3.5" /> {job.jobType.replace('-', ' ')}
            </span>
            {job.walkIn && job.walkInDate ? (
              <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
                <CalendarClock className="h-3.5 w-3.5" />
                {formatWalkinDate(job.walkInDate)}{job.walkInTimeStart ? ` · ${job.walkInTimeStart}${job.walkInTimeEnd ? `–${job.walkInTimeEnd}` : ''}` : ''}
              </span>
            ) : (
              (() => {
                const s = formatSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, job.salaryHidden, job.salaryNegotiable);
                return (
                  <span className={`inline-flex items-center gap-1 font-semibold ${s === 'Salary not disclosed' ? 'text-navy-700/50' : 'text-teal-700'}`}>
                    <Banknote className="h-3.5 w-3.5" />
                    {s}
                  </span>
                );
              })()
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {category && <Badge variant="muted">{category.name}</Badge>}
            {job.source === 'community' ? (
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700">Community Referral</Badge>
            ) : (
              <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-700">Direct Employer</Badge>
            )}
            {(() => { const sb = salaryBadge(job.salaryMin, job.salaryMax, job.salaryHidden, job.salaryNegotiable); return <Badge variant={sb.tone}>{sb.label}</Badge>; })()}
            {job.freeZone && <Badge variant="default">{job.freeZoneName || 'Free Zone'}</Badge>}
            {job.isRemote && <Badge variant="success">Remote</Badge>}
            {job.isFresher && <Badge variant="outline">Fresher</Badge>}
            {job.visaProvided && <Badge variant="outline" className="border-lime-200 bg-lime-50 text-[#65a30d]">Visa provided</Badge>}
            {job.applicantLocation === 'in_uae' && <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-600">🇦🇪 UAE residents only</Badge>}
            {job.isUrgent && (
              <Badge variant="outline" className="border-yellow-200 bg-yellow-50 text-amber-700">
                <Zap className="mr-1 h-3 w-3" /> Urgent
              </Badge>
            )}
            {job.walkIn && <Badge variant="outline" className="border-orange-200 bg-orange-50 text-[#e8623a]"><Footprints className="mr-1 h-3 w-3" /> Walk-in</Badge>}
            <span className="ml-auto inline-flex items-center gap-1 text-xs text-navy-400">
              {typeof job.applicationCount === 'number' && job.applicationCount > 0 && (
                <span className="mr-2 font-medium text-navy-700/70">{job.applicationCount} applied</span>
              )}
              <Clock className="h-3 w-3" /> {formatJobDate(job.publishedAt ?? job.createdAt)}
            </span>
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-4 flex items-center gap-2">
        <WhatsappApplyButton
          slug={job.slug}
          jobId={job.id}
          title={job.title}
          company={job.isAnonymous ? null : job.company?.name}
          applyWhatsapp={job.applyWhatsapp}
          contactWhatsapp={job.contactWhatsapp}
          className="flex-1"
          sourcePage="search"
        />
        {job.id && <QuickApplyButton jobId={job.id} />}
        <Link
          href={`/jobs/${job.slug}`}
          className="relative z-10 rounded-lg border border-teal-300 px-3 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50"
        >
          View
        </Link>
        <CompareButton slug={job.slug} title={job.title} />
        {/* title feeds the button's aria-label ("Save Chef" / "Remove Chef from saved jobs"). */}
        <SaveJobButton slug={job.slug} title={job.title} />
      </div>
    </div>
  );
}

/** Colored expiry countdown pill (amber 7-14d, orange 3-7d, red <3d). Hidden otherwise. */
function ExpiryBadge({ expiresAt }: { expiresAt?: Date | string | null }) {
  const days = expiryDaysLeft(expiresAt);
  if (days == null || days < 0 || days > 14) return null;
  const cls =
    days < 3
      ? 'bg-red-100 text-red-700'
      : days < 7
        ? 'bg-orange-100 text-orange-700'
        : 'bg-amber-100 text-amber-700';
  const text = days === 0 ? 'Expires today' : days === 1 ? 'Expires in 1 day' : `Expires in ${days} days`;
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{text}{days < 3 ? ' ⚡' : ''}</span>;
}
