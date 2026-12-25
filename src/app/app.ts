import {
  Component,
  DestroyRef,
  signal,
  computed,
  inject,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import {
  SupabaseAuthAdapter,
  SupabaseUserRepository,
} from './core/infrastructure/supabase/adapters';
import { User } from './core/domain/entities';
import { ToastService } from './shared/services/toast.service';
import { ThemeService } from './shared/services/theme.service';
import { BrandLogoComponent, ThemeToggleComponent, ToastComponent } from './shared/ui/components';

export const USER_PROFILE_CACHE_KEY = 'zenithify-user-profile-cache';

interface CachedUserProfile {
  userId: string;
  isPremium: boolean;
  displayName?: string;
}

export type UserPlanStatus = 'loading' | 'premium' | 'free';

interface NavItem {
  label: string;
  route: string;
  icon: SafeHtml;
}

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, ToastComponent, BrandLogoComponent, ThemeToggleComponent],
  templateUrl: './app.html',
})
export class App implements OnInit {
  private auth = inject(SupabaseAuthAdapter);
  private userRepo = inject(SupabaseUserRepository);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  private destroyRef = inject(DestroyRef);
  protected toast = inject(ToastService);
  protected theme = inject(ThemeService);

  private hasAuthStateEvent = false;
  private inFlightProfileUserId: string | null = null;
  private profileRequestSeq = 0;

  isAuthenticated = signal(false);
  currentUser = signal<User | null>(null);
  isProfileLoading = signal(false);
  mobileMenuOpen = signal(false);
  navItems = signal<NavItem[]>([]);

  readonly userDisplayName = computed(() => {
    const user = this.currentUser();
    if (!user) return 'Mi Cuenta';
    return user.displayName?.trim() || user.email.split('@')[0] || 'Mi Cuenta';
  });

  readonly userInitials = computed(() => {
    const name = this.userDisplayName();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  });

  readonly isPremiumUser = computed(() => Boolean(this.currentUser()?.isPremium));

  readonly userPlanStatus = computed<UserPlanStatus>(() => {
    const user = this.currentUser();
    if (user?.isPremium === true) return 'premium';
    if (user?.isPremium === false) return 'free';
    if (this.isProfileLoading()) return 'loading';
    return 'free';
  });

  readonly userAvatarPlanClasses = computed(() => {
    switch (this.userPlanStatus()) {
      case 'premium':
        return 'bg-primary-950 text-accent-300 border border-accent-400/30';
      case 'loading':
        return 'bg-surface-subtle text-text-secondary border border-border-subtle animate-pulse';
      case 'free':
        return 'bg-primary-600 text-white';
    }
  });

  ngOnInit(): void {
    this.loadNavItems();

    const unsubscribe = this.auth.onAuthStateChange((user) => {
      this.hasAuthStateEvent = true;
      this.handleAuthUser(user);
    });
    this.destroyRef.onDestroy(unsubscribe);

    void this.auth.getCurrentUser().then((user) => {
      if (!this.hasAuthStateEvent) {
        this.handleAuthUser(user);
      }
    });
  }

  private handleAuthUser(user: User | null): void {
    this.isAuthenticated.set(!!user);

    if (!user) {
      this.profileRequestSeq++;
      this.inFlightProfileUserId = null;
      this.isProfileLoading.set(false);
      this.currentUser.set(null);
      this.clearCachedProfile();
      return;
    }

    const existing = this.currentUser();
    const mergedUser =
      existing?.id === user.id
        ? this.mergeAuthUserWithExisting(user, existing)
        : this.hydrateAuthUserFromCache(user);

    this.currentUser.set(mergedUser);
    void this.loadFullUserProfile(user.id);
  }

  private mergeAuthUserWithExisting(authUser: User, existing: User): User {
    return {
      ...existing,
      ...authUser,
      email: authUser.email || existing.email,
      displayName: existing.displayName ?? authUser.displayName,
      avatarUrl: existing.avatarUrl ?? authUser.avatarUrl,
      defaultCurrency: existing.defaultCurrency ?? authUser.defaultCurrency,
      timezone: existing.timezone ?? authUser.timezone,
      isPremium: authUser.isPremium ?? existing.isPremium,
      emailConfirmedAt: authUser.emailConfirmedAt ?? existing.emailConfirmedAt,
      lastSignInAt: authUser.lastSignInAt ?? existing.lastSignInAt,
      authProvider: authUser.authProvider ?? existing.authProvider,
      createdAt: existing.createdAt ?? authUser.createdAt,
      updatedAt: existing.updatedAt ?? authUser.updatedAt,
    };
  }

  private hydrateAuthUserFromCache(authUser: User): User {
    const cached = this.readCachedProfile();
    if (!cached || cached.userId !== authUser.id) {
      return authUser;
    }

    return {
      ...authUser,
      isPremium: authUser.isPremium ?? cached.isPremium,
      displayName: cached.displayName ?? authUser.displayName,
    };
  }

  private async loadFullUserProfile(userId: string): Promise<void> {
    if (this.inFlightProfileUserId === userId) {
      return;
    }

    const requestSeq = ++this.profileRequestSeq;
    this.inFlightProfileUserId = userId;

    if (this.currentUser()?.isPremium === undefined) {
      this.isProfileLoading.set(true);
    }

    try {
      const profile = await this.userRepo.findById(userId);
      if (requestSeq !== this.profileRequestSeq || this.currentUser()?.id !== userId) {
        return;
      }

      if (profile) {
        this.currentUser.set(profile);
        this.persistCachedProfile(profile);
      }
    } catch {
      // Keep basic or cached user info when profile query fails
    } finally {
      if (requestSeq === this.profileRequestSeq) {
        this.inFlightProfileUserId = null;
        this.isProfileLoading.set(false);
      }
    }
  }

  private readCachedProfile(): CachedUserProfile | null {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      const raw = window.localStorage.getItem(USER_PROFILE_CACHE_KEY);
      if (!raw) {
        return null;
      }

      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) {
        return null;
      }

      const record = parsed as Record<string, unknown>;
      if (typeof record['userId'] !== 'string' || typeof record['isPremium'] !== 'boolean') {
        return null;
      }

      const displayName =
        typeof record['displayName'] === 'string' && record['displayName'].trim()
          ? record['displayName']
          : undefined;

      return {
        userId: record['userId'],
        isPremium: record['isPremium'],
        displayName,
      };
    } catch {
      return null;
    }
  }

  private persistCachedProfile(profile: User): void {
    if (typeof window === 'undefined' || typeof profile.isPremium !== 'boolean') {
      return;
    }

    try {
      const payload: CachedUserProfile = {
        userId: profile.id,
        isPremium: profile.isPremium,
        ...(profile.displayName?.trim() ? { displayName: profile.displayName } : {}),
      };
      window.localStorage.setItem(USER_PROFILE_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors (e.g. private browsing restrictions)
    }
  }

  private clearCachedProfile(): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      window.localStorage.removeItem(USER_PROFILE_CACHE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  private loadNavItems(): void {
    const items = [
      {
        label: 'Dashboard',
        route: '/dashboard',
        icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>',
      },
      {
        label: 'Gastos',
        route: '/expenses',
        icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>',
      },
      {
        label: 'Ingresos',
        route: '/incomes',
        icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5a2 2 0 112 2h-2a2 2 0 012 2v2m-6 9h6a2 2 0 002-2v-6a2 2 0 00-2-2h-6a2 2 0 00-2 2v6a2 2 0 002 2z" /></svg>',
      },
      {
        label: 'Presupuestos',
        route: '/budgets',
        icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>',
      },
      {
        label: 'Planes',
        route: '/plans',
        icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>',
      },
      {
        label: 'Tareas',
        route: '/tasks',
        icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>',
      },
      {
        label: 'Marcadores',
        route: '/bookmarks',
        icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>',
      },
      {
        label: 'Categorías',
        route: '/categories',
        icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>',
      },
    ];

    this.navItems.set(
      items.map((item) => ({
        ...item,
        icon: this.sanitizer.bypassSecurityTrustHtml(item.icon),
      })),
    );
  }

  get sidebarClasses(): string {
    const base =
      'fixed left-0 top-0 h-full w-64 bg-surface-card border-r border-border-subtle z-40 transform transition-transform duration-200 ease-out';
    const mobileOpen = this.mobileMenuOpen() ? 'translate-x-0' : '-translate-x-full';
    const desktopVisible = 'lg:translate-x-0';
    return [base, mobileOpen, desktopVisible].join(' ');
  }

  get mainClasses(): string {
    return this.isAuthenticated() ? 'lg:ml-64 pt-16 lg:pt-0' : '';
  }

  isRouteActive(route: string): boolean {
    return this.router.url === route || this.router.url.startsWith(route + '/');
  }

  getNavLinkClasses(route: string): string {
    const isActive = this.isRouteActive(route);
    const base = 'flex items-center px-3 py-2.5 text-sm rounded-lg transition-colors';
    const active = isActive
      ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300 font-semibold'
      : 'font-medium text-text-secondary hover:text-text-primary hover:bg-surface-subtle';
    return [base, active].join(' ');
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  async signOut(): Promise<void> {
    this.clearCachedProfile();
    await this.auth.signOut();
    this.router.navigate(['/auth/login']);
  }
}
