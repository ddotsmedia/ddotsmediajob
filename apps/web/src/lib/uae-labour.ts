/**
 * UAE private-sector labour calculations (Federal Decree-Law No. 33 of 2021).
 * Estimates only: daily basic wage = monthly basic / 30, hourly = daily / 8.
 */

const DAY_MS = 86_400_000;

export function dailyBasic(basicMonthly: number): number {
  return Math.max(0, basicMonthly) / 30;
}

export type GratuityResult = {
  serviceDays: number;
  serviceYears: number;
  eligible: boolean;
  daysOfPay: number;
  amount: number;
  capped: boolean;
};

/** End-of-service gratuity: 21 days' basic per year for years 1–5, 30 days after; ≥1 year; capped at 2 years' basic. */
export function calcGratuity(basicMonthly: number, start: Date, end: Date, unpaidLeaveDays = 0): GratuityResult {
  const raw = Math.floor((end.getTime() - start.getTime()) / DAY_MS) + 1;
  const serviceDays = Math.max(0, raw - Math.max(0, unpaidLeaveDays));
  const serviceYears = serviceDays / 365;
  if (!(basicMonthly > 0) || serviceYears < 1) {
    return { serviceDays, serviceYears, eligible: false, daysOfPay: 0, amount: 0, capped: false };
  }
  const daysOfPay = 21 * Math.min(serviceYears, 5) + 30 * Math.max(serviceYears - 5, 0);
  const uncapped = dailyBasic(basicMonthly) * daysOfPay;
  const cap = basicMonthly * 24;
  return {
    serviceDays,
    serviceYears,
    eligible: true,
    daysOfPay,
    amount: Math.min(uncapped, cap),
    capped: uncapped > cap,
  };
}

/** Annual leave earned: none before 6 months, 2 days/month from 6–12 months, 30 days per year after that. */
export function leaveEntitlement(monthsWorked: number): number {
  if (monthsWorked < 6) return 0;
  if (monthsWorked < 12) return Math.floor(monthsWorked) * 2;
  return 30;
}

/** Leave salary for a number of leave days, on basic (optionally + housing if the contract says so). */
export function calcLeaveSalary(basicMonthly: number, days: number, housingMonthly = 0): number {
  return ((Math.max(0, basicMonthly) + Math.max(0, housingMonthly)) / 30) * Math.max(0, days);
}

export type OvertimeResult = { hourly: number; normal: number; night: number; restDay: number; total: number };

/**
 * Overtime (Art. 19): normal hourly basic +25%; 10pm–4am +50% (not for shift workers);
 * rest-day work: the day's wage +50% of the day's basic wage (if no substitute day off).
 */
export function calcOvertime(basicMonthly: number, normalHours: number, nightHours: number, restDays: number): OvertimeResult {
  const day = dailyBasic(basicMonthly);
  const hourly = day / 8;
  const normal = hourly * 1.25 * Math.max(0, normalHours);
  const night = hourly * 1.5 * Math.max(0, nightHours);
  const restDay = day * 1.5 * Math.max(0, restDays);
  return { hourly, normal, night, restDay, total: normal + night + restDay };
}

export const aed = (n: number) =>
  `AED ${n.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
