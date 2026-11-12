import { inject, Injectable } from '@angular/core';
import { EXPENSE_PORT } from '../../ports/ports.tokens';
import { CreateExpenseDto, UpdateExpenseDto, ExpenseFilters } from '../../ports/inbound/expense-port';
import { Expense } from '../../../domain/entities';

@Injectable({ providedIn: 'root' })
export class CreateExpenseUseCase {
  private expensePort = inject(EXPENSE_PORT);

  async execute(dto: CreateExpenseDto): Promise<Expense> {
    return this.expensePort.create(dto);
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

  async execute(id: string): Promise<void> {
    const expense = await this.expensePort.findById(id);
    if (!expense) throw new Error('Expense not found');

    await this.expensePort.delete(id);
  }
}

@Injectable({ providedIn: 'root' })
export class ListExpensesUseCase {
  private expensePort = inject(EXPENSE_PORT);

  async execute(filters?: ExpenseFilters): Promise<Expense[]> {
    return this.expensePort.findAll(filters);
  }
}