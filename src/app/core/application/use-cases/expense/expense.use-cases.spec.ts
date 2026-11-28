import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  AUTH_PORT,
  EXPENSE_PORT,
  QUOTA_REPOSITORY_PORT,
  USER_REPOSITORY_PORT,
} from '../../ports/ports.tokens';
import { QuotaExceededError } from '../../../domain/errors/quota-exceeded.error';
import { QuotaEnforcementService } from '../../../domain/services';
import { QuotaGuardService } from '../quota/quota-guard.service';
import { CreateExpenseUseCase, DeleteExpenseUseCase } from './expense.use-cases';

describe('Expense Use Cases with Quota Enforcement', () => {
  let createUC: CreateExpenseUseCase;
  let deleteUC: DeleteExpenseUseCase;
  let expensePortMock: {
    create: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let authPortMock: { getCurrentUser: ReturnType<typeof vi.fn> };
  let userRepoMock: { findById: ReturnType<typeof vi.fn> };
  let quotaRepoMock: {
    findByUserId: ReturnType<typeof vi.fn>;
    countResourceInCurrentMonth: ReturnType<typeof vi.fn>;
    incrementQuota: ReturnType<typeof vi.fn>;
    decrementQuota: ReturnType<typeof vi.fn>;
  };

  const sampleDto = {
    description: 'Café',
    amountUsd: 5,
    exchangeRate: 50,
    expenseDate: new Date(),
    paymentMethod: 'cash' as const,
  };

  beforeEach(() => {
    expensePortMock = {
      create: vi.fn().mockResolvedValue({ id: 'exp-1', userId: 'u1', ...sampleDto }),
      findById: vi.fn(),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    authPortMock = { getCurrentUser: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com' }) };
    userRepoMock = { findById: vi.fn() };
    quotaRepoMock = {
      findByUserId: vi.fn().mockResolvedValue(null),
      countResourceInCurrentMonth: vi.fn().mockResolvedValue(0),
      incrementQuota: vi.fn().mockResolvedValue(undefined),
      decrementQuota: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        CreateExpenseUseCase,
        DeleteExpenseUseCase,
        QuotaGuardService,
        QuotaEnforcementService,
        { provide: EXPENSE_PORT, useValue: expensePortMock },
        { provide: AUTH_PORT, useValue: authPortMock },
        { provide: USER_REPOSITORY_PORT, useValue: userRepoMock },
        { provide: QUOTA_REPOSITORY_PORT, useValue: quotaRepoMock },
      ],
    });

    createUC = TestBed.inject(CreateExpenseUseCase);
    deleteUC = TestBed.inject(DeleteExpenseUseCase);
  });

  it('blocks expense creation with QuotaExceededError when Free user reached 15 expenses', async () => {
    userRepoMock.findById.mockResolvedValue({ id: 'u1', email: 'a@b.com', isPremium: false });
    quotaRepoMock.countResourceInCurrentMonth.mockResolvedValue(15);

    await expect(createUC.execute(sampleDto)).rejects.toBeInstanceOf(QuotaExceededError);
    expect(expensePortMock.create).not.toHaveBeenCalled();
    expect(quotaRepoMock.incrementQuota).not.toHaveBeenCalled();
  });

  it('creates expense and increments quota when Free user is below limit', async () => {
    userRepoMock.findById.mockResolvedValue({ id: 'u1', email: 'a@b.com', isPremium: false });
    quotaRepoMock.countResourceInCurrentMonth.mockResolvedValue(4);

    await createUC.execute(sampleDto);

    expect(expensePortMock.create).toHaveBeenCalledWith(sampleDto);
    expect(quotaRepoMock.incrementQuota).toHaveBeenCalledWith('u1', 'expense');
  });

  it('allows Premium user to create expense without checking or mutating quota', async () => {
    userRepoMock.findById.mockResolvedValue({ id: 'u1', email: 'a@b.com', isPremium: true });

    await createUC.execute(sampleDto);

    expect(quotaRepoMock.countResourceInCurrentMonth).not.toHaveBeenCalled();
    expect(expensePortMock.create).toHaveBeenCalledWith(sampleDto);
    expect(quotaRepoMock.incrementQuota).not.toHaveBeenCalled();
  });

  it('does not decrement quota when Premium user deletes an expense', async () => {
    userRepoMock.findById.mockResolvedValue({ id: 'u1', email: 'a@b.com', isPremium: true });
    expensePortMock.findById.mockResolvedValueOnce({
      id: 'exp-pro',
      userId: 'u1',
      createdAt: new Date(),
    });

    await deleteUC.execute('exp-pro');

    expect(expensePortMock.delete).toHaveBeenCalledWith('exp-pro');
    expect(quotaRepoMock.decrementQuota).not.toHaveBeenCalled();
  });

  it('decrements quota only when deleted expense belongs to the current month', async () => {
    expensePortMock.findById.mockResolvedValueOnce({
      id: 'exp-current',
      userId: 'u1',
      createdAt: new Date(),
    });
    await deleteUC.execute('exp-current');
    expect(quotaRepoMock.decrementQuota).toHaveBeenCalledTimes(1);

    quotaRepoMock.decrementQuota.mockClear();
    expensePortMock.findById.mockResolvedValueOnce({
      id: 'exp-old',
      userId: 'u1',
      createdAt: new Date(2025, 0, 10),
    });
    await deleteUC.execute('exp-old');
    expect(quotaRepoMock.decrementQuota).not.toHaveBeenCalled();
  });
});
