import { describe, it, expect } from 'vitest';
import { UserQuota } from '../entities';
import { FREEMIUM_LIMITS } from '../value-objects';
import { QuotaEnforcementService } from './quota-enforcement.service';

describe('QuotaEnforcementService', () => {
  const service = new QuotaEnforcementService();
  const referenceNow = new Date(2026, 10, 15, 14, 30, 0); // 15 Nov 2026

  const buildQuota = (overrides: Partial<UserQuota> = {}): UserQuota => ({
    userId: 'user-1',
    expensesCount: 5,
    expensesResetAt: new Date(2026, 10, 1),
    incomesCount: 12,
    incomesResetAt: new Date(2026, 10, 10),
    tasksCount: 30,
    tasksResetAt: new Date(2026, 10, 12),
    bookmarksCount: 2,
    bookmarksResetAt: new Date(2026, 9, 25), // previous month (Oct)
    updatedAt: new Date(2026, 10, 12),
    ...overrides,
  });

  it('uses same-month stored quota count and calculates remaining & percentage for Free plan', () => {
    const status = service.checkQuota(buildQuota(), 'expense', false, 3, referenceNow);

    expect(status.currentCount).toBe(5);
    expect(status.limit).toBe(FREEMIUM_LIMITS.expenses);
    expect(status.remaining).toBe(10);
    expect(status.percentage).toBe(33);
    expect(status.isWarning).toBe(false);
    expect(status.isExceeded).toBe(false);
    expect(status.nextResetAt).toEqual(new Date(2026, 11, 1));
  });

  it('reconciles with higher real monthly count when user_quotas lags behind', () => {
    const status = service.checkQuota(buildQuota({ expensesCount: 2 }), 'expense', false, 12, referenceNow);

    expect(status.currentCount).toBe(12);
    expect(status.isWarning).toBe(true); // 12 / 15 = 80%
    expect(status.isExceeded).toBe(false);
  });

  it('ignores stale count from previous calendar month while honoring real current-month count', () => {
    const quota = buildQuota({
      bookmarksCount: 10,
      bookmarksResetAt: new Date(2026, 9, 28), // October
    });

    const withoutReal = service.checkQuota(quota, 'bookmark', false, 0, referenceNow);
    expect(withoutReal.currentCount).toBe(0);
    expect(withoutReal.isExceeded).toBe(false);

    const withReal = service.checkQuota(quota, 'bookmark', false, 4, referenceNow);
    expect(withReal.currentCount).toBe(4);
    expect(withReal.remaining).toBe(6);
  });

  it('marks resource as exceeded when Free user hits the monthly limit', () => {
    const status = service.checkQuota(buildQuota(), 'task', false, 0, referenceNow);

    expect(status.currentCount).toBe(30);
    expect(status.remaining).toBe(0);
    expect(status.percentage).toBe(100);
    expect(status.isExceeded).toBe(true);
    expect(status.isWarning).toBe(false);
    expect(service.canCreate(buildQuota(), 'task', false, 0, referenceNow)).toBe(false);
  });

  it('never blocks or warns Premium users regardless of count and has no limit or reset date', () => {
    const status = service.checkQuota(
      buildQuota({ tasksCount: 120, tasksResetAt: null }),
      'task',
      true,
      150,
      referenceNow,
    );

    expect(status.currentCount).toBe(150);
    expect(status.isPremium).toBe(true);
    expect(status.limit).toBe(Infinity);
    expect(status.nextResetAt).toBeNull();
    expect(status.remaining).toBe(Infinity);
    expect(status.percentage).toBe(0);
    expect(status.isExceeded).toBe(false);
    expect(status.isWarning).toBe(false);
    expect(service.canCreate(buildQuota({ tasksCount: 120 }), 'task', true, 150, referenceNow)).toBe(true);
  });

  it('handles missing user_quotas row gracefully using real counts', () => {
    const statuses = service.getAllStatuses(
      null,
      false,
      { expense: 15, income: 0, task: 5, bookmark: 9 },
      referenceNow,
    );

    expect(statuses).toHaveLength(4);
    expect(statuses.find((s) => s.resource === 'expense')?.isExceeded).toBe(true);
    expect(statuses.find((s) => s.resource === 'bookmark')?.isWarning).toBe(true);
    expect(statuses.find((s) => s.resource === 'income')?.currentCount).toBe(0);
  });
});
