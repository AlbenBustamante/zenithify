export type QuotaResource = 'expense' | 'income' | 'task' | 'bookmark';
export type PlanTier = 'free' | 'premium';

export interface QuotaLimits {
  expenses: number;
  incomes: number;
  tasks: number;
  bookmarks: number;
}

export interface QuotaStatus {
  resource: QuotaResource;
  currentCount: number;
  limit: number;
  isPremium: boolean;
  nextResetAt: Date | null;
  remaining: number;
  percentage: number;
  isExceeded: boolean;
  isWarning: boolean;
}

export interface PlanDetails {
  tier: PlanTier;
  name: string;
  badgeLabel: string;
  tagline: string;
  priceLabel: string;
  billingNote: string;
  isUnlimited: boolean;
  limits: QuotaLimits;
  features: string[];
}

export const FREEMIUM_LIMITS: QuotaLimits = {
  expenses: 15,
  incomes: 15,
  tasks: 30,
  bookmarks: 10,
};

export const UNLIMITED_LIMITS: QuotaLimits = {
  expenses: Infinity,
  incomes: Infinity,
  tasks: Infinity,
  bookmarks: Infinity,
};

export const QUOTA_RESOURCE_META: Record<
  QuotaResource,
  {
    key: keyof QuotaLimits;
    label: string;
    pluralLower: string;
    route: string;
    description: string;
  }
> = {
  expense: {
    key: 'expenses',
    label: 'Gastos',
    pluralLower: 'gastos',
    route: '/expenses',
    description: 'Registros mensuales de gastos en USD o VES',
  },
  income: {
    key: 'incomes',
    label: 'Ingresos',
    pluralLower: 'ingresos',
    route: '/incomes',
    description: 'Registros mensuales de ingresos y fuentes de dinero',
  },
  task: {
    key: 'tasks',
    label: 'Tareas',
    pluralLower: 'tareas',
    route: '/tasks',
    description: 'Tareas principales y subtareas creadas en el mes',
  },
  bookmark: {
    key: 'bookmarks',
    label: 'Marcadores',
    pluralLower: 'marcadores',
    route: '/bookmarks',
    description: 'Enlaces y recursos web guardados en el mes',
  },
};

export const PLAN_CATALOG: Record<PlanTier, PlanDetails> = {
  free: {
    tier: 'free',
    name: 'Plan Gratuito',
    badgeLabel: 'Gratis',
    tagline: 'Ideal para comenzar a organizar tus finanzas y productividad personal.',
    priceLabel: '$0',
    billingNote: 'Sin costo · Renovación mensual de cuotas',
    isUnlimited: false,
    limits: FREEMIUM_LIMITS,
    features: [
      'Hasta 15 gastos mensuales',
      'Hasta 15 ingresos mensuales',
      'Hasta 30 tareas mensuales',
      'Hasta 10 marcadores mensuales',
      'Soporte multimoneda USD / VES con tasa personalizable',
      'Presupuestos, suscripciones y panel analítico',
    ],
  },
  premium: {
    tier: 'premium',
    name: 'Plan Premium',
    badgeLabel: 'Premium',
    tagline: 'Control financiero y productividad sin límites mensuales.',
    priceLabel: 'Premium',
    billingNote: 'Acceso completo sin restricciones de cuota',
    isUnlimited: true,
    limits: UNLIMITED_LIMITS,
    features: [
      'Gastos mensuales ilimitados',
      'Ingresos mensuales ilimitados',
      'Tareas y subtareas ilimitadas',
      'Marcadores web ilimitados',
      'Soporte multimoneda USD / VES con historial completo',
      'Acceso prioritario a nuevas automatizaciones y reportes',
    ],
  },
};

export class QuotaStatusVO implements QuotaStatus {
  constructor(
    public readonly resource: QuotaResource,
    public readonly currentCount: number,
    public readonly limit: number,
    public readonly isPremium: boolean,
    public readonly nextResetAt: Date | null,
  ) {}

  get remaining(): number {
    if (this.isPremium) return Infinity;
    return Math.max(0, this.limit - this.currentCount);
  }

  get percentage(): number {
    if (this.isPremium || this.limit <= 0 || !Number.isFinite(this.limit)) return 0;
    return Math.min(100, Math.round((this.currentCount / this.limit) * 100));
  }

  get isExceeded(): boolean {
    if (this.isPremium) return false;
    return this.currentCount >= this.limit;
  }

  get isWarning(): boolean {
    if (this.isPremium || this.isExceeded) return false;
    return this.currentCount >= this.limit * 0.8;
  }
}
