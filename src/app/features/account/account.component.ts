import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AccountOverview,
  GetAccountOverviewUseCase,
} from '../../core/application/use-cases/account/account.use-cases';
import { PLAN_CATALOG } from '../../core/domain/value-objects';
import { ToastService } from '../../shared/services/toast.service';
import { BadgeComponent } from '../../shared/ui/components/badge/badge.component';
import { ButtonComponent } from '../../shared/ui/components/button/button.component';
import { CardComponent } from '../../shared/ui/components/card/card.component';
import { ModalComponent } from '../../shared/ui/components/modal/modal.component';
import { SkeletonComponent } from '../../shared/ui/components/skeleton/skeleton.component';
import { AccountProfileCardComponent } from './components/account-profile-card/account-profile-card.component';
import { ActivePlanCardComponent } from './components/active-plan-card/active-plan-card.component';
import { PlanLimitsCardComponent } from './components/plan-limits-card/plan-limits-card.component';
import { AccountResourcesSummaryComponent } from './components/account-resources-summary/account-resources-summary.component';

@Component({
  selector: 'app-account',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    CardComponent,
    ButtonComponent,
    BadgeComponent,
    ModalComponent,
    SkeletonComponent,
    AccountProfileCardComponent,
    ActivePlanCardComponent,
    PlanLimitsCardComponent,
    AccountResourcesSummaryComponent,
  ],
  templateUrl: './account.component.html',
  host: {
    '(document:keydown.escape)': 'onEscapeKey()',
  },
})
export class AccountComponent implements OnInit {
  private getAccountOverviewUC = inject(GetAccountOverviewUseCase);
  private toast = inject(ToastService);

  readonly overview = signal<AccountOverview | null>(null);
  readonly isLoading = signal(true);
  readonly isRefreshing = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isComparisonModalOpen = signal(false);

  readonly freePlan = PLAN_CATALOG.free;
  readonly premiumPlan = PLAN_CATALOG.premium;

  readonly isPremium = computed(() => Boolean(this.overview()?.user.isPremium));
  readonly exceededCount = computed(
    () => this.overview()?.quotas.filter((q) => q.isExceeded).length ?? 0,
  );

  async ngOnInit(): Promise<void> {
    await this.loadOverview();
  }

  async loadOverview(isRefresh = false): Promise<void> {
    if (isRefresh) {
      this.isRefreshing.set(true);
    } else {
      this.isLoading.set(true);
    }
    this.errorMessage.set(null);

    try {
      const data = await this.getAccountOverviewUC.execute();
      this.overview.set(data);
    } catch (error) {
      console.error('Error loading account overview:', error);
      this.errorMessage.set(
        'No pudimos cargar la información de tu cuenta y límites del plan. Intenta nuevamente.',
      );
    } finally {
      this.isLoading.set(false);
      this.isRefreshing.set(false);
    }
  }

  openComparisonModal(): void {
    this.isComparisonModalOpen.set(true);
  }

  closeComparisonModal(): void {
    this.isComparisonModalOpen.set(false);
  }

  onEscapeKey(): void {
    if (this.isComparisonModalOpen()) {
      this.closeComparisonModal();
    }
  }

  async copyAccountId(accountId: string): Promise<void> {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(accountId);
        this.toast.show('ID de cuenta copiado al portapapeles.', 'success', 3000);
      } else {
        this.toast.show('Tu navegador no permite copiar automáticamente.', 'info', 3000);
      }
    } catch {
      this.toast.show('No se pudo copiar el ID de cuenta.', 'error', 3000);
    }
  }
}
