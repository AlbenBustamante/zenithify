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
    const limit = FREEMIUM_LIMITS[QUOTA_RESOURCE_META[resource].key];
    const nextResetAt = this.getNextMonthlyReset(now);

    let storedCount = 0;
    if (quota) {
      const resetDate = this.getResetDate(quota, resource);
      if (this.isSameCalendarMonth(resetDate, now)) {
        storedCount = this.getCurrentCount(quota, resource);
      }
    }

    const effectiveCount = Math.max(storedCount, Math.max(0, realMonthlyCount));
    return new QuotaStatusVO(resource, effectiveCount, limit, isPremium, nextResetAt);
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

  private getResetDate(quota: UserQuota, resource: QuotaResource): Date {
    switch (resource) {
      case 'expense':
        return new Date(quota.expensesResetAt);
      case 'income':
        return new Date(quota.incomesResetAt);
      case 'task':
        return new Date(quota.tasksResetAt);
      case 'bookmark':
        return new Date(quota.bookmarksResetAt);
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
