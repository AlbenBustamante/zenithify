import { inject, Injectable } from '@angular/core';
import { INCOME_PORT } from '../../ports/ports.tokens';
import { CreateIncomeDto, UpdateIncomeDto, IncomeFilters } from '../../ports/inbound/income-port';
import { Income } from '../../../domain/entities';

@Injectable({ providedIn: 'root' })
export class CreateIncomeUseCase {
  private incomePort = inject(INCOME_PORT);

  async execute(dto: CreateIncomeDto): Promise<Income> {
    return this.incomePort.create(dto);
  }
}

@Injectable({ providedIn: 'root' })
export class UpdateIncomeUseCase {
  private incomePort = inject(INCOME_PORT);

  async execute(id: string, dto: UpdateIncomeDto): Promise<Income> {
    return this.incomePort.update(id, dto);
  }
}

@Injectable({ providedIn: 'root' })
export class DeleteIncomeUseCase {
  private incomePort = inject(INCOME_PORT);

  async execute(id: string): Promise<void> {
    const income = await this.incomePort.findById(id);
    if (!income) throw new Error('Income not found');

    await this.incomePort.delete(id);
  }
}

@Injectable({ providedIn: 'root' })
export class ListIncomesUseCase {
  private incomePort = inject(INCOME_PORT);

  async execute(filters?: IncomeFilters): Promise<Income[]> {
    return this.incomePort.findAll(filters);
  }
}