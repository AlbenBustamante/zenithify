import { Injectable } from '@angular/core';
import { UserQuota } from '../entities';
import {
  FREEMIUM_LIMITS,
  QUOTA_RESOURCE_META,
  QuotaResource,
  QuotaStatusVO,
} from '../value-objects/quota-status.vo';

const ALL_QUOTA_RESOURCES: QuotaResource[] = ['expense', 'income', 'task', 'bookmark'];

@Injectable({ providedIn: 'root' })
export class QuotaEnforcementService {
  isSameCalendarMonth(date: Date, reference: Date): boolean {
    return (
      date.getFullYear() === reference.getFullYear() &&
      date.getMonth() === reference.getMonth()
    );
  }

  getNextMonthlyReset(reference: Date = new Date()): Date {
    return new Date(reference.getFullYear(), reference.getMonth() + 1, 1);
  }

  checkQuota(
    quota: UserQuota | null,
    resource: QuotaResource,
    isPremium: boolean,
    realMonthlyCount = 0,
    now: Date = new Date(),
  ): QuotaStatusVO {
    if (isPremium) {
      return new QuotaStatusVO(resource, Math.max(0, realMonthlyCount), Infinity, true, null);
    }

    const limit = FREEMIUM_LIMITS[QUOTA_RESOURCE_META[resource].key];
    const nextResetAt = this.getNextMonthlyReset(now);

    let storedCount = 0;
    if (quota) {
      const resetDate = this.getResetDate(quota, resource);
      if (resetDate && this.isSameCalendarMonth(resetDate, now)) {
        storedCount = this.getCurrentCount(quota, resource);
      }
    }

    const effectiveCount = Math.max(storedCount, Math.max(0, realMonthlyCount));
    return new QuotaStatusVO(resource, effectiveCount, limit, false, nextResetAt);
  }

  getAllStatuses(
    quota: UserQuota | null,
    isPremium: boolean,
    realMonthlyCounts?: Partial<Record<QuotaResource, number>>,
    now: Date = new Date(),
  ): QuotaStatusVO[] {
    return ALL_QUOTA_RESOURCES.map((resource) =>
      this.checkQuota(quota, resource, isPremium, realMonthlyCounts?.[resource] ?? 0, now),
    );
  }

  canCreate(
    quota: UserQuota | null,
    resource: QuotaResource,
    isPremium: boolean,
    realMonthlyCount = 0,
    now: Date = new Date(),
  ): boolean {
    return !this.checkQuota(quota, resource, isPremium, realMonthlyCount, now).isExceeded;
  }

  private getResetDate(quota: UserQuota, resource: QuotaResource): Date | null {
    switch (resource) {
      case 'expense':
        return quota.expensesResetAt ? new Date(quota.expensesResetAt) : null;
      case 'income':
        return quota.incomesResetAt ? new Date(quota.incomesResetAt) : null;
      case 'task':
        return quota.tasksResetAt ? new Date(quota.tasksResetAt) : null;
      case 'bookmark':
        return quota.bookmarksResetAt ? new Date(quota.bookmarksResetAt) : null;
    }
  }

  private getCurrentCount(quota: UserQuota, resource: QuotaResource): number {
    switch (resource) {
      case 'expense':
        return quota.expensesCount;
      case 'income':
        return quota.incomesCount;
      case 'task':
        return quota.tasksCount;
      case 'bookmark':
        return quota.bookmarksCount;
    }
  }
}
