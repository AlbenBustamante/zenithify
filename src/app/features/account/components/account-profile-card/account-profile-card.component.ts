import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { User } from '../../../../core/domain/entities';
import { PlanDetails } from '../../../../core/domain/value-objects';
import { CardComponent } from '../../../../shared/ui/components/card/card.component';
import { formatDate } from '../../../../shared/utils/date.util';

@Component({
  selector: 'app-account-profile-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, RouterLink, CardComponent],
  templateUrl: './account-profile-card.component.html',
})
export class AccountProfileCardComponent {
  readonly user = input.required<User>();
  readonly plan = input.required<PlanDetails>();

  readonly copyIdClicked = output<string>();

  readonly avatarLoadFailed = signal(false);

  readonly displayName = computed(() => {
    const u = this.user();
    return u.displayName?.trim() || u.email.split('@')[0] || 'Usuario';
  });

  readonly initials = computed(() => {
    const name = this.displayName();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  });

  readonly showOptimizedAvatar = computed(() => {
    const url = this.user().avatarUrl;
    return Boolean(url && !url.startsWith('data:') && !this.avatarLoadFailed());
  });

  readonly showInlineAvatar = computed(() => {
    const url = this.user().avatarUrl;
    return Boolean(url && url.startsWith('data:') && !this.avatarLoadFailed());
  });

  readonly isEmailVerified = computed(() => Boolean(this.user().emailConfirmedAt));

  readonly providerLabel = computed(() => {
    const provider = (this.user().authProvider ?? 'email').toLowerCase();
    if (provider === 'google') return 'Google OAuth';
    if (provider === 'email') return 'Correo y contraseña';
    return provider.charAt(0).toUpperCase() + provider.slice(1);
  });

  readonly currencyLabel = computed(() => {
    const currency = this.user().defaultCurrency ?? 'USD';
    return currency === 'VES' ? 'VES — Bolívares' : 'USD — Dólares';
  });

  readonly shortAccountId = computed(() => {
    const id = this.user().id;
    if (id.length <= 16) return id;
    return `${id.slice(0, 8)}…${id.slice(-6)}`;
  });

  readonly memberSinceLabel = computed(() => {
    const createdAt = this.user().createdAt;
    return createdAt ? formatDate(createdAt) : 'No disponible';
  });

  readonly lastSignInLabel = computed(() => {
    const lastSignIn = this.user().lastSignInAt;
    if (!lastSignIn) return 'Sesión actual';
    return new Intl.DateTimeFormat('es-VE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(lastSignIn);
  });

  onAvatarError(): void {
    this.avatarLoadFailed.set(true);
  }

  onCopyId(): void {
    this.copyIdClicked.emit(this.user().id);
  }
}
