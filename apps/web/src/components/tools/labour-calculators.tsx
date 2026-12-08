'use client';

import { useMemo, useState } from 'react';
import { aed, calcGratuity, calcLeaveSalary, calcOvertime, leaveEntitlement } from '@/lib/uae-labour';

const input = 'mt-1 w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm text-navy-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20';
const label = 'block text-sm font-medium text-navy-800';
const num = (v: string) => (v === '' ? 0 : Number(v) || 0);

function Result({ rows, total, note }: { rows: [string, string][]; total: [string, string]; note?: string }) {
  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4" aria-live="polite">
      <dl className="space-y-1.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4"><dt className="text-navy-700/80">{k}</dt><dd className="font-medium text-navy-900">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-teal-200 pt-3">
        <span className="font-semibold text-navy-900">{total[0]}</span>
        <span className="font-display text-2xl font-bold text-teal-700">{total[1]}</span>
      </div>
      {note && <p className="mt-2 text-xs text-navy-700/70">{note}</p>}
    </div>
  );
}

const today = () => new Date().toISOString().slice(0, 10);

export function GratuityCalculator() {
  const [basic, setBasic] = useState('5000');
  const [start, setStart] = useState('2020-01-01');
  const [end, setEnd] = useState(today());
  const [unpaid, setUnpaid] = useState('0');
  const r = useMemo(() => {
    const s = new Date(`${start}T00:00:00Z`);
    const e = new Date(`${end}T00:00:00Z`);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return null;
    return calcGratuity(num(basic), s, e, num(unpaid));
  }, [basic, start, end, unpaid]);

  return (
    <div className="grid gap-5 rounded-2xl border bg-white p-5 shadow-sm md:grid-cols-2">
      <div className="space-y-4">
        <label className={label}>Last basic salary (AED / month)
          <input className={input} type="number" min={0} inputMode="decimal" value={basic} onChange={(e) => setBasic(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Joining date
            <input className={input} type="date" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className={label}>Last working day
            <input className={input} type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <label className={label}>Unpaid leave days (not counted as service)
          <input className={input} type="number" min={0} value={unpaid} onChange={(e) => setUnpaid(e.target.value)} />
        </label>
        <p className="text-xs text-navy-700/70">Use your <strong>basic</strong> salary only — housing, transport and other allowances are not included in gratuity.</p>
      </div>
      {!r ? (
        <p className="self-center text-sm text-red-600">Check the dates: the last working day must be after the joining date.</p>
      ) : (
        <Result
          rows={[
            ['Service', `${r.serviceYears.toFixed(2)} years (${r.serviceDays} days)`],
            ['Daily basic wage', aed(num(basic) / 30)],
            ['Gratuity days earned', r.eligible ? r.daysOfPay.toFixed(1) : '0'],
          ]}
          total={['Estimated gratuity', aed(r.amount)]}
          note={
            !r.eligible
              ? 'Gratuity is payable only after at least one year of continuous service.'
              : r.capped
                ? 'Capped at two years’ basic salary, the legal maximum.'
                : 'Estimate under Federal Decree-Law No. 33 of 2021. Deductions owed to the employer may reduce the final amount.'
          }
        />
      )}
    </div>
  );
}

export function LeaveSalaryCalculator() {
  const [basic, setBasic] = useState('4000');
  const [housing, setHousing] = useState('0');
  const [months, setMonths] = useState('12');
  const [days, setDays] = useState('30');
  const earned = leaveEntitlement(num(months));
  const amount = calcLeaveSalary(num(basic), num(days), num(housing));
  return (
    <div className="grid gap-5 rounded-2xl border bg-white p-5 shadow-sm md:grid-cols-2">
      <div className="space-y-4">
        <label className={label}>Basic salary (AED / month)
          <input className={input} type="number" min={0} value={basic} onChange={(e) => setBasic(e.target.value)} />
        </label>
        <label className={label}>Housing allowance (only if your contract includes it in leave pay)
          <input className={input} type="number" min={0} value={housing} onChange={(e) => setHousing(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Months worked this year
            <input className={input} type="number" min={0} value={months} onChange={(e) => setMonths(e.target.value)} />
          </label>
          <label className={label}>Leave days to pay
            <input className={input} type="number" min={0} value={days} onChange={(e) => setDays(e.target.value)} />
          </label>
        </div>
        <button type="button" onClick={() => setDays(String(earned))} className="text-sm font-semibold text-teal-700 hover:underline">
          Use my entitlement ({earned} days)
        </button>
      </div>
      <Result
        rows={[
          ['Annual leave earned', `${earned} days`],
          ['Daily rate', aed((num(basic) + num(housing)) / 30)],
          ['Days paid', String(num(days))],
        ]}
        total={['Leave salary', aed(amount)]}
        note="Unused leave is paid on the basic wage when your contract ends. Estimate only — check your contract and payslip."
      />
    </div>
  );
}

export function OvertimeCalculator() {
  const [basic, setBasic] = useState('4800');
  const [normal, setNormal] = useState('10');
  const [night, setNight] = useState('0');
  const [rest, setRest] = useState('0');
  const r = calcOvertime(num(basic), num(normal), num(night), num(rest));
  return (
    <div className="grid gap-5 rounded-2xl border bg-white p-5 shadow-sm md:grid-cols-2">
      <div className="space-y-4">
        <label className={label}>Basic salary (AED / month)
          <input className={input} type="number" min={0} value={basic} onChange={(e) => setBasic(e.target.value)} />
        </label>
        <label className={label}>Overtime hours (normal time)
          <input className={input} type="number" min={0} value={normal} onChange={(e) => setNormal(e.target.value)} />
        </label>
        <label className={label}>Overtime hours between 10pm and 4am
          <input className={input} type="number" min={0} value={night} onChange={(e) => setNight(e.target.value)} />
        </label>
        <label className={label}>Rest days worked (no substitute day off)
          <input className={input} type="number" min={0} value={rest} onChange={(e) => setRest(e.target.value)} />
        </label>
      </div>
      <Result
        rows={[
          ['Basic hourly wage', aed(r.hourly)],
          ['Normal overtime (+25%)', aed(r.normal)],
          ['Night overtime (+50%)', aed(r.night)],
          ['Rest-day work (+50%)', aed(r.restDay)],
        ]}
        total={['Overtime pay', aed(r.total)]}
        note="Overtime is capped at 2 hours a day. The 10pm–4am rate does not apply to shift workers. Estimate on basic wage (basic ÷ 30 ÷ 8)."
      />
    </div>
  );
}
