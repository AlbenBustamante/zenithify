import { QUOTA_RESOURCE_META, QuotaResource } from '../value-objects/quota-status.vo';

export class QuotaExceededError extends Error {
  constructor(
    public readonly resource: QuotaResource,
    public readonly currentCount: number,
    public readonly limit: number,
  ) {
    const label = QUOTA_RESOURCE_META[resource].pluralLower;
    super(
      `Has alcanzado el límite mensual de ${limit} ${label} de tu Plan Gratuito (${currentCount}/${limit}). Revisa tu cuenta para conocer los detalles de tu plan.`,
    );
    this.name = 'QuotaExceededError';
  }
}
