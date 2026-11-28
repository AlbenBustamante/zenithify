import { inject, Injectable } from '@angular/core';
import {
  AUTH_PORT,
  QUOTA_REPOSITORY_PORT,
  USER_REPOSITORY_PORT,
} from '../../ports/ports.tokens';
import { QuotaExceededError } from '../../../domain/errors/quota-exceeded.error';
import { QuotaEnforcementService } from '../../../domain/services';
import { QuotaResource } from '../../../domain/value-objects';

@Injectable({ providedIn: 'root' })
export class QuotaGuardService {
  private authPort = inject(AUTH_PORT);
  private userRepo = inject(USER_REPOSITORY_PORT);
  private quotaRepo = inject(QUOTA_REPOSITORY_PORT);
  private quotaService = inject(QuotaEnforcementService);

  async assertCanCreate(resource: QuotaResource): Promise<string> {
    const authUser = await this.authPort.getCurrentUser();
    if (!authUser) {
      throw new Error('Debes iniciar sesión para realizar esta acción.');
    }

    const profile = await this.userRepo.findById(authUser.id);
    const isPremium = Boolean(profile?.isPremium);

    if (!isPremium) {
      const [quota, realMonthlyCount] = await Promise.all([
        this.quotaRepo.findByUserId(authUser.id),
        this.quotaRepo.countResourceInCurrentMonth(authUser.id, resource),
      ]);

      const status = this.quotaService.checkQuota(quota, resource, false, realMonthlyCount);
      if (status.isExceeded) {
        throw new QuotaExceededError(resource, status.currentCount, status.limit);
      }
    }

    return authUser.id;
  }

  async recordCreation(userId: string, resource: QuotaResource): Promise<void> {
    const profile = await this.userRepo.findById(userId);
    if (profile?.isPremium) {
      return;
    }

    await this.quotaRepo.incrementQuota(userId, resource);
  }

  async recordDeletion(userId: string, resource: QuotaResource, createdAt?: Date): Promise<void> {
    if (createdAt && !this.quotaService.isSameCalendarMonth(createdAt, new Date())) {
      return;
    }

    const profile = await this.userRepo.findById(userId);
    if (profile?.isPremium) {
      return;
    }

    await this.quotaRepo.decrementQuota(userId, resource);
  }
}
