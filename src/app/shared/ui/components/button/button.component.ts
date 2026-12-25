import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './button.component.html',
})
export class ButtonComponent {
  variant = input<'primary' | 'secondary' | 'danger' | 'ghost'>('primary');
  size = input<'sm' | 'md' | 'lg'>('md');
  type = input<'button' | 'submit' | 'reset'>('button');
  disabled = input(false);
  loading = input(false);
  fullWidth = input(false);

  clicked = output<MouseEvent>();

  get buttonClasses(): string {
    const sizeClasses = {
      sm: 'px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm',
      md: 'px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm',
      lg: 'px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base',
    };

    const variantClasses = {
      primary:
        'bg-primary-600 text-white hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-surface-canvas shadow-sm',
      secondary:
        'bg-surface-card text-text-primary border border-border-subtle hover:bg-surface-subtle focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-surface-canvas shadow-sm',
      danger:
        'bg-red-600 text-white hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-surface-canvas shadow-sm',
      ghost:
        'bg-transparent text-text-secondary hover:bg-surface-subtle hover:text-text-primary focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-surface-canvas',
    };

    const base =
      'items-center justify-center gap-2 rounded-xl font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
    const size = sizeClasses[this.size()];
    const variant = variantClasses[this.variant()];
    const width = this.fullWidth() ? 'flex w-full' : 'inline-flex';

    return [width, base, size, variant].join(' ');
  }

  handleClick(event: MouseEvent): void {
    if (!this.disabled() && !this.loading()) {
      this.clicked.emit(event);
    }
  }
}
