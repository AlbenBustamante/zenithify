import { inject, Injectable } from '@angular/core';
import {
  AUTH_PORT,
  QUOTA_REPOSITORY_PORT,
  USER_REPOSITORY_PORT,
} from '../../ports/ports.tokens';
import { AccountResourceTotals, User } from '../../../domain/entities';
import { QuotaEnforcementService } from '../../../domain/services';
import { PLAN_CATALOG, PlanDetails, QuotaStatusVO } from '../../../domain/value-objects';

export interface AccountOverview {
  user: User;
  plan: PlanDetails;
  quotas: QuotaStatusVO[];
  totals: AccountResourceTotals;
  nextQuotaResetAt: Date | null;
  quotaRecordUpdatedAt?: Date;
}

@Injectable({ providedIn: 'root' })
export class GetAccountOverviewUseCase {
  private authPort = inject(AUTH_PORT);
  private userRepo = inject(USER_REPOSITORY_PORT);
  private quotaRepo = inject(QUOTA_REPOSITORY_PORT);
  private quotaService = inject(QuotaEnforcementService);

  async execute(): Promise<AccountOverview> {
    const authUser = await this.authPort.getCurrentUser();
    if (!authUser) {
      throw new Error('No hay un usuario autenticado.');
    }

    const [profileUser, quotaRecord, monthlyCounts, totals] = await Promise.all([
      this.userRepo.findById(authUser.id),
      this.quotaRepo.findByUserId(authUser.id),
      this.quotaRepo.getCurrentMonthCounts(authUser.id),
      this.quotaRepo.getAccountResourceTotals(authUser.id),
    ]);

    const mergedUser: User = {
      ...authUser,
      ...profileUser,
      id: authUser.id,
      email: authUser.email || profileUser?.email || '',
      displayName: profileUser?.displayName ?? authUser.displayName,
      avatarUrl: profileUser?.avatarUrl ?? authUser.avatarUrl,
      defaultCurrency: profileUser?.defaultCurrency ?? 'USD',
      timezone: profileUser?.timezone ?? 'America/Caracas',
      isPremium: profileUser?.isPremium ?? false,
      emailConfirmedAt: authUser.emailConfirmedAt ?? profileUser?.emailConfirmedAt,
      lastSignInAt: authUser.lastSignInAt ?? profileUser?.lastSignInAt,
      authProvider: authUser.authProvider ?? profileUser?.authProvider ?? 'email',
      createdAt: profileUser?.createdAt ?? authUser.createdAt,
      updatedAt: profileUser?.updatedAt,
    };

    const isPremium = Boolean(mergedUser.isPremium);
    const plan = PLAN_CATALOG[isPremium ? 'premium' : 'free'];
    const now = new Date();
    const quotas = this.quotaService.getAllStatuses(quotaRecord, isPremium, monthlyCounts, now);
    const nextQuotaResetAt = isPremium ? null : this.quotaService.getNextMonthlyReset(now);

    return {
      user: mergedUser,
      plan,
      quotas,
      totals,
      nextQuotaResetAt,
      quotaRecordUpdatedAt: quotaRecord?.updatedAt,
    };
  }
}
