import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './badge.component.html',
})
export class BadgeComponent {
  variant = input<'default' | 'success' | 'warning' | 'danger' | 'info'>('default');
  size = input<'sm' | 'md'>('md');

  get badgeClasses(): string {
    const sizeClasses = {
      sm: 'px-1.5 sm:px-2 py-0.5 text-xs',
      md: 'px-2 sm:px-2.5 py-0.5 sm:py-1 text-xs',
    };

    const variantClasses: Record<string, string> = {
      default: 'bg-surface-subtle text-text-secondary border border-border-subtle/70',
      success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      warning: 'bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-300',
      danger: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300',
      info: 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300',
    };

    const base = 'inline-flex items-center gap-1 rounded-full font-medium';
    const size = sizeClasses[this.size()];
    const variant = variantClasses[this.variant()];

    return [base, size, variant].join(' ');
  }
}
