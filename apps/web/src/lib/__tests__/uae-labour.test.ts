import { describe, expect, it } from 'vitest';
import { calcGratuity, calcLeaveSalary, calcOvertime, leaveEntitlement } from '@/lib/uae-labour';

const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe('calcGratuity', () => {
  it('pays nothing under one year', () => {
    expect(calcGratuity(6000, d('2026-01-01'), d('2026-11-30')).eligible).toBe(false);
  });
  it('pays 21 days per year for 3 years', () => {
    const r = calcGratuity(6000, d('2023-01-01'), d('2025-12-31'));
    expect(r.serviceDays).toBe(1096); // 2024 is a leap year, end date inclusive
    expect(r.amount).toBeCloseTo(200 * 21 * (1096 / 365), 6); // 6000/30 = 200/day
  });
  it('pays 30 days per year after year 5', () => {
    const r = calcGratuity(3000, d('2016-01-01'), d('2025-12-30')); // 3652 days ≈ 10.005y
    expect(r.daysOfPay).toBeCloseTo(105 + 30 * (3652 / 365 - 5), 3);
  });
  it('caps at two years of basic', () => {
    const r = calcGratuity(1000, d('1990-01-01'), d('2026-01-01'));
    expect(r.capped).toBe(true);
    expect(r.amount).toBe(24000);
  });
  it('deducts unpaid leave from service', () => {
    expect(calcGratuity(3000, d('2025-01-01'), d('2026-01-10'), 30).eligible).toBe(false);
  });
});

describe('leave', () => {
  it('entitlement by months', () => {
    expect(leaveEntitlement(5)).toBe(0);
    expect(leaveEntitlement(8)).toBe(16);
    expect(leaveEntitlement(24)).toBe(30);
  });
  it('leave salary on basic and optional housing', () => {
    expect(calcLeaveSalary(3000, 30)).toBe(3000);
    expect(calcLeaveSalary(3000, 15, 1500)).toBe(2250);
  });
});

describe('calcOvertime', () => {
  it('applies 25% / 50% premiums', () => {
    const r = calcOvertime(4800, 10, 4, 1); // 160/day, 20/hour
    expect(r.hourly).toBe(20);
    expect(r.normal).toBe(250);
    expect(r.night).toBe(120);
    expect(r.restDay).toBe(240);
    expect(r.total).toBe(610);
  });
});
