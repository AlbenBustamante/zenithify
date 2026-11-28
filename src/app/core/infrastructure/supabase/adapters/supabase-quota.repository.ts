import { Injectable, inject } from '@angular/core';
import {
  MonthlyResourceCounts,
  QuotaRepositoryPort,
} from '../../../application/ports/outbound/quota-repository-port';
import { AccountResourceTotals, UserQuota } from '../../../domain/entities';
import { QuotaResource } from '../../../domain/value-objects';
import { SupabaseClientService } from '../supabase-client.service';
import { EntityMapper, UserQuotaRow } from '../mappers/entity-mapper';
import { startOfMonth, toISOStringDate } from '../../../../shared/utils/date.util';

const RESOURCE_TABLE_MAP: Record<QuotaResource, string> = {
  expense: 'expenses',
  income: 'incomes',
  task: 'tasks',
  bookmark: 'bookmarks',
};

const RESET_COLUMN_MAP: Record<QuotaResource, string> = {
  expense: 'expenses_reset_at',
  income: 'incomes_reset_at',
  task: 'tasks_reset_at',
  bookmark: 'bookmarks_reset_at',
};

const COUNT_COLUMN_MAP: Record<QuotaResource, string> = {
  expense: 'expenses_count',
  income: 'incomes_count',
  task: 'tasks_count',
  bookmark: 'bookmarks_count',
};

@Injectable({ providedIn: 'root' })
export class SupabaseQuotaRepository implements QuotaRepositoryPort {
  private supabase = inject(SupabaseClientService).getClient();
  private table = 'user_quotas';

  async findByUserId(userId: string): Promise<UserQuota | null> {
    const { data, error } = await this.supabase
      .from(this.table)
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) return null;
    return EntityMapper.toUserQuota(data as UserQuotaRow);
  }

  async incrementQuota(userId: string, resource: QuotaResource): Promise<void> {
    const existing = await this.findByUserId(userId);
    const now = new Date();

    if (existing) {
      const resetAt = this.getResetAt(existing, resource);
      const isDifferentMonth =
        !resetAt ||
        resetAt.getFullYear() !== now.getFullYear() ||
        resetAt.getMonth() !== now.getMonth();

      if (isDifferentMonth) {
        await this.resetQuota(userId, resource);
      }
    }

    const { error } = await this.supabase.rpc('increment_quota', {
      p_user_id: userId,
      p_resource: resource,
    });

    if (error) {
      console.warn('Could not increment user_quotas via RPC:', error.message);
    }
  }

  async decrementQuota(userId: string, resource: QuotaResource): Promise<void> {
    const { error } = await this.supabase.rpc('decrement_quota', {
      p_user_id: userId,
      p_resource: resource,
    });

    if (error) {
      console.warn('Could not decrement user_quotas via RPC:', error.message);
    }
  }

  async resetQuota(userId: string, resource: QuotaResource): Promise<void> {
    const { error } = await this.supabase
      .from(this.table)
      .update({
        [RESET_COLUMN_MAP[resource]]: toISOStringDate(new Date()),
        [COUNT_COLUMN_MAP[resource]]: 0,
      })
      .eq('user_id', userId);

    if (error) throw error;
  }

  async countResourceInCurrentMonth(userId: string, resource: QuotaResource): Promise<number> {
    const monthStart = startOfMonth(new Date()).toISOString();
    const { count, error } = await this.supabase
      .from(RESOURCE_TABLE_MAP[resource])
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', monthStart);

    if (error) {
      console.warn(`Could not count ${resource} for current month:`, error.message);
      return 0;
    }

    return count ?? 0;
  }

  async getCurrentMonthCounts(userId: string): Promise<MonthlyResourceCounts> {
    const [expense, income, task, bookmark] = await Promise.all([
      this.countResourceInCurrentMonth(userId, 'expense'),
      this.countResourceInCurrentMonth(userId, 'income'),
      this.countResourceInCurrentMonth(userId, 'task'),
      this.countResourceInCurrentMonth(userId, 'bookmark'),
    ]);

    return { expense, income, task, bookmark };
  }

  async getAccountResourceTotals(userId: string): Promise<AccountResourceTotals> {
    const [expenses, incomes, tasks, bookmarks, budgets, plans, customCategories] =
      await Promise.all([
        this.countTableRows('expenses', userId),
        this.countTableRows('incomes', userId),
        this.countTableRows('tasks', userId),
        this.countTableRows('bookmarks', userId),
        this.countTableRows('budgets', userId),
        this.countTableRows('plans', userId),
        this.countCustomCategories(userId),
      ]);

    return {
      expenses,
      incomes,
      tasks,
      bookmarks,
      budgets,
      plans,
      customCategories,
    };
  }

  private async countTableRows(tableName: string, userId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from(tableName)
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (error) {
      console.warn(`Could not count rows in ${tableName}:`, error.message);
      return 0;
    }

    return count ?? 0;
  }

  private async countCustomCategories(userId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from('categories')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_system', false);

    if (error) {
      console.warn('Could not count custom categories:', error.message);
      return 0;
    }

    return count ?? 0;
  }

  private getResetAt(quota: UserQuota, resource: QuotaResource): Date | null {
    switch (resource) {
      case 'expense':
        return quota.expensesResetAt;
      case 'income':
        return quota.incomesResetAt;
      case 'task':
        return quota.tasksResetAt;
      case 'bookmark':
        return quota.bookmarksResetAt;
    }
  }
}
