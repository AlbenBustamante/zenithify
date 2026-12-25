import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PlanDetails } from '../../../../core/domain/value-objects';
import { formatDate } from '../../../../shared/utils/date.util';

@Component({
  selector: 'app-active-plan-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './active-plan-card.component.html',
})
export class ActivePlanCardComponent {
  readonly plan = input.required<PlanDetails>();
  readonly nextQuotaResetAt = input<Date | null>(null);
  readonly exceededCount = input(0);

  readonly openComparison = output<void>();

  readonly isPremium = computed(() => this.plan().isUnlimited);
  readonly nextResetLabel = computed(() => {
    const resetAt = this.nextQuotaResetAt();
    return resetAt ? formatDate(resetAt) : '';
  });

  readonly cardContainerClasses = computed(() =>
    this.isPremium()
      ? 'relative overflow-hidden rounded-2xl bg-primary-950 text-white border border-primary-800 shadow-lg p-5 sm:p-6 flex flex-col gap-5'
      : 'relative overflow-hidden rounded-2xl bg-surface-card text-text-primary border border-border-subtle shadow-sm p-5 sm:p-6 flex flex-col gap-5',
  );
}
