import {
  Component,
  inject,
  signal,
  computed,
  effect,
  ChangeDetectionStrategy,
  OnDestroy,
  AfterViewInit,
} from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { DashboardDateRangeService } from '../../../../features/dashboard/services/dashboard-date-range.service';
import { SupabaseExpenseRepository } from '../../../../core/infrastructure/supabase/adapters/supabase-expense.repository';
import { SupabaseIncomeRepository } from '../../../../core/infrastructure/supabase/adapters/supabase-income.repository';
import { SupabaseAuthAdapter } from '../../../../core/infrastructure/supabase/adapters/supabase-auth.adapter';
import { Expense, Income } from '../../../../core/domain/entities';
import { toISOStringDate, parseDate } from '../../../../shared/utils/date.util';
import { ThemeService } from '../../../services/theme.service';

Chart.register(...registerables);

interface DailyData {
  date: string;
  income: number;
  expense: number;
}

@Component({
  selector: 'app-expenses-incomes-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hasData()) {
      <div class="relative" [style.height.px]="400">
        <canvas #chartCanvas></canvas>
      </div>
      <div class="hidden">{{ triggerRender() }}</div>
    } @else {
      <div class="h-96 flex items-center justify-center">
        <div class="text-center">
          <div class="w-16 h-16 mx-auto mb-4 rounded-2xl bg-surface-subtle flex items-center justify-center">
            <svg class="w-8 h-8 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
            </svg>
          </div>
          <p class="text-sm text-text-muted">Sin datos en este rango de fechas</p>
        </div>
      </div>
    }
  `,
})
export class ExpensesIncomesChartComponent implements AfterViewInit, OnDestroy {
  readonly dateRange = inject(DashboardDateRangeService);
  private readonly themeService = inject(ThemeService);
  private expenseRepo = inject(SupabaseExpenseRepository);
  private incomeRepo = inject(SupabaseIncomeRepository);
  private authAdapter = inject(SupabaseAuthAdapter);

  private chart: Chart | null = null;
  private loaded = signal(false);

  private dailyData = signal<DailyData[]>([]);

  readonly hasData = computed(() =>
    this.dailyData().some((d) => d.income > 0 || d.expense > 0)
  );

  triggerRender = () => {
    this.renderChart(this.dailyData());
    return '';
  };

  constructor() {
    effect(() => {
      const start = this.dateRange.startDate();
      const end = this.dateRange.endDate();
      if (this.loaded()) {
        this.loadData(start, end);
      }
    });

    effect(() => {
      // Re-render chart colors reactively when the user toggles light/dark theme
      this.themeService.isDark();
      const data = this.dailyData();
      if (this.loaded() && data.length > 0 && this.hasData()) {
        this.renderChart(data);
      }
    });
  }

  ngAfterViewInit(): void {
    this.loaded.set(true);
    this.loadData(this.dateRange.startDate(), this.dateRange.endDate());
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private async loadData(start: Date, end: Date): Promise<void> {
    const user = await this.authAdapter.getCurrentUser();
    if (!user) return;

    const [expenses, incomes] = await Promise.all([
      this.expenseRepo.findByDateRange(user.id, start, end),
      this.incomeRepo.findByDateRange(user.id, start, end),
    ]);

    const aggregated = this.aggregateByDate(expenses, incomes, start, end);
    this.dailyData.set(aggregated);
    this.renderChart(aggregated);
  }

  private aggregateByDate(
    expenses: Expense[],
    incomes: Income[],
    start: Date,
    end: Date
  ): DailyData[] {
    const map = new Map<string, { income: number; expense: number }>();

    const current = new Date(start);
    const endTime = end.getTime();
    while (current.getTime() <= endTime) {
      const key = this.dateKey(current);
      map.set(key, { income: 0, expense: 0 });
      current.setDate(current.getDate() + 1);
    }

    for (const e of expenses) {
      const key = this.dateKey(e.expenseDate);
      const currentEntry = map.get(key);
      if (currentEntry) {
        const amount = e.amountUsd ?? (e.amountVes ?? 0) / (e.exchangeRate || 1);
        currentEntry.expense += amount;
      }
    }

    for (const i of incomes) {
      const key = this.dateKey(i.incomeDate);
      const currentEntry = map.get(key);
      if (currentEntry) {
        const amount = i.amountUsd ?? (i.amountVes ?? 0) / (i.exchangeRate || 1);
        currentEntry.income += amount;
      }
    }

    return Array.from(map.entries()).map(([date, values]) => ({
      date,
      ...values,
    }));
  }

  private dateKey(date: Date): string {
    return toISOStringDate(date);
  }

  private renderChart(data: DailyData[]): void {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement;
    if (!canvas) return;

    if (this.chart) {
      this.chart.destroy();
    }

    const isDark = this.themeService.isDark();
    const gridColor = isDark ? '#23343b' : '#dce5e8';
    const tickColor = isDark ? '#9fb3ba' : '#647a82';
    const legendColor = isDark ? '#cbd5e1' : '#445860';
    const tooltipBg = isDark ? 'rgba(28, 42, 48, 0.96)' : 'rgba(255, 255, 255, 0.96)';
    const tooltipTitle = isDark ? '#edf4f5' : '#0f1b1f';
    const tooltipBody = isDark ? '#9fb3ba' : '#445860';
    const tooltipBorder = isDark ? '#324852' : '#dce5e8';
    const incomeBorder = isDark ? '#34d399' : '#10b981';
    const incomeFill = isDark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(16, 185, 129, 0.12)';
    const expenseBorder = isDark ? '#f87171' : '#ef4444';
    const expenseFill = isDark ? 'rgba(248, 113, 113, 0.14)' : 'rgba(239, 68, 68, 0.1)';

    const labels = data.map((d) => {
      const date = parseDate(d.date);
      return date.toLocaleDateString('es-VE', { month: 'short', day: 'numeric' });
    });

    const incomeData = data.map((d) => d.income);
    const expenseData = data.map((d) => d.expense);

    const maxValue = Math.max(0, ...incomeData, ...expenseData);

    this.chart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Ingresos',
            data: incomeData,
            borderColor: incomeBorder,
            backgroundColor: incomeFill,
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
          {
            label: 'Gastos',
            data: expenseData,
            borderColor: expenseBorder,
            backgroundColor: expenseFill,
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              usePointStyle: true,
              padding: 20,
              color: legendColor,
              font: { family: 'Inter', size: 12 },
            },
          },
          tooltip: {
            backgroundColor: tooltipBg,
            titleColor: tooltipTitle,
            bodyColor: tooltipBody,
            borderColor: tooltipBorder,
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: (ctx) => {
                const value = ctx.raw as number;
                return ` ${ctx.dataset.label}: $${value.toFixed(2)}`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { family: 'Inter', size: 11 }, color: tickColor },
          },
          y: {
            beginAtZero: true,
            max: Math.round(maxValue * 1.1 * 100) / 100,
            grid: { color: gridColor },
            ticks: {
              font: { family: 'Inter', size: 11 },
              color: tickColor,
              callback: (value) => `$${value}`,
            },
          },
        },
      },
    });
  }
}
