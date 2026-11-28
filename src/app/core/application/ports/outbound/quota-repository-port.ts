import { AccountResourceTotals, UserQuota } from '../../../domain/entities';
import { QuotaResource } from '../../../domain/value-objects';

export interface MonthlyResourceCounts {
  expense: number;
  income: number;
  task: number;
  bookmark: number;
}

export interface QuotaRepositoryPort {
  findByUserId(userId: string): Promise<UserQuota | null>;
  incrementQuota(userId: string, resource: QuotaResource): Promise<void>;
  decrementQuota(userId: string, resource: QuotaResource): Promise<void>;
  resetQuota(userId: string, resource: QuotaResource): Promise<void>;
  countResourceInCurrentMonth(userId: string, resource: QuotaResource): Promise<number>;
  getCurrentMonthCounts(userId: string): Promise<MonthlyResourceCounts>;
  getAccountResourceTotals(userId: string): Promise<AccountResourceTotals>;
}
