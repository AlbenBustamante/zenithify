import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  AccountOverview,
  GetAccountOverviewUseCase,
} from '../../core/application/use-cases/account/account.use-cases';
import { PLAN_CATALOG, QuotaStatusVO } from '../../core/domain/value-objects';
import { ToastService } from '../../shared/services/toast.service';
import { AccountComponent } from './account.component';

const buildOverview = (isPremium: boolean): AccountOverview => {
  const nextReset = isPremium ? null : new Date(2026, 11, 1);
  return {
    user: {
      id: '12345678-1234-1234-1234-1234567890ab',
      email: isPremium ? 'pro@zenithify.app' : 'free@zenithify.app',
      displayName: isPremium ? 'Carlos Premium' : 'María Gratis',
      defaultCurrency: 'USD',
      timezone: 'America/Caracas',
      isPremium,
      authProvider: 'google',
      emailConfirmedAt: new Date(2026, 2, 1),
      lastSignInAt: new Date(2026, 10, 28, 15, 0),
      createdAt: new Date(2026, 2, 1),
    },
    plan: PLAN_CATALOG[isPremium ? 'premium' : 'free'],
    quotas: [
      new QuotaStatusVO('expense', isPremium ? 25 : 15, isPremium ? Infinity : 15, isPremium, nextReset),
      new QuotaStatusVO('income', 4, isPremium ? Infinity : 15, isPremium, nextReset),
      new QuotaStatusVO('task', 12, isPremium ? Infinity : 30, isPremium, nextReset),
      new QuotaStatusVO('bookmark', 8, isPremium ? Infinity : 10, isPremium, nextReset),
    ],
    totals: {
      expenses: 32,
      incomes: 14,
      tasks: 40,
      bookmarks: 9,
      budgets: 3,
      plans: 5,
      customCategories: 4,
    },
    nextQuotaResetAt: nextReset,
  };
};

describe('AccountComponent', () => {
  let overviewSpy: ReturnType<typeof vi.fn>;
  let toastSpy: { show: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    overviewSpy = vi.fn();
    toastSpy = { show: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [AccountComponent],
      providers: [
        provideRouter([]),
        { provide: GetAccountOverviewUseCase, useValue: { execute: overviewSpy } },
        { provide: ToastService, useValue: toastSpy },
      ],
    }).compileComponents();
  });

  async function renderComponent() {
    const fixture = TestBed.createComponent(AccountComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('renders Free user profile, active plan, progressbars, and comparison modal', async () => {
    overviewSpy.mockResolvedValueOnce(buildOverview(false));
    const fixture = await renderComponent();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Gratis');
    expect(el.textContent).toContain('free@zenithify.app');
    expect(el.textContent).toContain('Plan Gratuito');
    expect(el.textContent).toContain('Límite alcanzado');
    expect(el.querySelectorAll('[role="progressbar"]').length).toBe(4);
    expect(fixture.componentInstance.exceededCount()).toBe(1);

    fixture.componentInstance.openComparisonModal();
    fixture.detectChanges();
    expect(el.textContent).toContain('Comparativa de Planes Zenithify');

    fixture.componentInstance.onEscapeKey();
    fixture.detectChanges();
    expect(fixture.componentInstance.isComparisonModalOpen()).toBe(false);
  });

  it('renders Premium user view with unlimited badges and no progressbars', async () => {
    overviewSpy.mockResolvedValueOnce(buildOverview(true));
    const fixture = await renderComponent();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('pro@zenithify.app');
    expect(el.textContent).toContain('Plan Premium');
    expect(el.textContent).toContain('Ilimitado');
    expect(el.querySelectorAll('[role="progressbar"]').length).toBe(0);
  });

  it('shows error state and retries loading when overview fails', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    overviewSpy.mockRejectedValueOnce(new Error('Network error'));

    const fixture = await renderComponent();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Error al cargar la cuenta');

    overviewSpy.mockResolvedValueOnce(buildOverview(false));
    await fixture.componentInstance.loadOverview();
    fixture.detectChanges();

    expect(fixture.componentInstance.errorMessage()).toBeNull();
    expect(fixture.componentInstance.overview()?.user.displayName).toBe('María Gratis');
    consoleSpy.mockRestore();
  });
});
