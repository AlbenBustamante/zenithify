import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  SupabaseAuthAdapter,
  SupabaseUserRepository,
} from './core/infrastructure/supabase/adapters';
import { User } from './core/domain/entities';
import { App, USER_PROFILE_CACHE_KEY } from './app';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
  };
}

function createDeferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('App', () => {
  let storage: Storage;
  let authStateCallback: ((user: User | null) => void) | null;
  let unsubscribeMock: ReturnType<typeof vi.fn>;
  let authMock: {
    getCurrentUser: ReturnType<typeof vi.fn>;
    onAuthStateChange: ReturnType<typeof vi.fn>;
    signOut: ReturnType<typeof vi.fn>;
  };
  let userRepoMock: { findById: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    storage = createMemoryStorage();
    Object.defineProperty(window, 'localStorage', {
      value: storage,
      configurable: true,
      writable: true,
    });

    authStateCallback = null;
    unsubscribeMock = vi.fn();

    authMock = {
      getCurrentUser: vi.fn().mockResolvedValue(null),
      onAuthStateChange: vi.fn().mockImplementation((cb: (user: User | null) => void) => {
        authStateCallback = cb;
        return unsubscribeMock;
      }),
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

  afterEach(() => {
    storage.clear();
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

  it('should preserve premium status when onAuthStateChange re-emits a partial auth user', async () => {
    const partialAuthUser: User = {
      id: 'user-1',
      email: 'ana@zenithify.app',
      displayName: 'Ana Pérez',
    };
    const fullProfile: User = {
      ...partialAuthUser,
      isPremium: true,
    };

    authMock.getCurrentUser.mockResolvedValue(partialAuthUser);
    userRepoMock.findById.mockResolvedValueOnce(fullProfile);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    const pendingRefresh = createDeferred<User | null>();
    userRepoMock.findById.mockReturnValueOnce(pendingRefresh.promise);

    authStateCallback?.(partialAuthUser);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const accountLink = compiled.querySelector('a[href="/account"]');
    expect(accountLink?.textContent).toContain('Plan Premium');
    expect(accountLink?.textContent).not.toContain('Plan Gratis');
    expect(accountLink?.querySelector('.bg-primary-950')).toBeTruthy();
    expect(accountLink?.querySelector('.bg-primary-600')).toBeNull();

    pendingRefresh.resolve(fullProfile);
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
  });

  it('should show loading skeleton instead of Plan Gratis before profile resolves without cache', async () => {
    const partialAuthUser: User = {
      id: 'user-1',
      email: 'ana@zenithify.app',
      displayName: 'Ana Pérez',
    };
    const deferredProfile = createDeferred<User | null>();

    authMock.getCurrentUser.mockResolvedValue(partialAuthUser);
    userRepoMock.findById.mockReturnValueOnce(deferredProfile.promise);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const accountLink = compiled.querySelector('a[href="/account"]');
    expect(accountLink?.textContent).not.toContain('Plan Gratis');
    expect(accountLink?.textContent).toContain('Cargando plan');
    expect(accountLink?.querySelector('.bg-primary-600')).toBeNull();

    deferredProfile.resolve({
      ...partialAuthUser,
      isPremium: true,
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(accountLink?.textContent).toContain('Plan Premium');
    const cachedRaw = storage.getItem(USER_PROFILE_CACHE_KEY);
    expect(cachedRaw).toBeTruthy();
    expect(JSON.parse(cachedRaw!)).toEqual({
      userId: 'user-1',
      isPremium: true,
      displayName: 'Ana Pérez',
    });
  });

  it('should immediately render Plan Premium from cache while profile fetch is pending', async () => {
    storage.setItem(
      USER_PROFILE_CACHE_KEY,
      JSON.stringify({
        userId: 'user-1',
        isPremium: true,
        displayName: 'Ana Pérez',
      }),
    );

    const partialAuthUser: User = {
      id: 'user-1',
      email: 'ana@zenithify.app',
    };
    const deferredProfile = createDeferred<User | null>();

    authMock.getCurrentUser.mockResolvedValue(partialAuthUser);
    userRepoMock.findById.mockReturnValueOnce(deferredProfile.promise);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const accountLink = compiled.querySelector('a[href="/account"]');
    expect(accountLink?.textContent).toContain('Ana Pérez');
    expect(accountLink?.textContent).toContain('Plan Premium');
    expect(accountLink?.textContent).not.toContain('Cargando plan');
    expect(accountLink?.textContent).not.toContain('Plan Gratis');
    expect(accountLink?.querySelector('.bg-primary-950')).toBeTruthy();
  });

  it('should isolate cached plan between users and clear cache on sign out and null auth event', async () => {
    storage.setItem(
      USER_PROFILE_CACHE_KEY,
      JSON.stringify({
        userId: 'user-1',
        isPremium: true,
        displayName: 'Ana Pérez',
      }),
    );

    const otherUser: User = {
      id: 'user-2',
      email: 'luis@zenithify.app',
      displayName: 'Luis Gómez',
    };
    const deferredProfile = createDeferred<User | null>();

    authMock.getCurrentUser.mockResolvedValue(otherUser);
    userRepoMock.findById.mockReturnValueOnce(deferredProfile.promise);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const accountLink = compiled.querySelector('a[href="/account"]');
    expect(accountLink?.textContent).toContain('Luis Gómez');
    expect(accountLink?.textContent).not.toContain('Plan Premium');
    expect(accountLink?.textContent).toContain('Cargando plan');

    authStateCallback?.(null);
    fixture.detectChanges();
    expect(storage.getItem(USER_PROFILE_CACHE_KEY)).toBeNull();

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    storage.setItem(
      USER_PROFILE_CACHE_KEY,
      JSON.stringify({ userId: 'user-2', isPremium: false }),
    );
    await fixture.componentInstance.signOut();
    expect(storage.getItem(USER_PROFILE_CACHE_KEY)).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('should fall back to Plan Gratis when profile query fails without cache', async () => {
    const partialAuthUser: User = {
      id: 'user-1',
      email: 'ana@zenithify.app',
      displayName: 'Ana Pérez',
    };

    authMock.getCurrentUser.mockResolvedValue(partialAuthUser);
    userRepoMock.findById.mockRejectedValueOnce(new Error('network error'));

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(fixture.componentInstance.userPlanStatus()).toBe('free');
    const compiled = fixture.nativeElement as HTMLElement;
    const accountLink = compiled.querySelector('a[href="/account"]');
    expect(accountLink?.textContent).toContain('Plan Gratis');
  });

  it('should fall back to Plan Gratis when profile query resolves null without cache', async () => {
    const partialAuthUser: User = {
      id: 'user-1',
      email: 'ana@zenithify.app',
      displayName: 'Ana Pérez',
    };

    authMock.getCurrentUser.mockResolvedValue(partialAuthUser);
    userRepoMock.findById.mockResolvedValueOnce(null);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(fixture.componentInstance.userPlanStatus()).toBe('free');
    const compiled = fixture.nativeElement as HTMLElement;
    const accountLink = compiled.querySelector('a[href="/account"]');
    expect(accountLink?.textContent).toContain('Plan Gratis');
  });

  it('should unsubscribe from onAuthStateChange on destroy', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(unsubscribeMock).not.toHaveBeenCalled();

    fixture.destroy();
    expect(unsubscribeMock).toHaveBeenCalledTimes(1);
  });
});
