import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  SupabaseAuthAdapter,
  SupabaseUserRepository,
} from './core/infrastructure/supabase/adapters';
import { App } from './app';

describe('App', () => {
  let authMock: {
    getCurrentUser: ReturnType<typeof vi.fn>;
    onAuthStateChange: ReturnType<typeof vi.fn>;
    signOut: ReturnType<typeof vi.fn>;
  };
  let userRepoMock: { findById: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    authMock = {
      getCurrentUser: vi.fn().mockResolvedValue(null),
      onAuthStateChange: vi.fn().mockReturnValue(() => undefined),
      signOut: vi.fn().mockResolvedValue(undefined),
    };
    userRepoMock = {
      findById: vi.fn().mockResolvedValue(null),
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: SupabaseAuthAdapter, useValue: authMock },
        { provide: SupabaseUserRepository, useValue: userRepoMock },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render navigation and account summary link when authenticated', async () => {
    authMock.getCurrentUser.mockResolvedValue({
      id: 'user-1',
      email: 'ana@zenithify.app',
      displayName: 'Ana Pérez',
    });
    userRepoMock.findById.mockResolvedValue({
      id: 'user-1',
      email: 'ana@zenithify.app',
      displayName: 'Ana Pérez',
      isPremium: true,
    });

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const accountLink = compiled.querySelector('a[href="/account"]');
    expect(accountLink).toBeTruthy();
    expect(accountLink?.textContent).toContain('Ana Pérez');
    expect(accountLink?.textContent).toContain('Plan Premium');
    expect(compiled.querySelector('app-brand-logo')).toBeTruthy();
    expect(compiled.querySelector('button[role="switch"]')).toBeTruthy();
    expect(compiled.querySelector('a[href="/settings"]')).toBeTruthy();
    expect(compiled.querySelector('button[aria-label="Cerrar sesión"]')).toBeTruthy();
  });
});
