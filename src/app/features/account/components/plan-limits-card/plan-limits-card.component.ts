import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountResourceTotals } from '../../../../core/domain/entities';
import {
  QUOTA_RESOURCE_META,
  QuotaResource,
  QuotaStatusVO,
} from '../../../../core/domain/value-objects';
import { BadgeComponent } from '../../../../shared/ui/components/badge/badge.component';
import { CardComponent } from '../../../../shared/ui/components/card/card.component';
import { formatDate } from '../../../../shared/utils/date.util';

interface QuotaDisplayRow {
  status: QuotaStatusVO;
  label: string;
  description: string;
  route: string;
  historicalTotal: number;
  badgeVariant: 'success' | 'warning' | 'danger' | 'info';
  badgeLabel: string;
  barClasses: string;
}

@Component({
  selector: 'app-plan-limits-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CardComponent, BadgeComponent],
  templateUrl: './plan-limits-card.component.html',
})
export class PlanLimitsCardComponent {
  readonly quotas = input.required<QuotaStatusVO[]>();
  readonly totals = input.required<AccountResourceTotals>();
  readonly nextQuotaResetAt = input<Date | null>(null);
  readonly isPremium = input(false);

  readonly nextResetLabel = computed(() => {
    const resetAt = this.nextQuotaResetAt();
    return resetAt ? formatDate(resetAt) : '';
  });

  readonly hasExceededQuota = computed(() => this.quotas().some((q) => q.isExceeded));
  readonly hasWarningQuota = computed(
    () => !this.hasExceededQuota() && this.quotas().some((q) => q.isWarning),
  );

  readonly rows = computed<QuotaDisplayRow[]>(() => {
    const totals = this.totals();
    return this.quotas().map((status) => {
      const meta = QUOTA_RESOURCE_META[status.resource];
      const historicalTotal = this.getTotalForResource(totals, status.resource);

      if (status.isPremium) {
        return {
          status,
          label: meta.label,
          description: meta.description,
          route: meta.route,
          historicalTotal,
          badgeVariant: 'info',
          badgeLabel: 'Ilimitado',
          barClasses: 'bg-linear-to-r from-accent-400 to-accent-500',
        };
      }

      if (status.isExceeded) {
        return {
          status,
          label: meta.label,
          description: meta.description,
          route: meta.route,
          historicalTotal,
          badgeVariant: 'danger',
          badgeLabel: 'Límite alcanzado',
          barClasses: 'bg-linear-to-r from-red-500 to-red-600',
        };
      }

      if (status.isWarning) {
        return {
          status,
          label: meta.label,
          description: meta.description,
          route: meta.route,
          historicalTotal,
          badgeVariant: 'warning',
          badgeLabel: 'Cerca del límite',
          barClasses: 'bg-linear-to-r from-accent-400 to-accent-500',
        };
      }

      return {
        status,
        label: meta.label,
        description: meta.description,
        route: meta.route,
        historicalTotal,
        badgeVariant: 'success',
        badgeLabel: 'Disponible',
        barClasses: 'bg-linear-to-r from-primary-500 to-primary-600',
      };
    });
  });

  private getTotalForResource(totals: AccountResourceTotals, resource: QuotaResource): number {
    switch (resource) {
      case 'expense':
        return totals.expenses;
      case 'income':
        return totals.incomes;
      case 'task':
        return totals.tasks;
      case 'bookmark':
        return totals.bookmarks;
    }
  }
}
