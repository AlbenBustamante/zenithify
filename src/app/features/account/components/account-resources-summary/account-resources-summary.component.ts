import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountResourceTotals } from '../../../../core/domain/entities';
import { CardComponent } from '../../../../shared/ui/components/card/card.component';

interface ResourceSummaryTile {
  key: string;
  label: string;
  count: number;
  route: string;
  subtitle: string;
  accentClasses: string;
}

@Component({
  selector: 'app-account-resources-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CardComponent],
  templateUrl: './account-resources-summary.component.html',
})
export class AccountResourcesSummaryComponent {
  readonly totals = input.required<AccountResourceTotals>();

  readonly totalRecords = computed(() => {
    const t = this.totals();
    return (
      t.expenses +
      t.incomes +
      t.tasks +
      t.bookmarks +
      t.budgets +
      t.plans +
      t.customCategories
    );
  });

  readonly tiles = computed<ResourceSummaryTile[]>(() => {
    const t = this.totals();
    return [
      {
        key: 'expenses',
        label: 'Gastos',
        count: t.expenses,
        route: '/expenses',
        subtitle: 'Histórico total',
        accentClasses: 'bg-red-50 text-red-700 border-red-100 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/25',
      },
      {
        key: 'incomes',
        label: 'Ingresos',
        count: t.incomes,
        route: '/incomes',
        subtitle: 'Histórico total',
        accentClasses: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25',
      },
      {
        key: 'budgets',
        label: 'Presupuestos',
        count: t.budgets,
        route: '/budgets',
        subtitle: 'Configurados',
        accentClasses: 'bg-sky-50 text-sky-700 border-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/25',
      },
      {
        key: 'plans',
        label: 'Suscripciones',
        count: t.plans,
        route: '/plans',
        subtitle: 'Servicios registrados',
        accentClasses: 'bg-primary-50 text-primary-700 border-primary-100 dark:bg-primary-500/15 dark:text-primary-300 dark:border-primary-500/25',
      },
      {
        key: 'tasks',
        label: 'Tareas',
        count: t.tasks,
        route: '/tasks',
        subtitle: 'Principales y subtareas',
        accentClasses: 'bg-violet-50 text-violet-700 border-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/25',
      },
      {
        key: 'bookmarks',
        label: 'Marcadores',
        count: t.bookmarks,
        route: '/bookmarks',
        subtitle: 'Enlaces guardados',
        accentClasses: 'bg-accent-50 text-accent-800 border-accent-100 dark:bg-accent-500/15 dark:text-accent-300 dark:border-accent-500/25',
      },
      {
        key: 'categories',
        label: 'Categorías propias',
        count: t.customCategories,
        route: '/categories',
        subtitle: 'Personalizadas',
        accentClasses: 'bg-surface-subtle text-text-secondary border-border-subtle',
      },
    ];
  });
}
