import { inject, Injectable } from '@angular/core';
import { EXPENSE_PORT } from '../../ports/ports.tokens';
import { CreateExpenseDto, UpdateExpenseDto, ExpenseFilters } from '../../ports/inbound/expense-port';
import { Expense } from '../../../domain/entities';
import { QuotaGuardService } from '../quota/quota-guard.service';

@Injectable({ providedIn: 'root' })
export class CreateExpenseUseCase {
  private expensePort = inject(EXPENSE_PORT);
  private quotaGuard = inject(QuotaGuardService);

  async execute(dto: CreateExpenseDto): Promise<Expense> {
    const userId = await this.quotaGuard.assertCanCreate('expense');
    const expense = await this.expensePort.create(dto);
    await this.quotaGuard.recordCreation(userId, 'expense');
    return expense;
  }
}

@Injectable({ providedIn: 'root' })
export class UpdateExpenseUseCase {
  private expensePort = inject(EXPENSE_PORT);

  async execute(id: string, dto: UpdateExpenseDto): Promise<Expense> {
    return this.expensePort.update(id, dto);
  }
}

@Injectable({ providedIn: 'root' })
export class DeleteExpenseUseCase {
  private expensePort = inject(EXPENSE_PORT);
  private quotaGuard = inject(QuotaGuardService);

  async execute(id: string): Promise<void> {
    const expense = await this.expensePort.findById(id);
    if (!expense) throw new Error('Expense not found');

    await this.expensePort.delete(id);
    await this.quotaGuard.recordDeletion(expense.userId, 'expense', expense.createdAt);
  }
}

@Injectable({ providedIn: 'root' })
export class ListExpensesUseCase {
  private expensePort = inject(EXPENSE_PORT);

  async execute(filters?: ExpenseFilters): Promise<Expense[]> {
    return this.expensePort.findAll(filters);
  }
}