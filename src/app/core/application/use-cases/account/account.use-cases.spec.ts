import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  AUTH_PORT,
  QUOTA_REPOSITORY_PORT,
  USER_REPOSITORY_PORT,
} from '../../ports/ports.tokens';
import { QuotaEnforcementService } from '../../../domain/services';
import { GetAccountOverviewUseCase } from './account.use-cases';

describe('GetAccountOverviewUseCase', () => {
  let useCase: GetAccountOverviewUseCase;
  let authPortMock: { getCurrentUser: ReturnType<typeof vi.fn> };
  let userRepoMock: { findById: ReturnType<typeof vi.fn> };
  let quotaRepoMock: {
    findByUserId: ReturnType<typeof vi.fn>;
    getCurrentMonthCounts: ReturnType<typeof vi.fn>;
    getAccountResourceTotals: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    authPortMock = { getCurrentUser: vi.fn() };
    userRepoMock = { findById: vi.fn() };
    quotaRepoMock = {
      findByUserId: vi.fn(),
      getCurrentMonthCounts: vi.fn(),
      getAccountResourceTotals: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        GetAccountOverviewUseCase,
        QuotaEnforcementService,
        { provide: AUTH_PORT, useValue: authPortMock },
        { provide: USER_REPOSITORY_PORT, useValue: userRepoMock },
        { provide: QUOTA_REPOSITORY_PORT, useValue: quotaRepoMock },
      ],
    });

    useCase = TestBed.inject(GetAccountOverviewUseCase);
  });

  it('merges auth metadata, profile, quotas, and real counts for a Free user', async () => {
    const now = new Date();
    authPortMock.getCurrentUser.mockResolvedValue({
      id: 'user-1',
      email: 'ana@zenithify.app',
      authProvider: 'google',
      emailConfirmedAt: new Date(2026, 0, 10),
      lastSignInAt: now,
    });
    userRepoMock.findById.mockResolvedValue({
      id: 'user-1',
      email: 'ana@zenithify.app',
      displayName: 'Ana Pérez',
      defaultCurrency: 'USD',
      timezone: 'America/Caracas',
      isPremium: false,
      createdAt: new Date(2026, 0, 10),
    });
    quotaRepoMock.findByUserId.mockResolvedValue({
      userId: 'user-1',
      expensesCount: 4,
      expensesResetAt: now,
      incomesCount: 2,
      incomesResetAt: now,
      tasksCount: 10,
      tasksResetAt: now,
      bookmarksCount: 1,
      bookmarksResetAt: now,
      updatedAt: now,
    });
    quotaRepoMock.getCurrentMonthCounts.mockResolvedValue({
      expense: 9,
      income: 2,
      task: 8,
      bookmark: 10,
    });
    quotaRepoMock.getAccountResourceTotals.mockResolvedValue({
      expenses: 42,
      incomes: 18,
      tasks: 55,
      bookmarks: 14,
      budgets: 3,
      plans: 4,
      customCategories: 6,
    });

    const result = await useCase.execute();

    expect(result.user.displayName).toBe('Ana Pérez');
    expect(result.user.authProvider).toBe('google');
    expect(result.plan.tier).toBe('free');
    expect(result.totals.budgets).toBe(3);

    const expenseQuota = result.quotas.find((q) => q.resource === 'expense');
    const bookmarkQuota = result.quotas.find((q) => q.resource === 'bookmark');
    expect(expenseQuota?.currentCount).toBe(9);
    expect(bookmarkQuota?.isExceeded).toBe(true);
  });

  it('returns Premium plan and handles missing user_quotas gracefully', async () => {
    authPortMock.getCurrentUser.mockResolvedValue({
      id: 'user-pro',
      email: 'pro@zenithify.app',
    });
    userRepoMock.findById.mockResolvedValue({
      id: 'user-pro',
      email: 'pro@zenithify.app',
      isPremium: true,
      defaultCurrency: 'VES',
      timezone: 'UTC',
    });
    quotaRepoMock.findByUserId.mockResolvedValue(null);
    quotaRepoMock.getCurrentMonthCounts.mockResolvedValue({
      expense: 40,
      income: 25,
      task: 60,
      bookmark: 22,
    });
    quotaRepoMock.getAccountResourceTotals.mockResolvedValue({
      expenses: 40,
      incomes: 25,
      tasks: 60,
      bookmarks: 22,
      budgets: 5,
      plans: 2,
      customCategories: 8,
    });

    const result = await useCase.execute();

    expect(result.plan.tier).toBe('premium');
    expect(result.plan.isUnlimited).toBe(true);
    expect(result.nextQuotaResetAt).toBeNull();
    expect(
      result.quotas.every((q) => !q.isExceeded && q.isPremium && q.limit === Infinity && q.nextResetAt === null),
    ).toBe(true);
  });

  it('throws when no user is authenticated', async () => {
    authPortMock.getCurrentUser.mockResolvedValue(null);
    await expect(useCase.execute()).rejects.toThrow('No hay un usuario autenticado.');
  });
});
